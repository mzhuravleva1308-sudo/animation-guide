#!/usr/bin/env node
/**
 * Precompute animation "Movies like X" orders for every visible catalog film
 * (or a title subset) into film_catalog_like_orders.
 *
 * Optionally refreshes the Flow CTA seed JSON.
 *
 * Usage:
 *   APP_ENV=local node scripts/rebuild-film-catalog-like-orders.mjs
 *   APP_ENV=hosted node scripts/rebuild-film-catalog-like-orders.mjs
 *   APP_ENV=hosted node scripts/rebuild-film-catalog-like-orders.mjs --titles Flow,"My Life as a Courgette"
 *   APP_ENV=hosted node scripts/rebuild-film-catalog-like-orders.mjs --write-seed
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { applyAppEnv } from "./load-app-env.mjs";
import { buildAllAnimationLikeAnchorOrders } from "../lib/catalog-like-anchor-ranking.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_PATH = path.join(
  __dirname,
  "../lib/catalog-like-anchor-seed-orders.json"
);
const UPSERT_CHUNK = 50;
const SEED_TITLES = new Set(["flow"]);

function parseTitles(argv) {
  const flag = argv.find((arg) => arg.startsWith("--titles="));
  if (flag) {
    return flag
      .slice("--titles=".length)
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
  }
  const index = argv.indexOf("--titles");
  if (index >= 0) {
    return String(argv[index + 1] ?? "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
  }
  return null;
}

function catalogFingerprint(films) {
  return createHash("sha256")
    .update([...(films ?? []).map((film) => film.id)].sort().join(","))
    .digest("hex");
}

async function upsertOrders(supabase, fingerprint, orders) {
  for (let i = 0; i < orders.length; i += UPSERT_CHUNK) {
    const chunk = orders.slice(i, i + UPSERT_CHUNK).map((order) => ({
      anchor_film_id: order.likeAnchor.id,
      catalog_fingerprint: fingerprint,
      ordered_film_ids: order.orderedFilmIds,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase.from("film_catalog_like_orders").upsert(chunk, {
      onConflict: "anchor_film_id",
    });
    if (error) {
      throw error;
    }
    console.log(
      `upserted ${Math.min(i + UPSERT_CHUNK, orders.length)}/${orders.length}`
    );
  }
}

function writeSeedJson(fingerprint, orders) {
  /** @type {Record<string, { title: string, catalogFingerprint: string, orderedFilmIds: string[] }>} */
  const anchors = {};
  for (const order of orders) {
    const title = order.likeAnchor.title;
    if (!SEED_TITLES.has(title.toLowerCase())) {
      continue;
    }
    anchors[order.likeAnchor.id] = {
      title,
      catalogFingerprint: fingerprint,
      // Seed keeps historical shape (anchor may still be first in older files);
      // runtime hydrate strips the anchor either way.
      orderedFilmIds: [order.likeAnchor.id, ...order.orderedFilmIds],
    };
  }
  if (!Object.keys(anchors).length) {
    console.warn("no seed titles matched; skipped seed JSON write");
    return;
  }
  writeFileSync(
    SEED_PATH,
    `${JSON.stringify({
      version: 1,
      generatedAt: new Date().toISOString(),
      anchors,
    })}\n`
  );
  console.log(`wrote ${SEED_PATH}`);
}

async function main() {
  const argv = process.argv.slice(2);
  const writeSeed = argv.includes("--write-seed");
  const titles = parseTitles(argv);

  applyAppEnv({
    mode: process.env.APP_ENV === "hosted" ? "hosted" : "development",
  });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data: films, error } = await supabase
    .from("films")
    .select("id,title")
    .eq("media_type", "animation")
    .eq("catalog_visible", true)
    .order("title", { ascending: true });
  if (error) {
    throw error;
  }

  const allFilms = films ?? [];
  const selected = titles?.length
    ? allFilms.filter((film) =>
        titles.some(
          (title) =>
            String(film.title ?? "").toLowerCase() === title.toLowerCase()
        )
      )
    : allFilms;

  if (titles?.length && selected.length !== titles.length) {
    const found = new Set(selected.map((film) => String(film.title ?? "").toLowerCase()));
    const missing = titles.filter((title) => !found.has(title.toLowerCase()));
    throw new Error(`Missing catalog titles: ${missing.join(", ")}`);
  }

  const fingerprint = catalogFingerprint(allFilms);
  console.log(
    `ranking ${selected.length} anchor(s) against ${allFilms.length} visible films`
  );

  // Score selected anchors against the full visible catalog.
  const orders = await buildAllAnimationLikeAnchorOrders({
    supabase,
    films: allFilms,
    anchorFilms: selected,
    onProgress: (done, total, title) => {
      if (done === total || done % 25 === 0) {
        console.log(`scored ${done}/${total} (${title})`);
      }
    },
  });

  await upsertOrders(supabase, fingerprint, orders);

  if (writeSeed) {
    writeSeedJson(fingerprint, orders);
  }

  if (!titles?.length) {
    const refresh = spawnSync(
      process.execPath,
      [path.join(__dirname, "rebuild-guest-onboarding-more-like.mjs")],
      {
        stdio: "inherit",
        env: process.env,
      }
    );
    if (refresh.status !== 0) {
      throw new Error("Failed to refresh guest onboarding More-like neighbors");
    }
  }

  console.log(
    `done: wrote ${orders.length} like-orders (fingerprint ${fingerprint.slice(0, 12)}…)`
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
