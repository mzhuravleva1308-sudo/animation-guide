import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ADULT_ANIMATED_MOVIES_GUIDE } from "./adult-animated-movies.mjs";
import { ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE } from "./animated-movies-for-ages-3-6.mjs";
import { ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE } from "./animated-movies-for-ages-7-8.mjs";
import { ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE } from "./animated-movies-for-ages-9-11.mjs";
import {
  CATALOG_FILTER_GUIDE_QUICK_FILTERS,
  buildCatalogCountryOrFilter,
  buildCatalogProductionCountriesFilter,
  filterCatalogFilterGuideGroups,
  filmHasWhereToWatch,
  filmMatchesCatalogFilterCountries,
  isCatalogFilterGuide,
  listAvailableCatalogFilterGuideQuickFilters,
  resolveCatalogFilterGuide,
  shouldShowCatalogFilterGuideQuickFilters,
  sortCatalogFilterFilms,
} from "./catalog-filter-guide.mjs";

const WATCH = {
  source: "tmdb",
  checked_at: "2026-01-01T00:00:00.000Z",
  offers: [{ provider: "MUBI", type: "flatrate", regions: ["US"] }],
};
import { FRENCH_ANIMATED_FILMS_GUIDE } from "./french-animated-films.mjs";
import { KOREAN_ANIMATED_MOVIES_GUIDE } from "./korean-animated-movies.mjs";
import { listGuideFilmTitles } from "./resolve-guide-films.mjs";
import { SPANISH_ANIMATED_MOVIES_GUIDE } from "./spanish-animated-movies.mjs";

