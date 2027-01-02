/**
 * Catalog-filter guides: intro + auto film cards from live catalog rows.
 * No fixed title list — matching films appear when they enter the public catalog.
 */

import {
  filmMatchesTechniqueFilter,
  isAnimationTechniqueFilter,
  listTechniqueFiltersPresentOnFilms,
} from "../animation-technique-filters.mjs";
import { getAwardFestivalFiltersForFilms } from "../award-festival-filters.mjs";
import { normalizeCountryName } from "../catalog-analytics.mjs";
import { getFilmPrimaryCountry } from "../film-production-countries.mjs";
import { normalizeWatchAvailability } from "../film-watch-availability.mjs";
import { filterFilmsByQuickFilter } from "../quick-film-filters.mjs";

/**
 * Standard catalog chips for country / auto guides (Light = connection).
 * @type {readonly string[]}
 */
export const CATALOG_FILTER_GUIDE_QUICK_FILTERS = Object.freeze([
  "recent",
  "award-winners",
  "stop-motion",
  "sci-fi",
  "connection",
]);

/**
 * Chips a guide may offer. Technique guides drop the technique picker:
 * every film on the page already shares that technique.
 *
 * @param {{ catalogFilter?: GuideCatalogFilter } | null | undefined} guide
 * @returns {readonly string[]}
 */
export function listCatalogFilterGuideCandidateQuickFilters(guide) {
  let filters = [...CATALOG_FILTER_GUIDE_QUICK_FILTERS];
  if (buildCatalogTechniquesFilter(guide?.catalogFilter?.techniques).length > 0) {
    filters = filters.filter((id) => id !== "stop-motion");
  }
  if (guide?.catalogFilter?.awardWinners === true) {
    filters = filters.filter((id) => id !== "award-winners");
  }
  return filters;
}

/**
 * Restrict quick-filter chips to ones that match at least one guide film.
 *
 * @param {object[]} films
 * @param {Set<string>} awardWinningFilmIdSet
 * @param {readonly string[]} [candidateFilters]
 * @returns {string[]}
 */
export function listAvailableCatalogFilterGuideQuickFilters(
  films,
  awardWinningFilmIdSet,
  candidateFilters = CATALOG_FILTER_GUIDE_QUICK_FILTERS
) {
  const list = films ?? [];
  const presentFestivals = getAwardFestivalFiltersForFilms(list, {
    presentOnly: true,
  });
  const presentTechniques = listTechniqueFiltersPresentOnFilms(list);

  return candidateFilters.filter((filterId) => {
    if (filterId === "award-winners") {
      return (
        list.some((film) => awardWinningFilmIdSet.has(film.id)) ||
        presentFestivals.length > 0
      );
    }
    if (filterId === "stop-motion") {
      return presentTechniques.length > 0;
    }
    return (
      filterFilmsByQuickFilter(list, filterId, awardWinningFilmIdSet).length > 0
    );
  });
}

/**
 * @typedef {{
 *   countries?: string[],
 *   familyMinAges?: Array<3 | 5 | 7 | 9 | 12 | number>,
 *   quickFilters?: string[],
 *   techniques?: string[],
 *   awardWinners?: boolean,
 *   years?: number[],
 *   includeWithoutWatch?: boolean,
 *   sort?: "year-desc" | "year-asc" | "title",
 *   groupHeading?: string,
 * }} GuideCatalogFilter
 */

/**
 * @param {unknown} guide
 * @returns {guide is { catalogFilter: GuideCatalogFilter }}
 */
export function isCatalogFilterGuide(guide) {
  const filter = guide?.catalogFilter;
  if (!filter || typeof filter !== "object") {
    return false;
  }
  const countries = filter.countries;
  const familyMinAges = filter.familyMinAges;
  const hasCountries = Array.isArray(countries) && countries.length > 0;
  const hasFamilyAges =
    Array.isArray(familyMinAges) && familyMinAges.length > 0;
  const hasQuickFilters =
    buildCatalogQuickFiltersFilter(filter.quickFilters).length > 0;
  const hasTechniques =
    buildCatalogTechniquesFilter(filter.techniques).length > 0;
  const hasAwardWinners = filter.awardWinners === true;
  const hasYears = buildCatalogYearsFilter(filter.years).length > 0;
  return (
    hasCountries ||
    hasFamilyAges ||
    hasQuickFilters ||
    hasTechniques ||
    hasAwardWinners ||
    hasYears
  );
}

