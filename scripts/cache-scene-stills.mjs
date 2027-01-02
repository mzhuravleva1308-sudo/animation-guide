import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyAppEnv } from "./load-app-env.mjs";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { getCatalogFilmStills } from "../lib/catalog-film-stills.mjs";
import {
  FILM_SCENE_STILLS_BUCKET,
  SCENE_STILL_FULL_JPEG_QUALITY,
  SCENE_STILL_FULL_WIDTH,
  SCENE_STILL_THUMB_JPEG_QUALITY,
  SCENE_STILL_THUMB_WIDTH,
  buildPublicSceneStillUrl,
  buildSceneStillStoragePath,
  filmNeedsSceneStillCache,
  listSceneStillCacheSources,
  mergeSceneStillCache,
  normalizeSceneStillCached,
  cachedSceneStillMatchesSource,
  sceneStillCacheEntriesEqual,
} from "../lib/film-scene-stills-cache.mjs";
import { sceneStillSourceKey } from "../lib/film-scene-stills.mjs";
import {
  describeFilmScope,
  loadScopedFilms,
  parseFilmScopeArgs,
} from "./film-scope.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

applyAppEnv();

const scope = parseFilmScopeArgs(process.argv.slice(2));
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const force =
  scope.passthrough.includes("--force") || process.argv.includes("--force");

if (!supabaseUrl) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
}

if (!supabaseKey) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function downloadBytes(url) {
  if (url.startsWith("legacy:")) {
    const relative = url.slice("legacy:".length);
    const filePath = path.join(REPO_ROOT, "public", relative.replace(/^\//, ""));
    const buffer = readFileSync(filePath);
    if (!buffer.length) {
      throw new Error("Legacy still file was empty");
    }
    return { buffer, contentType: "image/jpeg" };
  }

  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) {
    throw new Error(`Download failed (${response.status})`);
  }
  const contentType = response.headers.get("content-type");
  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length) {
    throw new Error("Downloaded image was empty");
  }
  return { buffer, contentType };
}

async function encodeSceneStillVariants(buffer) {
  const thumb = await sharp(buffer)
    .rotate()
    .resize({
      width: SCENE_STILL_THUMB_WIDTH,
      withoutEnlargement: true,
    })
    .jpeg({ quality: SCENE_STILL_THUMB_JPEG_QUALITY, mozjpeg: true })
    .toBuffer();

  const full = await sharp(buffer)
    .rotate()
    .resize({
      width: SCENE_STILL_FULL_WIDTH,
      withoutEnlargement: true,
    })
    .jpeg({ quality: SCENE_STILL_FULL_JPEG_QUALITY, mozjpeg: true })
    .toBuffer();

  return { thumb, full };
}