describe("catalog-filter-guide helpers", () => {
  it("detects catalogFilter guides", () => {
    assert.equal(isCatalogFilterGuide(FRENCH_ANIMATED_FILMS_GUIDE), true);
    assert.equal(isCatalogFilterGuide(SPANISH_ANIMATED_MOVIES_GUIDE), true);
    assert.equal(isCatalogFilterGuide({ groups: [] }), false);
    assert.equal(isCatalogFilterGuide({ catalogFilter: { countries: [] } }), false);
  });

  it("only shows quick filters for catalog-filter guides with more than ten films", () => {
    const guide = ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE;
    for (const filmCount of [0, 8, 10]) {
      assert.equal(shouldShowCatalogFilterGuideQuickFilters(guide, filmCount), false);
    }
    assert.equal(shouldShowCatalogFilterGuideQuickFilters(guide, 11), true);
    assert.equal(
      shouldShowCatalogFilterGuideQuickFilters(FRENCH_ANIMATED_FILMS_GUIDE, 11),
      true
    );
    assert.equal(shouldShowCatalogFilterGuideQuickFilters({ groups: [] }, 11), false);
  });

  it("selects only the 3+ and 5+ films with watch options for the ages 3–6 guide", () => {
    const guide = ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE;
    const { groups, missingTitles } = resolveCatalogFilterGuide(guide, [
      { id: "1", title: "Five", year: 2020, family_min_age: 5, watch_availability: WATCH },
      { id: "2", title: "Three", year: 2022, family_min_age: 3, watch_availability: WATCH },
      { id: "3", title: "Seven", year: 2024, family_min_age: 7, watch_availability: WATCH },
      { id: "4", title: "No watch option", year: 2024, family_min_age: 3 },
    ]);

    assert.deepEqual(listGuideFilmTitles(guide), []);
    assert.deepEqual(missingTitles, []);
    assert.deepEqual(groups.flatMap(({ items }) => items.map(({ film }) => film.title)), [
      "Three",
      "Five",
    ]);
  });

  it("selects only the 7+ films with watch options for the ages 7–8 guide", () => {
    const guide = ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE;
    const { groups, missingTitles } = resolveCatalogFilterGuide(guide, [
      { id: "1", title: "Five", year: 2020, family_min_age: 5, watch_availability: WATCH },
      { id: "2", title: "Seven", year: 2022, family_min_age: 7, watch_availability: WATCH },
      { id: "3", title: "Nine", year: 2024, family_min_age: 9, watch_availability: WATCH },
      { id: "4", title: "No watch option", year: 2024, family_min_age: 7 },
    ]);

    assert.deepEqual(listGuideFilmTitles(guide), []);
    assert.deepEqual(missingTitles, []);
    assert.deepEqual(
      groups.flatMap(({ items }) => items.map(({ film }) => film.title)),
      ["Seven"]
    );
  });

  it("selects only the 9+ films with watch options for the ages 9–11 guide, newest first", () => {
    const guide = ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE;
    const { groups, missingTitles } = resolveCatalogFilterGuide(guide, [
      { id: "1", title: "Seven", year: 2020, family_min_age: 7, watch_availability: WATCH },
      { id: "2", title: "Nine (older)", year: 2018, family_min_age: 9, watch_availability: WATCH },
      { id: "3", title: "Twelve", year: 2024, family_min_age: 12, watch_availability: WATCH },
      { id: "4", title: "No watch option", year: 2024, family_min_age: 9 },
      { id: "5", title: "Nine (newer)", year: 2023, family_min_age: 9, watch_availability: WATCH },
    ]);

    assert.deepEqual(listGuideFilmTitles(guide), []);
    assert.deepEqual(missingTitles, []);
    assert.deepEqual(
      groups.flatMap(({ items }) => items.map(({ film }) => film.title)),
      ["Nine (newer)", "Nine (older)"]
    );
  });

  it("matches country guides by primary_country only", () => {
    assert.equal(
      filmMatchesCatalogFilterCountries(
        {
          production_countries: ["Latvia", "France", "Belgium"],
          primary_country: null,
        },
        ["France"]
      ),
      false
    );
    assert.equal(
      filmMatchesCatalogFilterCountries(
        {
          production_countries: ["Latvia", "France", "Belgium"],
          primary_country: "France",
        },
        ["France"]
      ),
      true
    );
    assert.equal(
      filmMatchesCatalogFilterCountries(
        {
          production_countries: ["Spain", "France"],
          primary_country: "Spain",
        },
        ["France"]
      ),
      false
    );
    assert.equal(
      filmMatchesCatalogFilterCountries(
        { country: "France", production_countries: ["France"] },
        ["France"]
      ),
      true
    );
    assert.equal(
      filmMatchesCatalogFilterCountries({ country: "Japan" }, ["France"]),
      false
    );
    assert.deepEqual(buildCatalogProductionCountriesFilter(["France", "Spain"]), [
      "France",
      "Spain",
    ]);
  });

  it("sorts year-desc with title tie-break", () => {
    const sorted = sortCatalogFilterFilms(
      [
        { title: "Beta", year: 2020 },
        { title: "Alpha", year: 2024 },
        { title: "Gamma", year: 2024 },
        { title: "Delta", year: null },
      ],
      "year-desc"
    );
    assert.deepEqual(
      sorted.map((film) => film.title),
      ["Alpha", "Gamma", "Beta", "Delta"]
    );
  });

  it("builds an or-filter for country ilike prefilter", () => {
    assert.equal(
      buildCatalogCountryOrFilter(["France", "Spain"]),
      "country.ilike.%France%,country.ilike.%Spain%"
    );
    assert.equal(buildCatalogCountryOrFilter([]), null);
  });

  it("resolves filter guides to card-only catalog items with Where to watch", () => {
    assert.equal(filmHasWhereToWatch({ watch_availability: WATCH }), true);
    assert.equal(filmHasWhereToWatch({ watch_availability: null }), false);

    const resolved = resolveCatalogFilterGuide(FRENCH_ANIMATED_FILMS_GUIDE, [
      {
        id: "1",
        title: "Flow",
        year: 2024,
        country: "Latvia, France, Belgium",
        production_countries: ["Latvia", "France", "Belgium"],
        primary_country: null,
        watch_availability: WATCH,
      },
      {
        id: "2",
        title: "Arco",
        year: 2025,
        country: "France",
        production_countries: ["France"],
        primary_country: "France",
        watch_availability: WATCH,
      },
      {
        id: "2b",
        title: "No Watch France",
        year: 2026,
        country: "France",
        production_countries: ["France"],
        primary_country: "France",
        watch_availability: null,
      },
      {
        id: "3",
        title: "Olivia and the Invisible Earthquake",
        year: 2025,
        country: "Spain, France, Belgium, Chile, Switzerland",
        production_countries: [
          "Spain",
          "France",
          "Belgium",
          "Chile",
          "Switzerland",
        ],
        primary_country: "Spain",
        watch_availability: WATCH,
      },
    ]);

    assert.deepEqual(resolved.missingTitles, []);
    assert.equal(resolved.groups.length, 1);
    assert.equal(resolved.groups[0].heading, "");
    assert.deepEqual(
      resolved.groups[0].items.map((item) => item.film.title),
      ["Arco"]
    );
    assert.equal(
      resolved.groups[0].items.every(
        (item) => item.kind === "catalog" && item.note === null
      ),
      true
    );
  });
});

describe("french / spanish catalog-filter editorial config", () => {
  it("ships intro-only filter guides with no fixed catalog titles", () => {
    for (const guide of [
      FRENCH_ANIMATED_FILMS_GUIDE,
      SPANISH_ANIMATED_MOVIES_GUIDE,
    ]) {
      assert.equal(isCatalogFilterGuide(guide), true);
      assert.equal(listGuideFilmTitles(guide).length, 0);
      assert.equal(guide.groups.length, 0);
      assert.ok(guide.intro.length >= 1);
      assert.ok(guide.metaDescription);
      assert.equal(guide.catalogFilter.sort, "year-desc");
    }

    assert.deepEqual(FRENCH_ANIMATED_FILMS_GUIDE.catalogFilter.countries, [
      "France",
    ]);
    assert.deepEqual(SPANISH_ANIMATED_MOVIES_GUIDE.catalogFilter.countries, [
      "Spain",
    ]);
    assert.deepEqual([...CATALOG_FILTER_GUIDE_QUICK_FILTERS], [
      "recent",
      "award-winners",
      "stop-motion",
      "sci-fi",
      "connection",
    ]);
  });
});

