import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CATALOG_FILTER_GUIDE_QUICK_FILTERS,
  buildCatalogCountryOrFilter,
  buildCatalogFamilyMinAgesFilter,
  buildCatalogProductionCountriesFilter,
  buildCatalogTechniquesFilter,
  buildCatalogYearsFilter,
  filterCatalogFilterGuideGroups,
  filmHasWhereToWatch,
  filmMatchesCatalogFilterCountries,
  filmMatchesCatalogFilterFamilyMinAges,
  filmMatchesCatalogFilterYears,
  isCatalogFilterGuide,
  listAvailableCatalogFilterGuideQuickFilters,
  listCatalogFilterGuideCandidateQuickFilters,
  resolveCatalogFilterGuide,
  shouldShowCatalogFilterGuideQuickFilters,
  sortCatalogFilterFilms,
} from "./catalog-filter-guide.mjs";

const WATCH = {
  source: "tmdb",
  checked_at: "2026-01-01T00:00:00.000Z",
  offers: [{ provider: "MUBI", type: "flatrate", regions: ["US"] }],
};
import { ADULT_ANIMATED_MOVIES_GUIDE } from "./adult-animated-movies.mjs";
import { BEST_ANIMATED_MOVIES_2025_GUIDE } from "./best-animated-movies-2025.mjs";
import { BEST_ANIMATED_MOVIES_2026_GUIDE } from "./best-animated-movies-2026.mjs";
import { ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE } from "./animated-movies-for-ages-3-6.mjs";
import { ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE } from "./animated-movies-for-ages-7-8.mjs";
import { ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE } from "./animated-movies-for-ages-9-11.mjs";
import { FRENCH_ANIMATED_FILMS_GUIDE } from "./french-animated-films.mjs";
import { HAND_DRAWN_ANIMATED_FILMS_GUIDE } from "./hand-drawn-animated-films.mjs";
import { BEST_ANIMATED_FEATURE_WINNERS_GUIDE } from "./best-animated-feature-winners.mjs";
import { KOREAN_ANIMATED_MOVIES_GUIDE } from "./korean-animated-movies.mjs";
import { listGuideFilmTitles } from "./resolve-guide-films.mjs";
import { ROTOSCOPE_ANIMATION_MOVIES_GUIDE } from "./rotoscope-animation-movies.mjs";
import { SPANISH_ANIMATED_MOVIES_GUIDE } from "./spanish-animated-movies.mjs";
import { STOP_MOTION_ANIMATED_MOVIES_GUIDE } from "./stop-motion-animated-movies.mjs";