/**
 * Known technique ids (e.g. "stop-motion", "rotoscope"); unknown ids are dropped.
 *
 * @param {unknown} techniques
 * @returns {import("../animation-technique-filters.mjs").AnimationTechniqueFilterId[]}
 */
export function buildCatalogTechniquesFilter(techniques) {
  if (!Array.isArray(techniques)) {
    return [];
  }
  return [...new Set(techniques.filter(isAnimationTechniqueFilter))];
}

/**
 * Match films made with at least one of the techniques, using the same matcher
 * as the catalog technique picker.
 *
 * @param {{ technique?: string | null } | null | undefined} film
 * @param {string[]} techniques
 */
export function filmMatchesCatalogFilterTechniques(film, techniques) {
  return buildCatalogTechniquesFilter(techniques).some((id) =>
    filmMatchesTechniqueFilter(film ?? {}, id)
  );
}

/**
 * Normalized editorial tags for a quick_filters `.overlaps(...)` prefilter.
 *
 * @param {unknown} quickFilters
 * @returns {string[]}
 */
export function buildCatalogQuickFiltersFilter(quickFilters) {
  if (!Array.isArray(quickFilters)) {
    return [];
  }
  return [
    ...new Set(
      quickFilters.map((value) => String(value ?? "").trim()).filter(Boolean)
    ),
  ];
}

/**
 * @param {unknown} years
 * @returns {number[]}
 */
export function buildCatalogYearsFilter(years) {
  if (!Array.isArray(years)) {
    return [];
  }
  const out = [];
  const seen = new Set();
  for (const value of years) {
    const n = typeof value === "number" ? value : Number(value);
    if (!Number.isInteger(n) || seen.has(n)) continue;
    seen.add(n);
    out.push(n);
  }
  return out;
}

/**
 * When no years are configured, every film passes.
 *
 * @param {{ year?: number | null } | null | undefined} film
 * @param {unknown} years
 */
export function filmMatchesCatalogFilterYears(film, years) {
  const wanted = buildCatalogYearsFilter(years);
  if (wanted.length === 0) {
    return true;
  }
  const year = Number(film?.year);
  return Number.isInteger(year) && wanted.includes(year);
}

/**
 * Match films carrying at least one of the editorial tags (e.g. "for-adults").
 *
 * @param {{ quick_filters?: string[] | null } | null | undefined} film
 * @param {string[]} quickFilters
 */
export function filmMatchesCatalogFilterQuickFilters(film, quickFilters) {
  const tags = film?.quick_filters ?? [];
  return buildCatalogQuickFiltersFilter(quickFilters).some((tag) =>
    tags.includes(tag)
  );
}

/**
 * Base filter visibility on the full list, not the number of filtered results.
 *
 * @param {unknown} guide
 * @param {number} unfilteredFilmCount
 */
export function shouldShowCatalogFilterGuideQuickFilters(guide, unfilteredFilmCount) {
  return unfilteredFilmCount > 10 && isCatalogFilterGuide(guide);
}

/**
 * Normalized closed-vocabulary ages for a family_min_age `.in(...)` prefilter.
 *
 * @param {unknown[]} ages
 * @returns {Array<3 | 5 | 7 | 9 | 12>}
 */
export function buildCatalogFamilyMinAgesFilter(ages) {
  /** @type {Array<3 | 5 | 7 | 9 | 12>} */
  const out = [];
  const seen = new Set();
  for (const value of ages ?? []) {
    const n = typeof value === "number" ? value : Number(value);
    if (![3, 5, 7, 9, 12].includes(n) || seen.has(n)) continue;
    seen.add(n);
    out.push(/** @type {3 | 5 | 7 | 9 | 12} */ (n));
  }
  return out;
}

