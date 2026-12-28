/**
 * Catalog browse stills (TMDB scene frames under public/catalog/stills).
 * Thumbs for the card; `fullSrc` loads in the lightbox only.
 */
import catalogFilmStills from "./catalog-film-stills.json";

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

/**
 * Attach catalog card stills to a film payload sent to the client.
 *
 * @template {{ id?: string | null }} T
 * @param {T} film
 * @returns {T & { catalog_stills: CatalogFilmStill[] }}
 */
export function attachCatalogFilmStills(film) {
  return {
    ...film,
    catalog_stills: getCatalogFilmStills(film?.id),
  };
}

/**
 * @template {{ id?: string | null }} T
 * @param {T[] | null | undefined} films
 * @returns {Array<T & { catalog_stills: CatalogFilmStill[] }>}
 */
export function attachCatalogFilmStillsToFilms(films) {
  return (films ?? []).map(attachCatalogFilmStills);
}
