/**
 * Catalog browse stills (TMDB scene frames under public/catalog/stills).
 * Thumbs for the card; `fullSrc` loads in the lightbox only.
 */
import catalogFilmStills from "./catalog-film-stills.json" with { type: "json" };
import {
  cachedSceneStillMatchesSource,
  listSceneStillCacheSources,
  normalizeSceneStillCached,
} from "./film-scene-stills-cache.mjs";
import {
  normalizeFilmSceneStillUrls,
  sceneStillPreviewUrl,
  sceneStillSourceKey,
} from "./film-scene-stills.mjs";

/**
 * @param {string} thumbPath
 * @returns {string}
 */
function fullStillPath(thumbPath) {
  return String(thumbPath).replace(/(\.[a-z0-9]+)$/i, "-full$1");
}

/**
 * @typedef {{ src: string, fullSrc: string }} CatalogFilmStill
 */

/**
 * @param {string | null | undefined} filmId
 * @returns {CatalogFilmStill[]}
 */
export function getCatalogFilmStills(filmId) {
  if (!filmId) {
    return [];
  }
  const entry = catalogFilmStills?.films?.[filmId];
  if (!entry?.stills?.length) {
    return [];
  }
  return entry.stills
    .map((src) => String(src ?? "").trim())
    .filter(Boolean)
    .slice(0, 2)
    .map((src) => ({
      src,
      fullSrc: fullStillPath(src),
    }));
}

function legacyManifestSourceUrls(filmId) {
  return getCatalogFilmStills(filmId).map((still) => {
    const pick = String(still.fullSrc || still.src || "").trim();
    if (!pick) return "";
    return pick.startsWith("http") ? pick : `legacy:${pick.replace(/^\//, "")}`;
  });
}

/**
 * Resolve each catalog still slot: cached (matching source) → legacy file → remote preview.
 *
 * @param {{
 *   id?: string | null,
 *   scene_still_urls?: string[] | null,
 *   scene_still_cached?: unknown,
 *   poster_url?: string | null,
 *   image_url?: string | null,
 * }} film
 * @returns {CatalogFilmStill[]}
 */
export function resolveCatalogFilmStills(film) {
  if (Array.isArray(film.scene_still_urls) && film.scene_still_urls.length === 0) {
    return [];
  }

  const legacyCardStills =
    film.scene_still_urls == null ? getCatalogFilmStills(film.id) : [];
  const legacySources = legacyManifestSourceUrls(film.id).map((fullSrc) => ({ fullSrc }));
  const sourceUrls = listSceneStillCacheSources(film, legacySources);

  const cachedBySource = new Map(
    normalizeSceneStillCached(film.scene_still_cached).map((entry) => [
      sceneStillSourceKey(entry.source),
      entry,
    ])
  );

  /** @type {CatalogFilmStill[]} */
  const catalogStills = [];

  for (let index = 0; index < sourceUrls.length; index += 1) {
    const source = sourceUrls[index];
    const cached = cachedBySource.get(sceneStillSourceKey(source));

    if (cachedSceneStillMatchesSource(cached, source)) {
      catalogStills.push({ src: cached.thumb, fullSrc: cached.full });
      continue;
    }

    if (film.scene_still_urls == null && legacyCardStills[index]) {
      catalogStills.push(legacyCardStills[index]);
      continue;
    }

    if (!source.startsWith("legacy:")) {
      catalogStills.push({
        src: sceneStillPreviewUrl(source),
        fullSrc: source,
      });
    }
  }

  return catalogStills;
}

/**
 * Attach catalog card stills to a film payload sent to the client.
 *
 * @template {{ id?: string | null, scene_still_urls?: string[] | null, scene_still_cached?: unknown, poster_url?: string | null, image_url?: string | null }} T
 * @param {T} film
 * @returns {T & { catalog_stills: CatalogFilmStill[] }}
 */
export function attachCatalogFilmStills(film) {
  return {
    ...film,
    catalog_stills: resolveCatalogFilmStills(film),
  };
}

/**
 * @template {{ id?: string | null, scene_still_urls?: string[] | null, poster_url?: string | null, image_url?: string | null }} T
 * @param {T[] | null | undefined} films
 * @returns {Array<T & { catalog_stills: CatalogFilmStill[] }>}
 */
export function attachCatalogFilmStillsToFilms(films) {
  return (films ?? []).map(attachCatalogFilmStills);
}
