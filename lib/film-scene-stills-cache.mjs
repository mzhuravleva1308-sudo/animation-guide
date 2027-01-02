import { normalizeFilmSceneStillUrls, sceneStillSourceKey } from "./film-scene-stills.mjs";

export const FILM_SCENE_STILLS_BUCKET = "film-scene-stills";

export const SCENE_STILL_THUMB_WIDTH = 480;
export const SCENE_STILL_FULL_WIDTH = 1920;
export const SCENE_STILL_THUMB_JPEG_QUALITY = 80;
export const SCENE_STILL_FULL_JPEG_QUALITY = 88;

/**
 * @typedef {{ source: string, thumb: string, full: string }} CachedSceneStill
 */

/**
 * @param {unknown} value
 * @returns {CachedSceneStill[]}
 */
export function normalizeSceneStillCached(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  const entries = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const source = String(raw.source ?? "").trim();
    const thumb = String(raw.thumb ?? "").trim();
    const full = String(raw.full ?? "").trim();
    if (!source || !thumb || !full) continue;
    entries.push({ source, thumb, full });
    if (entries.length >= 2) break;
  }
  return entries;
}

/**
 * @param {string} url
 * @param {string} supabaseUrl
 */
export function isCachedSceneStillUrl(url, supabaseUrl) {
  if (!url || !supabaseUrl) {
    return false;
  }
  const base = supabaseUrl.replace(/\/$/, "");
  return url.startsWith(
    `${base}/storage/v1/object/public/${FILM_SCENE_STILLS_BUCKET}/`
  );
}

/**
 * @param {string} filmId
 * @param {number} index 1-based slot
 * @param {"thumb" | "full"} variant
 * @param {string} [extension]
 */
export function buildSceneStillStoragePath(filmId, index, variant, extension = "jpg") {
  return `${filmId}/${index}-${variant}.${extension}`;
}

/**
 * @param {string} supabaseUrl
 * @param {string} filmId
 * @param {number} index
 * @param {"thumb" | "full"} variant
 * @param {string} [extension]
 */
export function buildPublicSceneStillUrl(
  supabaseUrl,
  filmId,
  index,
  variant,
  extension = "jpg"
) {
  const base = supabaseUrl.replace(/\/$/, "");
  return `${base}/storage/v1/object/public/${FILM_SCENE_STILLS_BUCKET}/${buildSceneStillStoragePath(
    filmId,
    index,
    variant,
    extension
  )}`;
}

/**
 * Source URLs we should cache for this animation film.
 *
 * @param {{
 *   id?: string | null,
 *   media_type?: string | null,
 *   scene_still_urls?: string[] | null,
 *   poster_url?: string | null,
 *   image_url?: string | null,
 * }} film
 * @param {Array<{ fullSrc: string }>} [legacyManifestStills]
 * @returns {string[]}
 */
export function listSceneStillCacheSources(film, legacyManifestStills = []) {
  if (film?.media_type === "live_action") {
    return [];
  }

  if (Array.isArray(film.scene_still_urls)) {
    return normalizeFilmSceneStillUrls(film.scene_still_urls, [
      film.poster_url,
      film.image_url,
    ]);
  }

  if (film.scene_still_urls != null) {
    return [];
  }

  return legacyManifestStills
    .map((still) => String(still?.fullSrc ?? still?.src ?? "").trim())
    .filter(Boolean)
    .slice(0, 2);
}

/**
 * @param {CachedSceneStill[]} cached
 * @param {string[]} sourceUrls
 */
export function sceneStillCacheCoversSources(cached, sourceUrls) {
  if (!sourceUrls.length) {
    return true;
  }
  if (cached.length < sourceUrls.length) {
    return false;
  }

  const bySource = new Map(
    cached.map((entry) => [sceneStillSourceKey(entry.source), entry])
  );

  return sourceUrls.every((url) => {
    const entry = bySource.get(sceneStillSourceKey(url));
    return Boolean(entry?.thumb && entry?.full);
  });
}

/**
 * @param {{
 *   id?: string | null,
 *   media_type?: string | null,
 *   scene_still_urls?: string[] | null,
 *   scene_still_cached?: unknown,
 *   poster_url?: string | null,
 *   image_url?: string | null,
 * }} film
 * @param {string} supabaseUrl
 * @param {{ force?: boolean, legacyManifestStills?: Array<{ fullSrc: string }> }} [options]
 */
export function filmNeedsSceneStillCache(film, supabaseUrl, options = {}) {
  const force = Boolean(options.force);
  const sources = listSceneStillCacheSources(
    film,
    options.legacyManifestStills ?? []
  );

  if (!sources.length || !film?.id) {
    return false;
  }

  if (force) {
    return true;
  }

  const cached = normalizeSceneStillCached(film.scene_still_cached);
  if (!sceneStillCacheCoversSources(cached, sources)) {
    return true;
  }

  return cached.some(
    (entry) =>
      !isCachedSceneStillUrl(entry.thumb, supabaseUrl) ||
      !isCachedSceneStillUrl(entry.full, supabaseUrl)
  );
}

/**
 * @param {CachedSceneStill[]} cached
 * @returns {{ src: string, fullSrc: string }[]}
 */
export function catalogStillsFromCached(cached) {
  return normalizeSceneStillCached(cached).map((entry) => ({
    src: entry.thumb,
    fullSrc: entry.full,
  }));
}

/**
 * Merge freshly cached slots with unchanged prior entries.
 *
 * @param {CachedSceneStill[]} previous
 * @param {CachedSceneStill[]} next
 * @param {string[]} sourceUrls
 */
export function mergeSceneStillCache(previous, next, sourceUrls) {
  const merged = new Map(
    previous.map((entry) => [sceneStillSourceKey(entry.source), entry])
  );
  for (const entry of next) {
    merged.set(sceneStillSourceKey(entry.source), entry);
  }

  return sourceUrls
    .map((url) => merged.get(sceneStillSourceKey(url)))
    .filter((entry) => Boolean(entry?.thumb && entry?.full));
}