/**
 * @param {{ family_min_age?: number | null } | null | undefined} film
 * @param {Array<3 | 5 | 7 | 9 | 12 | number>} ages
 */
export function filmMatchesCatalogFilterFamilyMinAges(film, ages) {
  const wanted = new Set(buildCatalogFamilyMinAgesFilter(ages));
  if (wanted.size === 0) {
    return false;
  }
  const age = Number(film?.family_min_age);
  return Number.isInteger(age) && wanted.has(/** @type {3 | 5 | 7 | 9 | 12} */ (age));
}

/**
 * Catalog-filter guides only list titles with a Where to watch snapshot,
 * unless the guide sets `includeWithoutWatch`.
 *
 * @param {{ watch_availability?: unknown } | null | undefined} film
 */
export function filmHasWhereToWatch(film) {
  return Boolean(
    normalizeWatchAvailability(film?.watch_availability)?.offers?.length
  );
}

/**
 * Match country guides on primary_country only (not every co-production credit).
 *
 * @param {{
 *   primary_country?: string | null,
 *   production_countries?: string[] | null,
 *   country?: string | null,
 * } | null | undefined} film
 * @param {string[]} countries
 */
export function filmMatchesCatalogFilterCountries(film, countries) {
  const wanted = (countries ?? [])
    .map((country) => normalizeCountryName(country) ?? String(country ?? "").trim())
    .map((country) => country.toLowerCase())
    .filter(Boolean);
  if (wanted.length === 0) {
    return false;
  }

  const primary = getFilmPrimaryCountry(film);
  if (!primary) {
    return false;
  }
  return wanted.includes(primary.toLowerCase());
}

/**
 * @template T
 * @param {T[]} films
 * @param {"year-desc" | "year-asc" | "title" | undefined} sort
 * @returns {T[]}
 */
export function sortCatalogFilterFilms(films, sort = "year-desc") {
  const list = [...(films ?? [])];
  const watchRank = (film) => (filmHasWhereToWatch(film) ? 0 : 1);
  const titleCmp = (a, b) =>
    String(a.title ?? "").localeCompare(String(b.title ?? ""), "en", {
      sensitivity: "base",
    });

  if (sort === "title") {
    return list.sort((a, b) => {
      const watchDelta = watchRank(a) - watchRank(b);
      if (watchDelta !== 0) return watchDelta;
      return titleCmp(a, b);
    });
  }
  const ascending = sort === "year-asc";
  return list.sort((a, b) => {
    const watchDelta = watchRank(a) - watchRank(b);
    if (watchDelta !== 0) return watchDelta;

    const yearA = Number(a.year);
    const yearB = Number(b.year);
    const safeA = Number.isFinite(yearA) ? yearA : ascending ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    const safeB = Number.isFinite(yearB) ? yearB : ascending ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    if (safeA !== safeB) {
      return ascending ? safeA - safeB : safeB - safeA;
    }
    return titleCmp(a, b);
  });
}

/**
 * Build PostgREST `or` clause for a legacy country ilike prefilter.
 * Always re-check with {@link filmMatchesCatalogFilterCountries} after fetch.
 *
 * @param {string[]} countries
 * @returns {string | null}
 */
export function buildCatalogCountryOrFilter(countries) {
  const parts = (countries ?? [])
    .map((country) => String(country ?? "").trim())
    .filter(Boolean)
    .map((country) => {
      const escaped = country.replace(/[%_,]/g, (ch) => `\\${ch}`);
      return `country.ilike.%${escaped}%`;
    });
  return parts.length > 0 ? parts.join(",") : null;
}

/**
 * Normalized country names for a primary_country `.in(...)` prefilter.
 *
 * @param {string[]} countries
 * @returns {string[]}
 */
export function buildCatalogProductionCountriesFilter(countries) {
  return (countries ?? [])
    .map((country) => normalizeCountryName(country) ?? String(country ?? "").trim())
    .filter(Boolean);
}

