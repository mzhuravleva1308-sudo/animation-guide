#!/usr/bin/env node
/**
 * Rebuild baked ?like= proximity orders for cold serverless hits.
 *
 * Usage:
 *   APP_ENV=hosted node scripts/rebuild-like-anchor-seed-orders.mjs
 *   APP_ENV=hosted node scripts/rebuild-like-anchor-seed-orders.mjs --titles Flow,"Fantastic Mr. Fox"
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { applyAppEnv } from "./load-app-env.mjs";
import { buildAnimationLikeAnchorRanking } from "../lib/catalog-like-anchor-ranking.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.join(
  __dirname,
  "../lib/catalog-like-anchor-seed-orders.json"
);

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
  return ["Flow"];
}

async function main() {
  applyAppEnv({ mode: process.env.APP_ENV === "hosted" ? "hosted" : "local" });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  const titles = parseTitles(process.argv.slice(2));
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data: films, error } = await supabase
    .from("films")
    .select("id,title")
    .eq("media_type", "animation")
    .eq("catalog_visible", true);
  if (error) {
    throw error;
  }

  const fingerprint = createHash("sha256")
    .update(
      [...(films ?? []).map((film) => film.id)].sort().join(",")
    )
    .digest("hex");

  /** @type {Record<string, { title: string, catalogFingerprint: string, orderedFilmIds: string[] }>} */
  const anchors = {};
  for (const title of titles) {
    const ranked = await buildAnimationLikeAnchorRanking({
      supabase,
      films: films ?? [],
      like: title,
    });
    if (!ranked) {
      throw new Error(`Could not rank like=${title}`);
    }
    anchors[ranked.likeAnchor.id] = {
      title: ranked.likeAnchor.title,
      catalogFingerprint: fingerprint,
      orderedFilmIds: ranked.films.map((film) => film.id),
    };
    console.log(
      `seeded ${ranked.likeAnchor.title} (${ranked.films.length} films)`
    );
  }

  const payload = {
    version: 1,
    generatedAt: new Date().toISOString(),
    anchors,
  };
  writeFileSync(OUT_PATH, `${JSON.stringify(payload)}\n`);
  console.log(`wrote ${OUT_PATH}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