describe("adult animated movies catalog-filter config", () => {
  it("lists every film tagged for-adults, with or without Where to watch", () => {
    const guide = ADULT_ANIMATED_MOVIES_GUIDE;
    assert.equal(isCatalogFilterGuide(guide), true);
    assert.equal(listGuideFilmTitles(guide).length, 0);
    assert.deepEqual(guide.catalogFilter.quickFilters, ["for-adults"]);

    const resolved = resolveCatalogFilterGuide(guide, [
      {
        id: "1",
        title: "Mars Express",
        year: 2023,
        quick_filters: ["sci-fi", "for-adults"],
        watch_availability: WATCH,
      },
      {
        id: "2",
        title: "Tangles",
        year: 2026,
        quick_filters: ["for-adults"],
        watch_availability: null,
      },
      {
        id: "3",
        title: "Untagged",
        year: 2025,
        quick_filters: ["distance"],
        watch_availability: WATCH,
      },
      { id: "4", title: "No tags", year: 2024, quick_filters: null },
    ]);
    assert.deepEqual(
      resolved.groups[0].items.map((item) => item.film.title),
      ["Tangles", "Mars Express"]
    );
  });

  it("ignores empty tag lists", () => {
    assert.equal(
      isCatalogFilterGuide({ catalogFilter: { quickFilters: [] } }),
      false
    );
    assert.equal(
      isCatalogFilterGuide({ catalogFilter: { quickFilters: [" "] } }),
      false
    );
  });
});

describe("korean catalog-filter editorial config", () => {
  it("lists films led by South Korea, with or without Where to watch", () => {
    const guide = KOREAN_ANIMATED_MOVIES_GUIDE;
    assert.equal(isCatalogFilterGuide(guide), true);
    assert.equal(listGuideFilmTitles(guide).length, 0);
    assert.deepEqual(guide.catalogFilter.countries, ["South Korea"]);

    const resolved = resolveCatalogFilterGuide(guide, [
      {
        id: "1",
        title: "Seoul Station",
        year: 2016,
        primary_country: "South Korea",
        production_countries: ["South Korea"],
        watch_availability: WATCH,
      },
      {
        id: "2",
        title: "The Square",
        year: 2024,
        primary_country: "South Korea",
        production_countries: ["South Korea"],
        watch_availability: null,
      },
      {
        id: "3",
        title: "Big Fish & Begonia",
        year: 2016,
        primary_country: "China",
        production_countries: ["China", "South Korea"],
        watch_availability: WATCH,
      },
    ]);
    assert.deepEqual(
      resolved.groups[0].items.map((item) => item.film.title),
      ["The Square", "Seoul Station"]
    );
  });
});

describe("filterCatalogFilterGuideGroups", () => {
  it("applies standard quick filters to catalog cards", () => {
    const currentYear = new Date().getFullYear();
    const groups = [
      {
        heading: "",
        items: [
          {
            kind: "catalog",
            film: {
              id: "new",
              title: "New",
              year: currentYear,
              quick_filters: ["sci-fi"],
            },
            note: null,
            awards: null,
          },
          {
            kind: "catalog",
            film: {
              id: "old",
              title: "Old",
              year: currentYear - 10,
              quick_filters: [],
            },
            note: null,
            awards: null,
          },
          {
            kind: "catalog",
            film: {
              id: "award",
              title: "Award",
              year: currentYear - 10,
              quick_filters: ["connection"],
            },
            note: null,
            awards: null,
          },
        ],
      },
    ];

    const recent = filterCatalogFilterGuideGroups(groups, "recent", new Set());
    assert.deepEqual(
      recent[0].items.map((item) => item.film.id),
      ["new"]
    );

    const awards = filterCatalogFilterGuideGroups(
      groups,
      "award-winners",
      new Set(["award"])
    );
    assert.deepEqual(
      awards[0].items.map((item) => item.film.id),
      ["award"]
    );

    const sciFi = filterCatalogFilterGuideGroups(groups, "sci-fi", new Set());
    assert.deepEqual(
      sciFi[0].items.map((item) => item.film.id),
      ["new"]
    );

    const light = filterCatalogFilterGuideGroups(
      groups,
      "connection",
      new Set()
    );
    assert.deepEqual(
      light[0].items.map((item) => item.film.id),
      ["award"]
    );
  });

  it("only offers chips that match films on the guide", () => {
    const currentYear = new Date().getFullYear();
    const films = [
      {
        id: "new",
        title: "New",
        year: currentYear,
        technique: "stop motion",
        quick_filters: ["sci-fi"],
        festival_badges: [],
      },
      {
        id: "old",
        title: "Old",
        year: currentYear - 10,
        technique: "2d",
        quick_filters: [],
        festival_badges: [],
      },
    ];

    assert.deepEqual(
      listAvailableCatalogFilterGuideQuickFilters(films, new Set()),
      ["recent", "stop-motion", "sci-fi"]
    );
  });
});
