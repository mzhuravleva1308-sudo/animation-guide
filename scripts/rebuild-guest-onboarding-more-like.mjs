#!/usr/bin/env node
/**
 * Pre-save the first More-like neighbors for guest onboarding.
 * The picker only shows 3 posters, so each film keeps a short neighbor list
 * (extra ids cover titles the guest already liked).
 *
 * Usage:
 *   APP_ENV=hosted node scripts/rebuild-guest-onboarding-more-like.mjs
 *   APP_ENV=local node scripts/rebuild-guest-onboarding-more-like.mjs
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { applyAppEnv } from "./load-app-env.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.join(
  __dirname,
  "../lib/guest-onboarding-more-like.json"
);
const PRESAVE_NEIGHBOR_COUNT = 12;
const PAGE_SIZE = 1000;

async function fetchAll(queryFactory) {
  const rows = [];
  for (let from = 0; from < 20_000; from += PAGE_SIZE) {
    const { data, error } = await queryFactory().range(from, from + PAGE_SIZE - 1);
    if (error) {
      throw error;
    }
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) {
      break;
    }
  }
  return rows;
}

function hasPoster(film) {
  return Boolean(
    (typeof film?.poster_url === "string" && film.poster_url.trim()) ||
      (typeof film?.image_url === "string" && film.image_url.trim())
  );
}

async function main() {
  applyAppEnv({
    mode: process.env.APP_ENV === "hosted" ? "hosted" : "development",
  });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const films = await fetchAll(() =>
    supabase
      .from("films")
      .select("id,title,poster_url,image_url")
      .eq("media_type", "animation")
      .eq("catalog_visible", true)
  );
  const orders = await fetchAll(() =>
    supabase
      .from("film_catalog_like_orders")
      .select("anchor_film_id, ordered_film_ids")
  );

  const filmById = new Map(films.map((film) => [film.id, film]));
  /** @type {Record<string, string[]>} */
  const neighbors = {};
  let shortAnchors = 0;

  for (const order of orders) {
    const anchorId = String(order.anchor_film_id ?? "");
    if (!filmById.has(anchorId)) {
      continue;
    }
    const ids = [];
    for (const rawId of order.ordered_film_ids ?? []) {
      const id = String(rawId);
      if (!id || id === anchorId || ids.includes(id)) {
        continue;
      }
      const film = filmById.get(id);
      if (!film || !hasPoster(film)) {
        continue;
      }
      ids.push(id);
      if (ids.length >= PRESAVE_NEIGHBOR_COUNT) {
        break;
      }
    }
    if (ids.length < 3) {
      shortAnchors += 1;
    }
    neighbors[anchorId] = ids;
  }

  writeFileSync(
    OUT_PATH,
    `${JSON.stringify({
      version: 1,
      generatedAt: new Date().toISOString(),
      neighborCount: PRESAVE_NEIGHBOR_COUNT,
      neighbors,
    })}\n`
  );

  console.log(
    `wrote ${Object.keys(neighbors).length} onboarding neighbor lists (${shortAnchors} short) to ${OUT_PATH}`
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