/**
 * @param {{ catalogFilter?: GuideCatalogFilter, groups?: unknown[] }} guide
 * @param {Array<{ id?: string, title?: string, year?: number | null, country?: string | null }>} films
 * @returns {{
 *   groups: Array<{
 *     heading: string,
 *     description?: string,
 *     items: Array<{
 *       kind: "catalog",
 *       film: object,
 *       note: null,
 *       awards: null,
 *     }>,
 *   }>,
 *   missingTitles: string[],
 * }}
 */
export function resolveCatalogFilterGuide(guide, films) {
  if (!isCatalogFilterGuide(guide)) {
    return { groups: [], missingTitles: [] };
  }

  const countries = guide.catalogFilter.countries ?? [];
  const familyMinAges = guide.catalogFilter.familyMinAges ?? [];
  const useFamilyAges = buildCatalogFamilyMinAgesFilter(familyMinAges).length > 0;
  const quickFilters = buildCatalogQuickFiltersFilter(
    guide.catalogFilter.quickFilters
  );
  const techniques = buildCatalogTechniquesFilter(guide.catalogFilter.techniques);
  const awardWinners = guide.catalogFilter.awardWinners === true;
  const catalogYears = guide.catalogFilter.years;
  const includeWithoutWatch = guide.catalogFilter.includeWithoutWatch === true;

  const matched = sortCatalogFilterFilms(
    (films ?? []).filter((film) => {
      if (!includeWithoutWatch && !filmHasWhereToWatch(film)) {
        return false;
      }
      if (!filmMatchesCatalogFilterYears(film, catalogYears)) {
        return false;
      }
      if (awardWinners) {
        return true;
      }
      if (techniques.length > 0) {
        return filmMatchesCatalogFilterTechniques(film, techniques);
      }
      if (quickFilters.length > 0) {
        return filmMatchesCatalogFilterQuickFilters(film, quickFilters);
      }
      if (useFamilyAges) {
        return filmMatchesCatalogFilterFamilyMinAges(film, familyMinAges);
      }
      return filmMatchesCatalogFilterCountries(film, countries);
    }),
    guide.catalogFilter.sort
  );

  const heading = String(guide.catalogFilter.groupHeading ?? "").trim();
  return {
    // Always one group so the page stays available when the catalog is empty.
    groups: [
      {
        heading,
        items: matched.map((film) => ({
          kind: "catalog",
          film,
          note: null,
          awards: null,
        })),
      },
    ],
    missingTitles: [],
  };
}

/**
 * Apply a catalog quick filter to resolved catalog-filter guide groups.
 * Non-catalog items are dropped (these guides are cards-only).
 *
 * @param {Array<{ heading?: string, description?: string, items?: unknown[] }>} groups
 * @param {string | null | undefined} activeQuickFilter
 * @param {Set<string>} awardWinningFilmIdSet
 */
export function filterCatalogFilterGuideGroups(
  groups,
  activeQuickFilter,
  awardWinningFilmIdSet
) {
  if (!activeQuickFilter) {
    return groups ?? [];
  }

  return (groups ?? []).map((group) => {
    const catalogFilms = (group.items ?? [])
      .filter(
        (item) =>
          item &&
          typeof item === "object" &&
          (!("kind" in item) || item.kind === "catalog") &&
          "film" in item &&
          item.film
      )
      .map((item) => /** @type {{ film: object }} */ (item).film);

    const matchedIds = new Set(
      filterFilmsByQuickFilter(
        catalogFilms,
        activeQuickFilter,
        awardWinningFilmIdSet
      ).map((film) => film.id)
    );

    return {
      ...group,
      items: (group.items ?? []).filter((item) => {
        if (
          !item ||
          typeof item !== "object" ||
          (("kind" in item) && item.kind && item.kind !== "catalog") ||
          !("film" in item) ||
          !item.film
        ) {
          return false;
        }
        return matchedIds.has(/** @type {{ film: { id?: string } }} */ (item).film.id);
      }),
    };
  });
}