describe("catalog-filter-guide helpers", () => {
  it("detects catalogFilter guides", () => {
    assert.equal(isCatalogFilterGuide(FRENCH_ANIMATED_FILMS_GUIDE), true);
    assert.equal(
      isCatalogFilterGuide(BEST_ANIMATED_FEATURE_WINNERS_GUIDE),
      true
    );
    assert.equal(isCatalogFilterGuide(SPANISH_ANIMATED_MOVIES_GUIDE), true);
    assert.equal(isCatalogFilterGuide(ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE), true);
    assert.equal(isCatalogFilterGuide({ groups: [] }), false);
    assert.equal(isCatalogFilterGuide({ catalogFilter: { countries: [] } }), false);
    assert.equal(
      isCatalogFilterGuide({ catalogFilter: { familyMinAges: [] } }),
      false
    );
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

  it("matches family age guides by family_min_age", () => {
    assert.deepEqual(buildCatalogFamilyMinAgesFilter([3, 5, 5, 99, "7"]), [
      3,
      5,
      7,
    ]);
    assert.equal(
      filmMatchesCatalogFilterFamilyMinAges({ family_min_age: 5 }, [3, 5]),
      true
    );
    assert.equal(
      filmMatchesCatalogFilterFamilyMinAges({ family_min_age: 7 }, [3, 5]),
      false
    );
    assert.equal(
      filmMatchesCatalogFilterFamilyMinAges({ family_min_age: null }, [7]),
      false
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

  it("sorts titles without Where to watch after streamable ones", () => {
    const sorted = sortCatalogFilterFilms(
      [
        { title: "No Watch New", year: 2026, watch_availability: { offers: [] } },
        {
          title: "Has Watch Old",
          year: 2020,
          watch_availability: WATCH,
        },
        { title: "No Watch Old", year: 2018, watch_availability: null },
        {
          title: "Has Watch New",
          year: 2024,
          watch_availability: WATCH,
        },
      ],
      "year-desc"
    );
    assert.deepEqual(
      sorted.map((film) => film.title),
      ["Has Watch New", "Has Watch Old", "No Watch New", "No Watch Old"]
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
      ["Seoul Station", "The Square"]
    );
  });
});

describe("family age catalog-filter editorial config", () => {
  it("ships intro-only age guides with familyMinAges filters", () => {
    const ageGuides = [
      ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE,
      ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE,
      ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE,
    ];
    for (const guide of ageGuides) {
      assert.equal(isCatalogFilterGuide(guide), true);
      assert.equal(listGuideFilmTitles(guide).length, 0);
      assert.equal(guide.groups.length, 0);
      assert.ok(guide.intro.length >= 1);
      assert.ok(guide.metaDescription);
      assert.equal(guide.catalogFilter.sort, "year-desc");
      assert.ok(
        Array.isArray(guide.catalogFilter.familyMinAges) &&
          guide.catalogFilter.familyMinAges.length > 0
      );
    }

    assert.deepEqual(
      ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE.catalogFilter.familyMinAges,
      [3, 5]
    );
    assert.deepEqual(
      ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE.catalogFilter.familyMinAges,
      [7]
    );
    assert.deepEqual(
      ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE.catalogFilter.familyMinAges,
      [9]
    );

    const resolved = resolveCatalogFilterGuide(
      ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE,
      [
        {
          id: "1",
          title: "Ernest & Celestine",
          year: 2012,
          family_min_age: 5,
          watch_availability: WATCH,
        },
        {
          id: "2",
          title: "Song of the Sea",
          year: 2014,
          family_min_age: 7,
          watch_availability: WATCH,
        },
        {
          id: "3",
          title: "No Watch Preschool",
          year: 2020,
          family_min_age: 5,
          watch_availability: null,
        },
      ]
    );
    assert.deepEqual(
      resolved.groups[0].items.map((item) => item.film.title),
      ["Ernest & Celestine"]
    );
  });
});

describe("best animated movies 2025 catalog-filter config", () => {
  it("restricts award-winner guides to configured release years", () => {
    assert.deepEqual(buildCatalogYearsFilter([2025, 2025, "2024"]), [2025, 2024]);
    assert.equal(filmMatchesCatalogFilterYears({ year: 2025 }, [2025]), true);
    assert.equal(filmMatchesCatalogFilterYears({ year: 2024 }, [2025]), false);
    assert.equal(filmMatchesCatalogFilterYears({ year: 2025 }, []), true);

    const guide = BEST_ANIMATED_MOVIES_2025_GUIDE;
    assert.equal(isCatalogFilterGuide(guide), true);
    assert.equal(guide.catalogFilter.awardWinners, true);
    assert.deepEqual(guide.catalogFilter.years, [2025]);
    assert.equal(
      listCatalogFilterGuideCandidateQuickFilters(guide).includes("award-winners"),
      false
    );

    const resolved = resolveCatalogFilterGuide(guide, [
      { id: "a", title: "Arco", year: 2025, watch_availability: WATCH },
      { id: "b", title: "Old Winner", year: 2024, watch_availability: WATCH },
      {
        id: "c",
        title: "Little Amélie or the Character of Rain",
        year: 2025,
        watch_availability: null,
      },
    ]);
    assert.deepEqual(
      resolved.groups[0].items.map((item) => item.film.title),
      ["Arco", "Little Amélie or the Character of Rain"]
    );
  });
});

describe("best animated movies 2026 catalog-filter config", () => {
  it("restricts award-winner guides to configured release years", () => {
    const guide = BEST_ANIMATED_MOVIES_2026_GUIDE;
    assert.equal(isCatalogFilterGuide(guide), true);
    assert.equal(guide.catalogFilter.awardWinners, true);
    assert.deepEqual(guide.catalogFilter.years, [2026]);
    assert.equal(
      listCatalogFilterGuideCandidateQuickFilters(guide).includes("award-winners"),
      false
    );

    const resolved = resolveCatalogFilterGuide(guide, [
      {
        id: "a",
        title: "The Violinist",
        year: 2026,
        watch_availability: WATCH,
      },
      { id: "b", title: "Old Winner", year: 2025, watch_availability: WATCH },
      {
        id: "c",
        title: "We Are Aliens",
        year: 2026,
        watch_availability: null,
      },
    ]);
    assert.deepEqual(
      resolved.groups[0].items.map((item) => item.film.title),
      ["The Violinist", "We Are Aliens"]
    );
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
      ["Mars Express", "Tangles"]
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

describe("technique catalog-filter editorial config", () => {
  const films = [
    { id: "1", title: "Savages", year: 2024, technique: "Stop-motion animation, Puppet animation", watch_availability: WATCH },
    { id: "2", title: "Mary and Max", year: 2009, technique: "claymation, stop motion", watch_availability: WATCH },
    { id: "3", title: "Jasmine", year: 2013, technique: "stop-motion animation", watch_availability: null },
    { id: "4", title: "Quantum Cowboys", year: 2023, technique: "rotoscope, stop-motion animation", watch_availability: WATCH },
    { id: "5", title: "58th", year: 2026, technique: "Rotoscope", watch_availability: null },
    { id: "6", title: "Flow", year: 2024, technique: "3D animation", watch_availability: WATCH },
    { id: "7", title: "No technique", year: 2025, technique: null, watch_availability: WATCH },
    {
      id: "8",
      title: "Song of the Sea",
      year: 2014,
      technique: "hand-drawn animation",
      watch_availability: WATCH,
    },
    {
      id: "9",
      title: "Josep",
      year: 2020,
      technique: "2D animation, mixed techniques",
      watch_availability: null,
    },
  ];
  const titlesFor = (guide) =>
    resolveCatalogFilterGuide(guide, films).groups[0].items.map(
      (item) => item.film.title
    );

  it("lists every film made with the technique, with or without Where to watch", () => {
    for (const guide of [
      STOP_MOTION_ANIMATED_MOVIES_GUIDE,
      ROTOSCOPE_ANIMATION_MOVIES_GUIDE,
      HAND_DRAWN_ANIMATED_FILMS_GUIDE,
    ]) {
      assert.equal(isCatalogFilterGuide(guide), true);
      assert.equal(listGuideFilmTitles(guide).length, 0);
    }
    assert.deepEqual(titlesFor(STOP_MOTION_ANIMATED_MOVIES_GUIDE), [
      "Savages",
      "Quantum Cowboys",
      "Mary and Max",
      "Jasmine",
    ]);
    assert.deepEqual(titlesFor(ROTOSCOPE_ANIMATION_MOVIES_GUIDE), [
      "Quantum Cowboys",
      "58th",
    ]);
    assert.deepEqual(titlesFor(HAND_DRAWN_ANIMATED_FILMS_GUIDE), [
      "Song of the Sea",
    ]);
  });

  it("ignores unknown techniques", () => {
    assert.deepEqual(
      buildCatalogTechniquesFilter(["rotoscope", "rotoscope", "nope", null]),
      ["rotoscope"]
    );
    assert.equal(
      isCatalogFilterGuide({ catalogFilter: { techniques: ["nope"] } }),
      false
    );
  });

  it("drops the technique picker only on technique guides", () => {
    assert.equal(
      listCatalogFilterGuideCandidateQuickFilters(
        STOP_MOTION_ANIMATED_MOVIES_GUIDE
      ).includes("stop-motion"),
      false
    );
    assert.deepEqual(
      listCatalogFilterGuideCandidateQuickFilters(FRENCH_ANIMATED_FILMS_GUIDE),
      CATALOG_FILTER_GUIDE_QUICK_FILTERS
    );
    assert.equal(
      listCatalogFilterGuideCandidateQuickFilters(
        BEST_ANIMATED_FEATURE_WINNERS_GUIDE
      ).includes("award-winners"),
      false
    );
  });

  it("resolves award-winner guides from the loaded catalog set", () => {
    const films = [
      { id: "a", title: "Winner", year: 2024 },
      { id: "b", title: "Other", year: 2020 },
    ];
    const { groups, missingTitles } = resolveCatalogFilterGuide(
      BEST_ANIMATED_FEATURE_WINNERS_GUIDE,
      films
    );
    assert.deepEqual(missingTitles, []);
    assert.equal(groups.length, 1);
    assert.deepEqual(
      groups[0].items.map((item) => item.film.title),
      ["Winner", "Other"]
    );
  });

  it("never surfaces the technique chip on technique guides", () => {
    const currentYear = new Date().getFullYear();
    const films = [
      {
        id: "sm",
        title: "Sm",
        year: currentYear,
        technique: "stop motion, rotoscope",
        quick_filters: ["sci-fi"],
        festival_badges: [],
      },
    ];

    for (const guide of [
      STOP_MOTION_ANIMATED_MOVIES_GUIDE,
      ROTOSCOPE_ANIMATION_MOVIES_GUIDE,
      HAND_DRAWN_ANIMATED_FILMS_GUIDE,
    ]) {
      const chips = listAvailableCatalogFilterGuideQuickFilters(
        films,
        new Set(),
        listCatalogFilterGuideCandidateQuickFilters(guide)
      );
      assert.equal(chips.includes("stop-motion"), false);
    }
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
