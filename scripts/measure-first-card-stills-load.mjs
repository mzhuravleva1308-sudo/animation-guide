#!/usr/bin/env node
/**
 * Time first catalog card still image fetches (no browser HTTP cache).
 *
 * Usage:
 *   APP_ENV=hosted node scripts/measure-first-card-stills-load.mjs
 *   APP_ENV=hosted node scripts/measure-first-card-stills-load.mjs --base=https://resonale.com
 *   APP_ENV=hosted node scripts/measure-first-card-stills-load.mjs --out=reports/first-card-stills.json
 */
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { applyAppEnv } from "./load-app-env.mjs";
import { attachCatalogFilmStills } from "../lib/catalog-film-stills.mjs";
import { selectWithFilmSceneStills } from "../lib/films-select-fields.mjs";
import { applyPublicCatalogVisibilityFilter } from "../lib/public-catalog-films.mjs";

applyAppEnv();

const outArg = process.argv.find((arg) => arg.startsWith("--out="));
const outPath = outArg?.slice("--out=".length) ?? null;
const baseUrl =
  process.argv.find((arg) => arg.startsWith("--base="))?.slice("--base=".length) ??
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://resonale.com";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Missing Supabase env");
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function absoluteAssetUrl(src) {
  if (/^https?:\/\//i.test(src)) return src;
  return new URL(src, baseUrl).toString();
}

async function timeImageFetch(url) {
  const startedAt = Date.now();
  const response = await fetch(url, {
    cache: "no-store",
    headers: { "cache-control": "no-cache" },
  });
  const buffer = await response.arrayBuffer();
  return {
    ok: response.ok,
    status: response.status,
    ms: Date.now() - startedAt,
    bytes: buffer.byteLength,
    cacheControl: response.headers.get("cache-control"),
  };
}

async function main() {
  const select = "id,title,poster_url,image_url,cold_start_score";
  const { data: films, error } = await selectWithFilmSceneStills(select, (fields) =>
    applyPublicCatalogVisibilityFilter(
      admin.from("films").select(fields).eq("media_type", "animation")
    )
  );
  if (error) throw error;

  const sorted = [...(films ?? [])].sort(
    (left, right) => (right.cold_start_score ?? 0) - (left.cold_start_score ?? 0)
  );

  const firstFilm = sorted.find(
    (film) => (attachCatalogFilmStills(film).catalog_stills?.length ?? 0) > 0
  );

  if (!firstFilm) {
    throw new Error("No visible catalog film with stills found");
  }

  const stills = attachCatalogFilmStills(firstFilm).catalog_stills ?? [];
  const poster = firstFilm.poster_url ?? firstFilm.image_url;

  const posterProbe = poster ? await timeImageFetch(poster) : null;
  const stillProbes = [];
  for (const still of stills) {
    stillProbes.push({
      src: still.src,
      ...(await timeImageFetch(absoluteAssetUrl(still.src))),
    });
  }

  const report = {
    measuredAt: new Date().toISOString(),
    baseUrl,
    film: { id: firstFilm.id, title: firstFilm.title },
    poster: posterProbe,
    stills: stillProbes,
    summary: {
      stillFetchMsMax: stillProbes.reduce((max, row) => Math.max(max, row.ms), 0),
      stillFetchMsSum: stillProbes.reduce((sum, row) => sum + row.ms, 0),
      stillBytesSum: stillProbes.reduce((sum, row) => sum + row.bytes, 0),
    },
  };

  console.log(JSON.stringify(report, null, 2));
  if (outPath) {
    writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});