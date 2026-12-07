/**
 * Backfill films.production_countries + primary_country from legacy country.
 *
 * Single-country rows get that country as primary.
 * Co-productions get primary_country = null (do not invent).
 *
 *   APP_ENV=local node scripts/backfill-film-production-countries.mjs --dry-run
 *   APP_ENV=local node scripts/backfill-film-production-countries.mjs
 *   APP_ENV=hosted node scripts/backfill-film-production-countries.mjs
 */

import { createClient } from "@supabase/supabase-js";
import { applyAppEnv } from "./load-app-env.mjs";
import { buildFilmCountryWriteFields } from "../lib/film-production-countries.mjs";

applyAppEnv();

const BATCH_SIZE = 200;

function parseArgs(argv) {
  return {
    dryRun: argv.includes("--dry-run"),
    limit: (() => {
      const raw = argv.find((arg) => arg.startsWith("--limit="));
      if (!raw) return null;
      const value = Number(raw.slice("--limit=".length));
      return Number.isFinite(value) && value > 0 ? value : null;
    })(),
  };
}

function needsBackfill(row) {
  const countries = Array.isArray(row.production_countries)
    ? row.production_countries
    : [];
  if (countries.length === 0 && String(row.country ?? "").trim()) {
    return true;
  }
  // Re-normalize when primary is set on multi-country without research? Leave as-is.
  return false;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Need NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let offset = 0;
  let scanned = 0;
  let updated = 0;
  let skipped = 0;

  while (true) {
    if (options.limit != null && scanned >= options.limit) {
      break;
    }
    const pageSize =
      options.limit != null
        ? Math.min(BATCH_SIZE, options.limit - scanned)
        : BATCH_SIZE;

    const { data, error } = await supabase
      .from("films")
      .select("id, title, country, production_countries, primary_country")
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw error;
    }

    const rows = data ?? [];
    if (rows.length === 0) {
      break;
    }

    for (const row of rows) {
      scanned += 1;
      if (!needsBackfill(row)) {
        skipped += 1;
        continue;
      }

      const fields = buildFilmCountryWriteFields({
        countries: row.country,
        primary_country: row.primary_country,
      });

      if (options.dryRun) {
        console.log(
          `[dry-run] ${row.title}: ${JSON.stringify(fields.production_countries)} primary=${fields.primary_country}`
        );
        updated += 1;
        continue;
      }

      const { error: updateError } = await supabase
        .from("films")
        .update({
          production_countries: fields.production_countries,
          primary_country: fields.primary_country,
          country: fields.country,
        })
        .eq("id", row.id);

      if (updateError) {
        throw updateError;
      }
      updated += 1;
    }

    offset += rows.length;
    if (rows.length < pageSize) {
      break;
    }
  }

  console.log(
    JSON.stringify(
      {
        dryRun: options.dryRun,
        scanned,
        updated,
        skipped,
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