function legacySourceUrl(publicPath) {
  const normalized = String(publicPath).replace(/^\//, "");
  return `legacy:${normalized}`;
}

function resolveLegacyManifestStills(film) {
  return getCatalogFilmStills(film.id).map((still) => {
    const pick = String(still.fullSrc || still.src || "").trim();
    if (!pick) return { fullSrc: "" };
    return {
      fullSrc: pick.startsWith("http") ? pick : legacySourceUrl(pick.replace(/^\//, "")),
    };
  });
}

function resolveSourceUrls(film) {
  const legacy = resolveLegacyManifestStills(film);
  return listSceneStillCacheSources(film, legacy);
}

async function uploadVariant(filmId, index, variant, buffer) {
  const storagePath = buildSceneStillStoragePath(filmId, index, variant, "jpg");
  const { error } = await supabase.storage.from(FILM_SCENE_STILLS_BUCKET).upload(storagePath, buffer, {
    contentType: "image/jpeg",
    upsert: true,
  });
  if (error) {
    throw new Error(error.message);
  }
  return buildPublicSceneStillUrl(supabaseUrl, filmId, index, variant, "jpg");
}

async function cacheFilmStills(film) {
  const sourceUrls = resolveSourceUrls(film);
  if (!sourceUrls.length) {
    return { skipped: true };
  }

  const previous = normalizeSceneStillCached(film.scene_still_cached);
  const fresh = [];
  /** @type {string[]} */
  const slotErrors = [];

  for (let index = 0; index < sourceUrls.length; index += 1) {
    const source = sourceUrls[index];
    const slot = index + 1;
    const existing = previous.find(
      (entry) => sceneStillSourceKey(entry.source) === sceneStillSourceKey(source)
    );
    if (
      !force &&
      existing &&
      existing.thumb &&
      existing.full &&
      existing.thumb.includes(`/${film.id}/${slot}-thumb.`) &&
      existing.full.includes(`/${film.id}/${slot}-full.`)
    ) {
      fresh.push(existing);
      continue;
    }

    try {
      const { buffer } = await downloadBytes(source);
      const { thumb, full } = await encodeSceneStillVariants(buffer);
      const thumbUrl = await uploadVariant(film.id, slot, "thumb", thumb);
      const fullUrl = await uploadVariant(film.id, slot, "full", full);
      fresh.push({ source, thumb: thumbUrl, full: fullUrl });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      slotErrors.push(`slot ${slot}: ${message}`);
      if (existing && cachedSceneStillMatchesSource(existing, source)) {
        fresh.push(existing);
      }
    }
  }

  if (!fresh.length) {
    return { failed: true, slotErrors };
  }

  const merged = mergeSceneStillCache(previous, fresh, sourceUrls);
  if (sceneStillCacheEntriesEqual(previous, merged)) {
    return { unchanged: true, cached: merged.length, slotErrors };
  }

  const { error: updateError } = await supabase
    .from("films")
    .update({ scene_still_cached: merged })
    .eq("id", film.id);

  if (updateError) {
    throw new Error(updateError.message);
  }

  return { cached: merged.length, slotErrors };
}

async function main() {
  const films = await loadScopedFilms(supabase, scope, {
    select:
      "id, title, media_type, scene_still_urls, scene_still_cached, poster_url, image_url",
  });

  const toCache = films.filter((film) =>
    filmNeedsSceneStillCache(film, supabaseUrl, {
      force,
      legacyManifestStills: resolveLegacyManifestStills(film),
    })
  );

  console.log(`Scope: ${describeFilmScope(scope)}`);
  console.log(
    `Scene stills to cache: ${toCache.length} (${films.length} total, force=${force})`
  );

  let cached = 0;
  let skipped = films.length - toCache.length;
  const failed = [];

  for (const film of toCache) {
    try {
      const result = await cacheFilmStills(film);
      if (result.skipped || result.unchanged) {
        skipped += 1;
        if (result.unchanged) {
          console.log(`Unchanged: ${film.title}`);
        }
        continue;
      }
      if (result.failed) {
        failed.push({
          id: film.id,
          title: film.title,
          error: result.slotErrors?.join("; ") || "No stills cached",
        });
        continue;
      }
      cached += 1;
      if (result.slotErrors?.length) {
        console.log(
          `Cached: ${film.title} (${result.cached} stills, warnings: ${result.slotErrors.join("; ")})`
        );
        failed.push({
          id: film.id,
          title: film.title,
          error: result.slotErrors.join("; "),
        });
      } else {
        console.log(`Cached: ${film.title} (${result.cached} stills)`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failed.push({ id: film.id, title: film.title, error: message });
      console.log(`Failed: ${film.title} — ${message}`);
    }
  }

  console.log(
    `\nDone. Cached: ${cached}, Skipped: ${skipped}, Failed: ${failed.length}`
  );

  if (failed.length > 0) {
    console.log("\nFailed films:");
    for (const item of failed) {
      console.log(`  - ${item.title} (${item.id}): ${item.error}`);
    }
    process.exitCode = 1;
  }
}

main();