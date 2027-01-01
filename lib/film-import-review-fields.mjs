import { FAMILY_MIN_AGES } from "./family-friendly-quick-filter.mjs";
import { normalizeFilmSceneStillUrls } from "./film-scene-stills.mjs";
import { FOR_ADULTS_QUICK_FILTER } from "./quick-film-filters.mjs";

/** @param {unknown} value @param {unknown} [filters] */
export function normalizeImportFamilyMinAge(value, filters) {
  if (Array.isArray(filters) && filters.includes(FOR_ADULTS_QUICK_FILTER)) return null;
  return typeof value === "number" && FAMILY_MIN_AGES.includes(value) ? value : null;
}

/** Validated changes from a discovery reviewer; preserve unrelated quick filters. */
export function buildFilmImportReviewPatch(input, candidate) {
  if (typeof input?.for_adults !== "boolean") {
    throw new Error("For adults must be true or false.");
  }
  const age = input.family_min_age;
  if (age !== null && (normalizeImportFamilyMinAge(age) == null || input.for_adults)) {
    throw new Error("Use a supported minimum age (3, 5, 7, 9 or 12), or leave it blank for an adult film.");
  }
  const supplied = input.scene_still_urls;
  const stills = normalizeFilmSceneStillUrls(supplied, [candidate.poster_url]);
  if (!Array.isArray(supplied) || stills.length !== supplied.length) {
    throw new Error("Enter up to two distinct HTTPS scene image URLs; do not reuse the poster.");
  }
  const quickFilters = new Set(
    (candidate.quick_filters ?? []).filter((token) => token !== FOR_ADULTS_QUICK_FILTER)
  );
  if (input.for_adults) {
    quickFilters.delete("family-friendly");
    quickFilters.add(FOR_ADULTS_QUICK_FILTER);
  } else if (age != null) {
    quickFilters.add("family-friendly");
  }
  return {
    scene_still_urls: stills,
    family_min_age: age,
    quick_filters: [...quickFilters],
  };
}
