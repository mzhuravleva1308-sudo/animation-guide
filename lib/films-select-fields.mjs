/**
 * Catalog/search field lists. Prefer including watch_availability; callers can
 * fall back if the hosted column is not migrated yet.
 */

export const PUBLIC_CATALOG_FILM_FIELDS_BASE = [
  "id",
  "title",
  "director",
  "year",
  "country",
  "production_countries",
  "primary_country",
  "duration_minutes",
  "festival",
  "poster_url",
  "image_url",
  "trailer_url",
  "availability",
  "synopsis",
  "what_it_is",
  "the_mood",
  "technique",
  "material_fact",
  "cold_start_score",
  "quick_filters",
  "family_min_age",
  "media_type",
];

export const PUBLIC_CATALOG_FILM_FIELDS_LEGACY_BASE =
  PUBLIC_CATALOG_FILM_FIELDS_BASE.filter(
    (field) =>
      field !== "production_countries" && field !== "primary_country"
  );

export const PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH = [
  ...PUBLIC_CATALOG_FILM_FIELDS_BASE,
  "watch_availability",
].join(", ");

export const PUBLIC_CATALOG_FILM_FIELDS_WITHOUT_WATCH =
  PUBLIC_CATALOG_FILM_FIELDS_BASE.join(", ");

export const PUBLIC_CATALOG_FILM_FIELDS_LEGACY_WITH_WATCH = [
  ...PUBLIC_CATALOG_FILM_FIELDS_LEGACY_BASE,
  "watch_availability",
].join(", ");

export const PUBLIC_CATALOG_FILM_FIELDS_LEGACY_WITHOUT_WATCH =
  PUBLIC_CATALOG_FILM_FIELDS_LEGACY_BASE.join(", ");

export const SEARCH_FILM_SELECT_FIELDS_BASE = [
  "id",
  "title",
  "original_title",
  "director",
  "year",
  "country",
  "production_countries",
  "primary_country",
  "duration_minutes",
  "poster_url",
  "image_url",
  "trailer_url",
  "availability",
  "synopsis",
  "what_it_is",
  "the_mood",
  "technique",
  "material_fact",
  "media_type",
  "moods",
  "aesthetic_tags",
  "narrative_tags",
];

export const SEARCH_FILM_SELECT_FIELDS_WITH_WATCH = [
  ...SEARCH_FILM_SELECT_FIELDS_BASE,
  "watch_availability",
].join(", ");

export const SEARCH_FILM_SELECT_FIELDS_WITHOUT_WATCH =
  SEARCH_FILM_SELECT_FIELDS_BASE.join(", ");

/**
 * Keep pre-migration databases readable without hiding other query failures.
 * @template {{ error: { message: string } | null }} T
 * @param {string} select
 * @param {(fields: string) => PromiseLike<T>} query
 * @returns {Promise<T>}
 */
export async function selectWithFilmSceneStills(select, query) {
  const withCached = `${select}, scene_still_urls, scene_still_cached`;
  const result = await query(withCached);
  const message = result.error?.message ?? "";
  if (/scene_still_(urls|cached)/i.test(message) && /does not exist|could not find|schema cache/i.test(message)) {
    const legacy = await query(`${select}, scene_still_urls`);
    const legacyMessage = legacy.error?.message ?? "";
    if (/scene_still_urls/i.test(legacyMessage) && /does not exist|could not find|schema cache/i.test(legacyMessage)) {
      return query(select);
    }
    return legacy;
  }
  return result;
}

/**
 * @param {string | null | undefined} message
 */
export function isMissingWatchAvailabilityColumnError(message) {
  const text = String(message ?? "");
  return (
    /watch_availability/i.test(text) &&
    /(does not exist|could not find|schema cache|column)/i.test(text)
  );
}

/**
 * @param {string | null | undefined} message
 */
export function isMissingProductionCountriesColumnError(message) {
  const text = String(message ?? "");
  return (
    /production_countries|primary_country/i.test(text) &&
    /(does not exist|could not find|schema cache|column)/i.test(text)
  );
}

/**
 * @param {string | null | undefined} message
 */
export function isMissingFamilyMinAgeColumnError(message) {
  const text = String(message ?? "");
  return (
    /family_min_age/i.test(text) &&
    /(does not exist|could not find|schema cache|column)/i.test(text)
  );
}

function withoutFamilyMinAge(select) {
  return String(select)
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part && part !== "family_min_age")
    .join(", ");
}

/**
 * Pick a public catalog select list that matches available columns.
 * @param {string | null | undefined} errorMessage
 * @param {{ withWatch?: boolean }} [options]
 */
export function resolvePublicCatalogFilmSelect(errorMessage, options = {}) {
  const withWatch = options.withWatch !== false;
  if (isMissingProductionCountriesColumnError(errorMessage)) {
    return withWatch
      ? PUBLIC_CATALOG_FILM_FIELDS_LEGACY_WITH_WATCH
      : PUBLIC_CATALOG_FILM_FIELDS_LEGACY_WITHOUT_WATCH;
  }
  let select = withWatch
    ? PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH
    : PUBLIC_CATALOG_FILM_FIELDS_WITHOUT_WATCH;
  if (isMissingWatchAvailabilityColumnError(errorMessage)) {
    select = PUBLIC_CATALOG_FILM_FIELDS_WITHOUT_WATCH;
  }
  if (isMissingFamilyMinAgeColumnError(errorMessage)) {
    select = withoutFamilyMinAge(select);
  }
  return select;
}
