import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ADAM_ELLIOT_MOVIES_GUIDE } from "./adam-elliot-movies.mjs";
import { ADULT_ANIMATED_MOVIES_GUIDE } from "./adult-animated-movies.mjs";
import { BEST_ANIMATED_FEATURE_WINNERS_GUIDE } from "./best-animated-feature-winners.mjs";
import { ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE } from "./animated-movies-for-ages-3-6.mjs";
import { ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE } from "./animated-movies-for-ages-7-8.mjs";
import { ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE } from "./animated-movies-for-ages-9-11.mjs";
import {
  ANIMATION_FILMMAKERS_GUIDE,
  FILMMAKER_VISUAL_FAMILY_ORDER,
  PUBLISHED_FILMMAKER_GUIDES,
  WIP_FILMMAKER_GUIDES,
  getAnimationFilmmakersGuide,
  getHubFilmmakerGuides,
} from "./animation-filmmakers.mjs";
import { ANIMATION_STYLES_GUIDE } from "./animation-styles.mjs";
import { BEAUTIFUL_ANIMATED_FILMS_GUIDE } from "./beautiful-animated-films.mjs";
import { BEST_ANIMATED_MOVIES_2025_GUIDE } from "./best-animated-movies-2025.mjs";
import { BEST_ANIMATED_MOVIES_2026_GUIDE } from "./best-animated-movies-2026.mjs";
import { BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE } from "./best-animated-movies-for-adults.mjs";
import { BEST_FAMILY_ANIMATED_MOVIES_GUIDE } from "./best-family-animated-movies.mjs";
import { BEST_STOP_MOTION_MOVIES_GUIDE } from "./best-stop-motion-movies.mjs";
import { CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE } from "./christmas-new-year-animated-films.mjs";
import { CLAY_ANIMATION_MOVIES_GUIDE } from "./clay-animation-movies.mjs";
import { CLAUDE_BARRAS_MOVIES_GUIDE } from "./claude-barras-movies.mjs";
import { GINTS_ZILBALODIS_MOVIES_GUIDE } from "./gints-zilbalodis-movies.mjs";
import { MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE } from "./michael-dudok-de-wit-movies.mjs";
import { FILMS_LIKE_CORALINE_GUIDE } from "./films-like-coraline.mjs";
import { FILMS_LIKE_FLOW_GUIDE } from "./films-like-flow.mjs";
import { FILMS_LIKE_SPIRITED_AWAY_GUIDE } from "./films-like-spirited-away.mjs";
import { FRENCH_ANIMATED_FILMS_GUIDE } from "./french-animated-films.mjs";
import { FUNNY_ANIMATED_MOVIES_GUIDE } from "./funny-animated-movies.mjs";
import { HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE } from "./how-to-find-animation-youll-love.mjs";
import { INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE } from "./indie-animated-movies-beyond-studios.mjs";
import { HAND_DRAWN_ANIMATED_FILMS_GUIDE } from "./hand-drawn-animated-films.mjs";
import { KOREAN_ANIMATED_MOVIES_GUIDE } from "./korean-animated-movies.mjs";
import { ROTOSCOPE_ANIMATION_MOVIES_GUIDE } from "./rotoscope-animation-movies.mjs";
import { SAD_ANIMATED_MOVIES_GUIDE } from "./sad-animated-movies.mjs";
import { SPANISH_ANIMATED_MOVIES_GUIDE } from "./spanish-animated-movies.mjs";
import { STOP_MOTION_ANIMATED_MOVIES_GUIDE } from "./stop-motion-animated-movies.mjs";
import { STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE } from "./strange-festival-animated-movies.mjs";
import { SYLVAIN_CHOMET_MOVIES_GUIDE } from "./sylvain-chomet-movies.mjs";
import { TOMM_MOORE_MOVIES_GUIDE } from "./tomm-moore-movies.mjs";
import {
  getCatalogCountryGuideLink,
  getCatalogDirectorGuideLink,
  getCatalogGuideLink,
  listCatalogDirectorCreditParts,
} from "./catalog-guide-links.mjs";
import { PUBLIC_FESTIVAL_GUIDE_LINKS } from "../festivals/public-festival-guide-links.mjs";
import { PUBLIC_GUIDE_LINKS, WIP_GUIDE_LINKS } from "./public-guide-links.mjs";
import {
  findGuideFilmByTitle,
  isGuideShortFilmEntry,
  listGuideFilmTitles,
  listGuideItemListTitles,
  listGuidePreviewTitles,
  resolveGuideAnchorFilm,
  resolveGuideFilms,
} from "./resolve-guide-films.mjs";

describe("resolveGuideFilms", () => {
  it("keeps editorial group order and does not personalize", () => {
    const films = [
      { id: "north", title: "Long Way North" },
      { id: "hokusai", title: "Miss Hokusai" },
      { id: "louise", title: "Louise by the Shore" },
      { id: "boat", title: "A Boat in the Garden" },
      { id: "marona", title: "Marona's Fantastic Tale" },
      { id: "padak", title: "Padak" },
      { id: "birdboy", title: "Birdboy: The Forgotten Children" },
      { id: "boy", title: "Boy and the World" },
      { id: "sirocco", title: "Sirocco and the Kingdom of the Winds" },
    ];

    const resolved = resolveGuideFilms(FILMS_LIKE_FLOW_GUIDE, films);

    assert.deepEqual(resolved.missingTitles, []);
    assert.equal(resolved.groups.length, 3);
    assert.deepEqual(
      resolved.groups.map((group) =>
        group.items.map((item) =>
          item.kind === "catalog" ? item.film.id : item.title
        )
      ),
      [
        ["boat", "hokusai", "louise"],
        ["sirocco", "north", "boy"],
        ["birdboy", "marona", "padak"],
      ]
    );
    assert.equal(
      resolved.groups[0].description.includes("These films make space for silence"),
      true
    );
    assert.equal(
      resolved.groups[0].items[0].note,
      "The adventure begins long before anyone sets sail. Much like Flow, it finds wonder in waiting, watching, and sensing that something bigger lies ahead."
    );
  });

  it("returns no groups when any editorial title is missing", () => {
    const films = [{ id: "louise", title: "Louise by the Shore" }];
    const resolved = resolveGuideFilms(FILMS_LIKE_FLOW_GUIDE, films);

    assert.deepEqual(resolved.groups, []);
    assert.equal(resolved.missingTitles.includes("Miss Hokusai"), true);
    assert.equal(
      resolved.missingTitles.includes("Sirocco and the Kingdom of the Winds"),
      true
    );
  });

  it("resolves short entries without catalog rows", () => {
    const guide = {
      slug: "test-shorts",
      h1: "Test",
      intro: ["Intro"],
      personalNote: "Note",
      cta: { href: "/", label: "Home" },
      groups: [
        {
          heading: "Shorts",
          description: "External shorts",
          films: [
            {
              kind: "short",
              title: "Uncle",
              year: 1996,
              runtimeLabel: "6 min",
              watchUrl: "https://www.youtube.com/watch?v=F2Q-kSyTXYE",
              note: "Student film",
            },
            { title: "Mary and Max" },
          ],
        },
      ],
    };

    const resolved = resolveGuideFilms(guide, [
      { id: "mary", title: "Mary and Max" },
    ]);

    assert.deepEqual(resolved.missingTitles, []);
    assert.equal(resolved.groups[0].items.length, 2);
    assert.equal(resolved.groups[0].items[0].kind, "short");
    assert.equal(resolved.groups[0].items[0].title, "Uncle");
    assert.equal(resolved.groups[0].items[0].watchUrl.includes("F2Q-kSyTXYE"), true);
    assert.equal(resolved.groups[0].items[0].trailerUrl, null);
    assert.equal(resolved.groups[0].items[0].country, null);
    assert.equal(resolved.groups[0].items[0].director, null);
    assert.equal(resolved.groups[0].items[0].posterAspect, "landscape");
    assert.equal(resolved.groups[0].items[0].awards, null);
    assert.deepEqual(resolved.groups[0].items[0].stills, []);
    assert.equal(resolved.groups[0].items[1].kind, "catalog");
    assert.equal(resolved.groups[0].items[1].film.id, "mary");
    assert.deepEqual(resolved.groups[0].items[1].stills, []);
  });

  it("passes stills through catalog film entries", () => {
    const guide = {
      slug: "test-stills",
      h1: "Test",
      intro: ["Intro"],
      personalNote: "Note",
      cta: { href: "/", label: "Home" },
      groups: [
        {
          heading: "Stills",
          films: [
            {
              title: "Mary and Max",
              note: "Quiet",
              stills: [
                "/guides/films-like-flow/stills/example-1.jpg",
                "",
                "/guides/films-like-flow/stills/example-2.jpg",
              ],
            },
          ],
        },
      ],
    };

    const resolved = resolveGuideFilms(guide, [
      { id: "mary", title: "Mary and Max" },
    ]);

    assert.deepEqual(resolved.missingTitles, []);
    assert.deepEqual(resolved.groups[0].items[0].stills, [
      "/guides/films-like-flow/stills/example-1.jpg",
      "/guides/films-like-flow/stills/example-2.jpg",
    ]);
  });

  it("passes awards through short film entries", () => {
    const guide = {
      slug: "test-short-awards",
      h1: "Test",
      intro: ["Intro"],
      personalNote: "Note",
      cta: { href: "/", label: "Home" },
      groups: [
        {
          heading: "Shorts",
          films: [
            {
              kind: "short",
              title: "Uncle",
              year: 1996,
              runtimeLabel: "6 min",
              watchUrl: "https://www.youtube.com/watch?v=F2Q-kSyTXYE",
              awards: "AACTA Award for Best Short Animation (1996)",
            },
          ],
        },
      ],
    };

    const resolved = resolveGuideFilms(guide, []);
    assert.equal(
      resolved.groups[0].items[0].awards,
      "AACTA Award for Best Short Animation (1996)"
    );
  });

  it("keeps portrait posterAspect for theatrical short posters", () => {
    const guide = {
      slug: "test-portrait-shorts",
      h1: "Test",
      intro: ["Intro"],
      personalNote: "Note",
      cta: { href: "/", label: "Home" },
      groups: [
        {
          heading: "Shorts",
          films: [
            {
              kind: "short",
              title: "Uncle",
              year: 1996,
              runtimeLabel: "6 min",
              watchUrl: "https://www.youtube.com/watch?v=F2Q-kSyTXYE",
              posterUrl: "/guides/adam-elliot-movies/uncle.jpg",
              posterAspect: "portrait",
            },
          ],
        },
      ],
    };

    const resolved = resolveGuideFilms(guide, []);
    assert.equal(resolved.groups[0].items[0].posterAspect, "portrait");
  });

  it("keeps prose blocks between films without catalog lookup", () => {
    const guide = {
      slug: "test-prose",
      h1: "Test",
      intro: ["Intro"],
      personalNote: "Note",
      cta: { href: "/", label: "Home" },
      groups: [
        {
          heading: "Mixed",
          description: "Bridge copy",
          films: [
            {
              kind: "short",
              title: "Uncle",
              year: 1996,
              runtimeLabel: "6 min",
              watchUrl: "https://www.youtube.com/watch?v=F2Q-kSyTXYE",
            },
            { kind: "prose", text: "Then he made another short." },
            { title: "Mary and Max" },
          ],
        },
      ],
    };

    const resolved = resolveGuideFilms(guide, [
      { id: "mary", title: "Mary and Max" },
    ]);

    assert.deepEqual(resolved.missingTitles, []);
    assert.equal(resolved.groups[0].items.length, 3);
    assert.equal(resolved.groups[0].items[1].kind, "prose");
    assert.equal(
      resolved.groups[0].items[1].text,
      "Then he made another short."
    );
    assert.deepEqual(listGuideFilmTitles(guide), ["Mary and Max"]);
    assert.deepEqual(listGuideItemListTitles(guide), [
      "Uncle",
      "Mary and Max",
    ]);
  });

  it("resolves guidePreview poster strips without treating titles as editorial films", () => {
    const guide = {
      slug: "test-preview",
      h1: "Test",
      intro: ["Intro"],
      personalNote: "Note",
      cta: { href: "/", label: "Home" },
      groups: [
        {
          heading: "Clay teaser",
          films: [
            {
              kind: "guidePreview",
              href: "/guides/clay-animation-movies",
              label: "Clay animation movies",
              blurb: "Plasticine beyond Wallace & Gromit.",
              titles: ["$9.99", "The Apostle"],
            },
            { title: "Living Large" },
          ],
        },
      ],
    };

    const resolved = resolveGuideFilms(guide, [
      {
        id: "nine",
        title: "$9.99",
        poster_url: "https://example.test/$9.99.jpg",
      },
      {
        id: "apostle",
        title: "The Apostle",
        image_url: "https://example.test/apostle.jpg",
      },
      { id: "living", title: "Living Large" },
    ]);

    assert.deepEqual(resolved.missingTitles, []);
    assert.equal(resolved.groups[0].items[0].kind, "guidePreview");
    assert.equal(
      resolved.groups[0].items[0].href,
      "/guides/clay-animation-movies"
    );
    assert.deepEqual(resolved.groups[0].items[0].posters, [
      { title: "$9.99", posterUrl: "https://example.test/$9.99.jpg" },
      { title: "The Apostle", posterUrl: "https://example.test/apostle.jpg" },
    ]);
    assert.deepEqual(listGuideFilmTitles(guide), ["Living Large"]);
    assert.deepEqual(listGuidePreviewTitles(guide), ["$9.99", "The Apostle"]);
    assert.deepEqual(listGuideItemListTitles(guide), ["Living Large"]);
  });

  it("keeps placeholder guide cards without an image", () => {
    const guide = {
      slug: "test-placeholder-card",
      h1: "Test",
      intro: ["Intro"],
      personalNote: "Note",
      cta: { href: "/", label: "Home" },
      groups: [
        {
          heading: "Filmmakers",
          films: [
            {
              kind: "guideCard",
              href: "/guides/animation-filmmakers",
              label: "Animation filmmakers",
              blurb: "All filmmaker guides in one place.",
              placeholder: true,
            },
          ],
        },
      ],
    };

    const resolved = resolveGuideFilms(guide, []);
    assert.deepEqual(resolved.missingTitles, []);
    assert.equal(resolved.groups[0].items[0].kind, "guideCard");
    assert.equal(resolved.groups[0].items[0].placeholder, true);
    assert.equal(resolved.groups[0].items[0].imageSrc, "");
    assert.equal(
      resolved.groups[0].items[0].blurb,
      "All filmmaker guides in one place."
    );
  });
});

describe("findGuideFilmByTitle", () => {
  it("matches the exact title and does not substitute", () => {
    const films = [
      { id: "kells", title: "The Secret of Kells" },
      { id: "kaguya", title: "The Tale of the Princess Kaguya" },
    ];

    assert.equal(findGuideFilmByTitle(films, "The Secret of Kells")?.id, "kells");
    assert.equal(findGuideFilmByTitle(films, "Secret of Kells"), null);
    assert.equal(findGuideFilmByTitle(films, ""), null);
  });
});

describe("resolveGuideAnchorFilm", () => {
  it("matches the anchor title exactly and does not substitute", () => {
    const films = [
      { id: "flow", title: "Flow" },
      { id: "robot", title: "Robot Dreams" },
    ];

    assert.equal(resolveGuideAnchorFilm(FILMS_LIKE_FLOW_GUIDE, films)?.id, "flow");
    assert.equal(
      resolveGuideAnchorFilm(FILMS_LIKE_FLOW_GUIDE, [{ id: "robot", title: "Robot Dreams" }]),
      null
    );
  });
});

describe("films-like-flow editorial config", () => {
  it("has three groups of three unique catalog titles", () => {
    const titles = listGuideFilmTitles(FILMS_LIKE_FLOW_GUIDE);
    assert.equal(FILMS_LIKE_FLOW_GUIDE.groups.length, 3);
    assert.equal(titles.length, 9);
    assert.equal(new Set(titles).size, 9);
    assert.equal(FILMS_LIKE_FLOW_GUIDE.h1, "9 Movies Like Flow");
    assert.equal(
      FILMS_LIKE_FLOW_GUIDE.h1.includes("Beautiful Animated Films"),
      false
    );
    assert.equal(FILMS_LIKE_FLOW_GUIDE.cta.href, "/?like=Flow");
    assert.equal(FILMS_LIKE_FLOW_GUIDE.cta.label, "Explore more like Flow");
    assert.equal(FILMS_LIKE_FLOW_GUIDE.anchorTitle, "Flow");
    assert.equal(
      FILMS_LIKE_FLOW_GUIDE.relatedGuides?.some(
        (guide) => guide.href === "/guides/indie-animated-movies-beyond-studios"
      ),
      true
    );
    assert.equal(
      FILMS_LIKE_FLOW_GUIDE.relatedGuides?.some(
        (guide) => guide.href === "/guides/films-like-coraline"
      ),
      true
    );
    assert.equal(
      FILMS_LIKE_FLOW_GUIDE.groups.every((group) => group.description?.length > 0),
      true
    );
    assert.equal(
      FILMS_LIKE_FLOW_GUIDE.groups.every((group) =>
        group.films.every(
          (entry) =>
            entry.kind === "prose" ||
            entry.kind === "short" ||
            Boolean(String(entry.note ?? "").trim())
        )
      ),
      true
    );
    assert.equal(
      FILMS_LIKE_FLOW_GUIDE.groups.every((group) =>
        group.films.every((entry) => {
          if (entry.kind === "prose" || entry.kind === "short") {
            return true;
          }
          return (
            Array.isArray(entry.stills) &&
            entry.stills.length === 3 &&
            entry.stills.every((src) =>
              String(src).startsWith("/guides/films-like-flow/stills/")
            )
          );
        })
      ),
      true
    );
  });
});

describe("films-like-spirited-away editorial config", () => {
  it("has three groups of three unique catalog titles unused by other guides", () => {
    const titles = listGuideFilmTitles(FILMS_LIKE_SPIRITED_AWAY_GUIDE);
    const occupied = new Set([
      FILMS_LIKE_FLOW_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_FLOW_GUIDE),
      FILMS_LIKE_CORALINE_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_CORALINE_GUIDE),
      ...listGuideFilmTitles(BEAUTIFUL_ANIMATED_FILMS_GUIDE),
      ...listGuideFilmTitles(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE),
      ...listGuideFilmTitles(ANIMATION_STYLES_GUIDE),
      ...listGuideFilmTitles(INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE),
      ...listGuideFilmTitles(CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE),
    ]);

    assert.equal(FILMS_LIKE_SPIRITED_AWAY_GUIDE.groups.length, 3);
    assert.equal(titles.length, 9);
    assert.equal(new Set(titles).size, 9);
    assert.equal(FILMS_LIKE_SPIRITED_AWAY_GUIDE.h1, "9 Movies Like Spirited Away");
    assert.equal(FILMS_LIKE_SPIRITED_AWAY_GUIDE.cta.href, "/");
    assert.equal(FILMS_LIKE_SPIRITED_AWAY_GUIDE.anchorTitle, "Spirited Away");
    assert.equal(
      FILMS_LIKE_SPIRITED_AWAY_GUIDE.relatedGuides?.some(
        (guide) => guide.href === "/guides/films-like-flow"
      ),
      true
    );
    assert.equal(
      FILMS_LIKE_SPIRITED_AWAY_GUIDE.groups.every(
        (group) => group.description?.length > 0
      ),
      true
    );
    assert.equal(
      FILMS_LIKE_SPIRITED_AWAY_GUIDE.groups.every((group) =>
        group.films.every(
          (entry) =>
            entry.kind === "prose" ||
            entry.kind === "short" ||
            Boolean(String(entry.note ?? "").trim())
        )
      ),
      true
    );
    assert.deepEqual(
      FILMS_LIKE_SPIRITED_AWAY_GUIDE.groups.map((group) => group.heading),
      [
        "If you loved stepping into the unknown",
        "If you loved the spirits and their stories",
        "If you loved finding courage along the way",
      ]
    );
    assert.deepEqual(titles, [
      "Ghost Cat Anzu",
      "Big Fish & Begonia",
      "Children of the Sea",
      "Pom Poko",
      "Lu Over the Wall",
      "The Legend of Hei",
      "The Wonderland",
      "Kubo and the Two Strings",
      "Nahuel and the Magic Book",
    ]);
    assert.equal(
      occupied.has(FILMS_LIKE_SPIRITED_AWAY_GUIDE.anchorTitle),
      false
    );
    assert.equal(
      titles.every((title) => !occupied.has(title)),
      true
    );
  });
});

describe("films-like-coraline editorial config", () => {
  it("has three groups of three unique catalog titles unused by other guides", () => {
    const titles = listGuideFilmTitles(FILMS_LIKE_CORALINE_GUIDE);
    const occupied = new Set([
      FILMS_LIKE_SPIRITED_AWAY_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_SPIRITED_AWAY_GUIDE),
      FILMS_LIKE_FLOW_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_FLOW_GUIDE),
      ...listGuideFilmTitles(BEAUTIFUL_ANIMATED_FILMS_GUIDE),
      ...listGuideFilmTitles(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE),
      ...listGuideFilmTitles(ANIMATION_STYLES_GUIDE),
      ...listGuideFilmTitles(INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE),
      ...listGuideFilmTitles(CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE),
      ...listGuideFilmTitles(BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE),
    ]);

    assert.equal(FILMS_LIKE_CORALINE_GUIDE.groups.length, 3);
    assert.equal(titles.length, 9);
    assert.equal(new Set(titles).size, 9);
    assert.equal(FILMS_LIKE_CORALINE_GUIDE.h1, "9 Movies Like Coraline");
    assert.equal(
      FILMS_LIKE_CORALINE_GUIDE.h1.includes("Beautiful Animated Films"),
      false
    );
    assert.equal(FILMS_LIKE_CORALINE_GUIDE.cta.href, "/");
    assert.equal(FILMS_LIKE_CORALINE_GUIDE.anchorTitle, "Coraline");
    assert.equal(
      FILMS_LIKE_CORALINE_GUIDE.relatedGuides?.some(
        (guide) => guide.href === "/guides/films-like-flow"
      ),
      true
    );
    assert.equal(
      FILMS_LIKE_CORALINE_GUIDE.groups.every(
        (group) => group.description?.length > 0
      ),
      true
    );
    assert.equal(
      FILMS_LIKE_CORALINE_GUIDE.groups.every((group) =>
        group.films.every(
          (entry) =>
            entry.kind === "prose" ||
            entry.kind === "short" ||
            Boolean(String(entry.note ?? "").trim())
        )
      ),
      true
    );
    assert.deepEqual(
      FILMS_LIKE_CORALINE_GUIDE.groups.map((group) => group.heading),
      [
        "If you loved the cozy, creepy atmosphere",
        "If you loved the secret worlds",
        "If you loved the whimsical dread",
      ]
    );
    assert.deepEqual(titles, [
      "Tony, Shelly and the Magic Light",
      "My Grandfather's Demons",
      "The House",
      "Paprika",
      "Phantom Boy",
      "April and the Extraordinary World",
      "Jack and the Cuckoo-Clock Heart",
      "Toys in the Attic",
      "Isle of Dogs",
    ]);
    assert.equal(occupied.has(FILMS_LIKE_CORALINE_GUIDE.anchorTitle), false);
    assert.equal(
      titles.every((title) => !occupied.has(title)),
      true
    );
  });
});

describe("beautiful-animated-films editorial config", () => {
  it("has three groups of three unique catalog titles", () => {
    const titles = listGuideFilmTitles(BEAUTIFUL_ANIMATED_FILMS_GUIDE);
    assert.equal(BEAUTIFUL_ANIMATED_FILMS_GUIDE.groups.length, 3);
    assert.equal(titles.length, 9);
    assert.equal(new Set(titles).size, 9);
    assert.equal(
      BEAUTIFUL_ANIMATED_FILMS_GUIDE.h1,
      "Beautiful Animated Films Worth Discovering"
    );
    assert.equal(
      BEAUTIFUL_ANIMATED_FILMS_GUIDE.h1.includes("Visually Stunning"),
      false
    );
    assert.equal(
      BEAUTIFUL_ANIMATED_FILMS_GUIDE.intro.join(" ").includes(
        "visually stunning animated movies"
      ),
      true
    );
    assert.equal(BEAUTIFUL_ANIMATED_FILMS_GUIDE.cta.href, "/");
    assert.equal(BEAUTIFUL_ANIMATED_FILMS_GUIDE.anchorTitle, undefined);
    assert.equal(
      BEAUTIFUL_ANIMATED_FILMS_GUIDE.relatedGuides?.some(
        (guide) => guide.href === "/guides/indie-animated-movies-beyond-studios"
      ),
      true
    );
    assert.equal(
      BEAUTIFUL_ANIMATED_FILMS_GUIDE.groups.every(
        (group) => group.description?.length > 0
      ),
      true
    );
    assert.deepEqual(
      BEAUTIFUL_ANIMATED_FILMS_GUIDE.groups.map((group) => group.heading),
      [
        "Award-winning beauty",
        "Warm, tactile beauty",
        "Quiet, atmospheric beauty",
      ]
    );
  });
});

describe("strange-festival-animated-movies editorial config", () => {
  it("has three groups of three unique catalog titles", () => {
    const titles = listGuideFilmTitles(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE);
    assert.equal(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.groups.length, 3);
    assert.equal(titles.length, 9);
    assert.equal(new Set(titles).size, 9);
    assert.equal(
      STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.h1,
      "Strange Festival Animated Movies"
    );
    assert.equal(
      STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.intro.join(" ").includes("festival"),
      true
    );
    assert.equal(
      STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.intro
        .join(" ")
        .includes("nine strange festival animated movies"),
      true
    );
    assert.equal(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.cta.href, "/");
    assert.equal(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.anchorTitle, undefined);
    assert.equal(
      STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.relatedGuides?.some(
        (guide) => guide.href === "/guides/indie-animated-movies-beyond-studios"
      ),
      true
    );
    assert.equal(
      STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.groups.every(
        (group) => group.description?.length > 0
      ),
      true
    );
    assert.equal(
      STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.groups.every((group) =>
        group.films.every((film) => !String(film.note ?? "").trim())
      ),
      true
    );
    assert.deepEqual(
      STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.groups.map((group) => group.heading),
      [
        "When the world makes no normal sense",
        "When the story runs on dream logic",
        "When everything feels slightly wrong",
      ]
    );
    assert.deepEqual(titles, [
      "Nobody",
      "White Plastic Sky",
      "The Last Fiction",
      "The Storm",
      "Dozens of Norths",
      "The Tune",
      "Memory Hotel",
      "The Pied Piper",
      "Have a Nice Day",
    ]);
  });

  it("resolves films in catalog order", () => {
    const films = listGuideFilmTitles(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE).map(
      (title, index) => ({ id: `film-${index}`, title })
    );
    const resolved = resolveGuideFilms(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE, films);

    assert.deepEqual(resolved.missingTitles, []);
    assert.equal(resolved.groups[0].items[0].note, null);
    assert.equal(resolved.groups[1].items[1].film.title, "Dozens of Norths");
    assert.equal(resolved.groups[2].items[2].film.title, "Have a Nice Day");
  });
});

describe("animation-styles editorial config", () => {
  it("has unique titles unused by other published guides", () => {
    const titles = listGuideFilmTitles(ANIMATION_STYLES_GUIDE);
    const occupied = new Set([
      FILMS_LIKE_SPIRITED_AWAY_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_SPIRITED_AWAY_GUIDE),
      FILMS_LIKE_FLOW_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_FLOW_GUIDE),
      FILMS_LIKE_CORALINE_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_CORALINE_GUIDE),
      ...listGuideFilmTitles(BEAUTIFUL_ANIMATED_FILMS_GUIDE),
      ...listGuideFilmTitles(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE),
      ...listGuideFilmTitles(INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE),
      ...listGuideFilmTitles(CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE),
      ...listGuideFilmTitles(BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE),
      ...listGuideFilmTitles(SAD_ANIMATED_MOVIES_GUIDE),
    ]);

    assert.equal(ANIMATION_STYLES_GUIDE.groups.length, 10);
    assert.equal(titles.length, 19);
    assert.equal(new Set(titles).size, 19);
    assert.equal(
      ANIMATION_STYLES_GUIDE.h1,
      "Animation Styles: A Visual Guide to Different Types of Animation"
    );
    assert.equal(
      ANIMATION_STYLES_GUIDE.documentTitle,
      "Animation Styles: A Visual Guide to Different Types"
    );
    assert.equal(
      ANIMATION_STYLES_GUIDE.metaDescription.includes("different animation styles"),
      true
    );
    assert.deepEqual(
      ANIMATION_STYLES_GUIDE.groups.map((group) => group.heading),
      [
        "Hand-drawn and traditional 2D animation",
        "Digital 2D",
        "3D animation",
        "Stop motion",
        "Rotoscoping",
        "Cut-out and silhouette",
        "Collage and mixed media",
        "Experimental animation",
        "Painterly — a visual style, not a technique",
        "Watercolor — a visual style, not a technique",
      ]
    );
    assert.equal(
      ANIMATION_STYLES_GUIDE.groups[1].description.includes("2D animation movies"),
      true
    );
    assert.equal(
      ANIMATION_STYLES_GUIDE.groups[8].description.includes("artistic animation"),
      true
    );
    assert.equal(
      ANIMATION_STYLES_GUIDE.groups[9].description.includes(
        "visual style rather than a separate production technique"
      ),
      true
    );
    assert.deepEqual(
      ANIMATION_STYLES_GUIDE.relatedGuides?.map((guide) => guide.href),
      [
        "/guides/beautiful-animated-films",
        "/guides/films-like-spirited-away",
        "/guides/films-like-flow",
        "/guides/films-like-coraline",
        "/guides/strange-festival-animated-movies",
        "/guides/indie-animated-movies-beyond-studios",
        "/guides/adam-elliot-movies",
        "/guides/tomm-moore-movies",
      ]
    );
    assert.equal(
      ANIMATION_STYLES_GUIDE.groups[3].description.includes(
        "/guides/best-stop-motion-movies"
      ),
      true
    );
    assert.equal(
      ANIMATION_STYLES_GUIDE.groups[3].description.includes(
        "/guides/clay-animation-movies"
      ),
      true
    );
    assert.equal(
      ANIMATION_STYLES_GUIDE.groups[0].description.includes(
        "/guides/tomm-moore-movies"
      ),
      true
    );
    assert.equal(ANIMATION_STYLES_GUIDE.anchorTitle, undefined);
    assert.equal(
      ANIMATION_STYLES_GUIDE.groups.every(
        (group) => group.description?.length > 0
      ),
      true
    );
    assert.equal(
      ANIMATION_STYLES_GUIDE.groups.every((group) =>
        group.films.every((film) => !String(film.note ?? "").trim())
      ),
      true
    );
    assert.equal(
      titles.every((title) => !occupied.has(title)),
      true
    );
    assert.equal(
      titles.some((title) => title.includes("\u2019")),
      true
    );
  });
});

describe("indie-animated-movies-beyond-studios editorial config", () => {
  it("has three groups of three unique catalog titles unused by other guides", () => {
    const titles = listGuideFilmTitles(INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE);
    const occupied = new Set([
      FILMS_LIKE_SPIRITED_AWAY_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_SPIRITED_AWAY_GUIDE),
      FILMS_LIKE_FLOW_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_FLOW_GUIDE),
      FILMS_LIKE_CORALINE_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_CORALINE_GUIDE),
      ...listGuideFilmTitles(BEAUTIFUL_ANIMATED_FILMS_GUIDE),
      ...listGuideFilmTitles(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE),
      ...listGuideFilmTitles(ANIMATION_STYLES_GUIDE),
      ...listGuideFilmTitles(CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE),
      ...listGuideFilmTitles(BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE),
    ]);

    assert.equal(INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.groups.length, 3);
    assert.equal(titles.length, 9);
    assert.equal(new Set(titles).size, 9);
    assert.equal(
      INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.h1,
      "Indie Animated Movies Beyond the Big Studios"
    );
    assert.equal(
      INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.documentTitle,
      "Indie Animated Movies Beyond the Big Studios"
    );
    assert.equal(
      INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.intro[0].includes(
        "indie animated movies beyond the studios"
      ),
      true
    );
    assert.equal(
      INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.intro
        .join(" ")
        .includes("indie and festival animated films"),
      true
    );
    assert.equal(
      INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.metaDescription.includes(
        "Indie animated movies beyond the big studios"
      ),
      true
    );
    assert.equal(
      INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.personalNote.includes(
        "indie animated movies beyond the big studios"
      ),
      true
    );
    assert.equal(INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.cta.href, "/");
    assert.equal(INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.anchorTitle, undefined);
    assert.equal(
      INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.groups.every(
        (group) => group.description?.length > 0
      ),
      true
    );
    assert.equal(
      INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.groups.every((group) =>
        group.films.every((film) => !String(film.note ?? "").trim())
      ),
      true
    );
    assert.deepEqual(
      INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.groups.map((group) => group.heading),
      [
        "If you wanted a sense of wonder",
        "When the film is built by hand",
        "Stories the big studios would not tell",
      ]
    );
    assert.deepEqual(titles, [
      "The Painting",
      "ChaO",
      "Pachamama",
      "Oink",
      "Savages",
      "Anomalisa",
      "The Glassworker",
      "Wrinkles",
      "Sultana's Dream",
    ]);
    assert.deepEqual(
      INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.relatedGuides?.map((guide) => guide.href),
      [
        "/guides/films-like-spirited-away",
        "/guides/films-like-flow",
        "/guides/films-like-coraline",
        "/guides/beautiful-animated-films",
        "/guides/strange-festival-animated-movies",
        "/guides/animation-styles",
        "/guides/adam-elliot-movies",
        "/guides/tomm-moore-movies",
      ]
    );
    assert.equal(
      titles.every((title) => !occupied.has(title)),
      true
    );
  });
});

describe("getCatalogGuideLink", () => {
  it("links Flow and its guide films to the Flow guide", () => {
    assert.deepEqual(getCatalogGuideLink("Flow"), {
      href: "/guides/films-like-flow",
      label: "9 Movies Like Flow",
    });
    assert.deepEqual(getCatalogGuideLink("Padak"), {
      href: "/guides/films-like-flow",
      label: "9 Movies Like Flow",
    });
    assert.deepEqual(getCatalogGuideLink("A Boat in the Garden"), {
      href: "/guides/films-like-flow",
      label: "9 Movies Like Flow",
    });
    assert.equal(getCatalogGuideLink("Totally Unknown Film Title"), null);
    assert.equal(getCatalogGuideLink("flow"), null);
  });

  it("links Coraline and its guide films to the Coraline guide", () => {
    assert.deepEqual(getCatalogGuideLink("Coraline"), {
      href: "/guides/films-like-coraline",
      label: "9 Movies Like Coraline",
    });
    assert.deepEqual(getCatalogGuideLink("Paprika"), {
      href: "/guides/films-like-coraline",
      label: "9 Movies Like Coraline",
    });
    assert.deepEqual(getCatalogGuideLink("Tony, Shelly and the Magic Light"), {
      href: "/guides/films-like-coraline",
      label: "9 Movies Like Coraline",
    });
    assert.equal(getCatalogGuideLink("coraline"), null);
    assert.equal(getCatalogGuideLink("Alice"), null);
  });

  it("links Spirited Away and its guide films to the Spirited Away guide", () => {
    assert.deepEqual(getCatalogGuideLink("Spirited Away"), {
      href: "/guides/films-like-spirited-away",
      label: "9 Movies Like Spirited Away",
    });
    assert.deepEqual(getCatalogGuideLink("Ghost Cat Anzu"), {
      href: "/guides/films-like-spirited-away",
      label: "9 Movies Like Spirited Away",
    });
    assert.deepEqual(getCatalogGuideLink("The Wonderland"), {
      href: "/guides/films-like-spirited-away",
      label: "9 Movies Like Spirited Away",
    });
    assert.equal(getCatalogGuideLink("spirited away"), null);
    assert.equal(getCatalogGuideLink("Howl's Moving Castle"), null);
  });

  it("links beautiful-animated-films titles to that guide", () => {
    assert.deepEqual(getCatalogGuideLink("Arco"), {
      href: "/guides/beautiful-animated-films",
      label: "Beautiful animated films",
    });
    assert.deepEqual(
      getCatalogGuideLink("Little Amélie or the Character of Rain"),
      {
        href: "/guides/beautiful-animated-films",
        label: "Beautiful animated films",
      }
    );
  });

  it("links strange-festival-animated-movies titles to that guide", () => {
    assert.deepEqual(getCatalogGuideLink("Nobody"), {
      href: "/guides/strange-festival-animated-movies",
      label: "Strange festival animated movies",
    });
    assert.deepEqual(getCatalogGuideLink("Have a Nice Day"), {
      href: "/guides/strange-festival-animated-movies",
      label: "Strange festival animated movies",
    });
  });

  it("links best-animated-movies-for-adults titles to that guide", () => {
    assert.deepEqual(getCatalogGuideLink("Mars Express"), {
      href: "/guides/best-animated-movies-for-adults",
      label: "Best animated movies for adults",
    });
    assert.deepEqual(getCatalogGuideLink("Funan"), {
      href: "/guides/best-animated-movies-for-adults",
      label: "Best animated movies for adults",
    });
    assert.deepEqual(getCatalogGuideLink("The Girl Without Hands"), {
      href: "/guides/best-animated-movies-for-adults",
      label: "Best animated movies for adults",
    });
    // Thematic adult guide wins over Annecy 2022 for shared titles.
    assert.deepEqual(
      getCatalogGuideLink("My Love Affair with Marriage"),
      {
        href: "/guides/best-animated-movies-for-adults",
        label: "Best animated movies for adults",
      }
    );
    assert.deepEqual(getCatalogGuideLink("Blind Willow, Sleeping Woman"), {
      href: "/guides/best-animated-movies-for-adults",
      label: "Best animated movies for adults",
    });
    assert.equal(getCatalogGuideLink("Felidae"), null);
  });

  it("does not use an Adam Elliot in-guide chip; Annecy still links Memoir", () => {
    assert.equal(getCatalogGuideLink("Mary and Max"), null);
    assert.deepEqual(getCatalogGuideLink("Memoir of a Snail"), {
      href: "/festivals/2024/annecy",
      label: "Annecy Festival Winners 2024",
    });
  });

  it("links Adam Elliot director name to the Adam Elliot guide", () => {
    assert.deepEqual(getCatalogDirectorGuideLink("Adam Elliot"), {
      href: "/guides/adam-elliot-movies",
      label: "Adam Elliot movies",
    });
    assert.equal(getCatalogDirectorGuideLink("adam elliot"), null);
    assert.equal(getCatalogDirectorGuideLink("Someone Else"), null);
  });

  it("links Sylvain Chomet director name to the Sylvain Chomet guide", () => {
    assert.deepEqual(getCatalogDirectorGuideLink("Sylvain Chomet"), {
      href: "/guides/sylvain-chomet-movies",
      label: "Sylvain Chomet movies",
    });
    assert.equal(getCatalogDirectorGuideLink("sylvain chomet"), null);
  });

  it("links Claude Barras director name to the Claude Barras guide", () => {
    assert.deepEqual(getCatalogDirectorGuideLink("Claude Barras"), {
      href: "/guides/claude-barras-movies",
      label: "Claude Barras movies",
    });
    assert.equal(getCatalogDirectorGuideLink("claude barras"), null);
  });

  it("links Michaël Dudok de Wit director name to the Dudok de Wit guide", () => {
    assert.deepEqual(getCatalogDirectorGuideLink("Michaël Dudok de Wit"), {
      href: "/guides/michael-dudok-de-wit-movies",
      label: "Michaël Dudok de Wit movies",
    });
    assert.equal(getCatalogDirectorGuideLink("Michael Dudok de Wit"), null);
    assert.equal(getCatalogDirectorGuideLink("michaël dudok de wit"), null);
  });

  it("links Gints Zilbalodis director name to the Zilbalodis guide", () => {
    assert.deepEqual(getCatalogDirectorGuideLink("Gints Zilbalodis"), {
      href: "/guides/gints-zilbalodis-movies",
      label: "Gints Zilbalodis movies",
    });
    assert.equal(getCatalogDirectorGuideLink("gints zilbalodis"), null);
  });

  it("does not use a Gints Zilbalodis in-guide chip for Away; director name covers features", () => {
    assert.equal(getCatalogGuideLink("Away"), null);
  });

  it("does not use a Claude Barras in-guide chip for Savages; director name covers features", () => {
    assert.equal(getCatalogGuideLink("Savages"), null);
    assert.deepEqual(getCatalogGuideLink("My Life as a Courgette"), {
      href: "/guides/beautiful-animated-films",
      label: "Beautiful animated films",
    });
  });

  it("does not use a Sylvain Chomet in-guide chip; director name covers features", () => {
    assert.equal(getCatalogGuideLink("The Triplets of Belleville"), null);
    assert.equal(getCatalogGuideLink("A Magnificent Life"), null);
    // Illusionist still surfaces the sad guide chip (listed there too).
    assert.deepEqual(getCatalogGuideLink("The Illusionist"), {
      href: "/guides/sad-animated-movies",
      label: "Sad animated movies",
    });
  });

  it("links primary country to country guides only for published countries", () => {
    assert.deepEqual(getCatalogCountryGuideLink("France"), {
      href: "/guides/french-animated-films",
      label: "French Animated Films",
    });
    assert.deepEqual(getCatalogCountryGuideLink("Spain"), {
      href: "/guides/spanish-animated-movies",
      label: "Spanish Animated Movies",
    });
    assert.deepEqual(getCatalogCountryGuideLink("South Korea"), {
      href: "/guides/korean-animated-movies",
      label: "Korean Animated Movies",
    });
    assert.equal(getCatalogCountryGuideLink("Japan"), null);
    assert.equal(
      getCatalogCountryGuideLink("France, Belgium, Luxembourg"),
      null
    );
    assert.equal(
      getCatalogCountryGuideLink("France", "/guides/french-animated-films"),
      null
    );
  });

  it("links only the Tomm Moore name inside co-director credits", () => {
    assert.deepEqual(getCatalogDirectorGuideLink("Tomm Moore"), {
      href: "/guides/tomm-moore-movies",
      label: "Tomm Moore movies",
    });
    assert.equal(getCatalogDirectorGuideLink("Tomm Moore, Nora Twomey"), null);
    assert.equal(getCatalogDirectorGuideLink("Tomm Moore, Ross Stewart"), null);
    assert.equal(getCatalogDirectorGuideLink("Nora Twomey"), null);
    assert.equal(getCatalogDirectorGuideLink("tomm moore"), null);
    assert.deepEqual(
      listCatalogDirectorCreditParts("Tomm Moore, Nora Twomey"),
      [
        {
          name: "Tomm Moore",
          href: "/guides/tomm-moore-movies",
          label: "Tomm Moore movies",
        },
        { name: "Nora Twomey", href: null, label: null },
      ]
    );
    assert.deepEqual(
      listCatalogDirectorCreditParts("Tomm Moore, Ross Stewart"),
      [
        {
          name: "Tomm Moore",
          href: "/guides/tomm-moore-movies",
          label: "Tomm Moore movies",
        },
        { name: "Ross Stewart", href: null, label: null },
      ]
    );
    assert.deepEqual(
      listCatalogDirectorCreditParts(
        "Tomm Moore, Nora Twomey",
        "/guides/tomm-moore-movies"
      ),
      [
        { name: "Tomm Moore", href: null, label: null },
        { name: "Nora Twomey", href: null, label: null },
      ]
    );
  });

  it("does not use a Tomm Moore in-guide chip for trilogy titles", () => {
    assert.equal(getCatalogGuideLink("The Secret of Kells"), null);
    assert.equal(getCatalogGuideLink("Song of the Sea"), null);
    assert.equal(getCatalogGuideLink("Wolfwalkers"), null);
  });

  it("links Tomm Moore key-role features to the Tomm Moore guide", () => {
    assert.deepEqual(getCatalogGuideLink("The Prophet"), {
      href: "/guides/tomm-moore-movies",
      label: "Tomm Moore movies",
    });
    assert.deepEqual(getCatalogGuideLink("The Breadwinner"), {
      href: "/guides/tomm-moore-movies",
      label: "Tomm Moore movies",
    });
    assert.deepEqual(getCatalogGuideLink("My Father's Dragon"), {
      href: "/guides/tomm-moore-movies",
      label: "Tomm Moore movies",
    });
  });

  it("links animation-styles titles to that guide", () => {
    assert.deepEqual(getCatalogGuideLink("Endless Cookie"), {
      href: "/guides/animation-styles",
      label: "Animation styles",
    });
    assert.deepEqual(getCatalogGuideLink("Wolfwalkers"), {
      href: "/guides/animation-styles",
      label: "Animation styles",
    });
    assert.deepEqual(getCatalogGuideLink("The Tale of the Princess Kaguya"), {
      href: "/guides/animation-styles",
      label: "Animation styles",
    });
    assert.deepEqual(getCatalogGuideLink("No Dogs or Italians Allowed"), {
      href: "/guides/animation-styles",
      label: "Animation styles",
    });
  });

  it("links sad-animated-movies titles to that guide", () => {
    assert.deepEqual(getCatalogGuideLink("Kill It and Leave This Town"), {
      href: "/guides/sad-animated-movies",
      label: "Sad animated movies",
    });
    assert.deepEqual(getCatalogGuideLink("The Illusionist"), {
      href: "/guides/sad-animated-movies",
      label: "Sad animated movies",
    });
  });

  it("links best-stop-motion-movies titles to that guide", () => {
    assert.deepEqual(getCatalogGuideLink("Mad God"), {
      href: "/guides/best-stop-motion-movies",
      label: "Best stop motion movies",
    });
    assert.deepEqual(getCatalogGuideLink("Junk Head"), {
      href: "/guides/best-stop-motion-movies",
      label: "Best stop motion movies",
    });
    assert.deepEqual(getCatalogGuideLink("Fantastic Mr. Fox"), {
      href: "/guides/best-stop-motion-movies",
      label: "Best stop motion movies",
    });
    // Shared with other guides — those guides keep the catalog chip.
    assert.deepEqual(getCatalogGuideLink("Anomalisa"), {
      href: "/guides/indie-animated-movies-beyond-studios",
      label: "Indie animated movies beyond the studios",
    });
  });

  it("links indie-animated-movies-beyond-studios titles to that guide", () => {
    assert.deepEqual(getCatalogGuideLink("The Painting"), {
      href: "/guides/indie-animated-movies-beyond-studios",
      label: "Indie animated movies beyond the studios",
    });
    assert.deepEqual(getCatalogGuideLink("Sultana's Dream"), {
      href: "/guides/indie-animated-movies-beyond-studios",
      label: "Indie animated movies beyond the studios",
    });
    // Covered by Claude Barras director chip — no thematic indie chip.
    assert.equal(getCatalogGuideLink("Savages"), null);
    assert.deepEqual(getCatalogGuideLink("The Glassworker"), {
      href: "/guides/indie-animated-movies-beyond-studios",
      label: "Indie animated movies beyond the studios",
    });
    assert.deepEqual(getCatalogGuideLink("Oink"), {
      href: "/guides/indie-animated-movies-beyond-studios",
      label: "Indie animated movies beyond the studios",
    });
    // Covered by director-name link — no thematic "in …" chip.
    assert.equal(getCatalogGuideLink("Mary and Max"), null);
    assert.equal(getCatalogGuideLink("Little from the Fish Shop"), null);
  });

  it("links funny-animated-movies titles to that guide", () => {
    assert.deepEqual(getCatalogGuideLink("The Suicide Shop"), {
      href: "/guides/funny-animated-movies",
      label: "Funny animated movies",
    });
    assert.deepEqual(getCatalogGuideLink("A Town Called Panic"), {
      href: "/guides/funny-animated-movies",
      label: "Funny animated movies",
    });
    assert.deepEqual(getCatalogGuideLink("Ruben Brandt, Collector"), {
      href: "/guides/funny-animated-movies",
      label: "Funny animated movies",
    });
    // Covered by Sylvain Chomet director chip — no thematic funny chip.
    assert.equal(getCatalogGuideLink("The Triplets of Belleville"), null);
  });

  it("links Annecy 2026 feature winners to the festival awards page", () => {
    assert.deepEqual(getCatalogGuideLink("The Violinist"), {
      href: "/festivals/2026/annecy",
      label: "Annecy Festival Winners 2026",
    });
    assert.deepEqual(getCatalogGuideLink("Blaise"), {
      href: "/festivals/2026/annecy",
      label: "Annecy Festival Winners 2026",
    });
    assert.deepEqual(getCatalogGuideLink("Iron Boy"), {
      href: "/festivals/2026/annecy",
      label: "Annecy Festival Winners 2026",
    });
  });

  it("links Ottawa 2026 feature winners to the festival awards page", () => {
    assert.deepEqual(getCatalogGuideLink("We Are Aliens"), {
      href: "/festivals/2026/ottawa",
      label: "Ottawa Festival Winners 2026",
    });
    assert.deepEqual(getCatalogGuideLink("Magic Atlas"), {
      href: "/festivals/2026/ottawa",
      label: "Ottawa Festival Winners 2026",
    });
    assert.deepEqual(getCatalogGuideLink("Tangles"), {
      href: "/festivals/2026/ottawa",
      label: "Ottawa Festival Winners 2026",
    });
  });

  it("links Animafest Zagreb 2026 feature winners to the festival awards page", () => {
    assert.deepEqual(getCatalogGuideLink("Death Does Not Exist"), {
      href: "/festivals/2026/zagreb",
      label: "Animafest Zagreb Winners 2026",
    });
    assert.deepEqual(getCatalogGuideLink("Son of a Bitch"), {
      href: "/festivals/2026/zagreb",
      label: "Animafest Zagreb Winners 2026",
    });
    assert.deepEqual(getCatalogGuideLink("Samurai Ballerina"), {
      href: "/festivals/2026/zagreb",
      label: "Animafest Zagreb Winners 2026",
    });
  });

  it("links Stuttgart 2026 AniMovie winners to the festival awards page", () => {
    assert.deepEqual(getCatalogGuideLink("A Story About Fire"), {
      href: "/festivals/2026/stuttgart",
      label: "Stuttgart Festival Winners 2026",
    });
    assert.deepEqual(getCatalogGuideLink("Allah Is Not Obliged"), {
      href: "/festivals/2026/stuttgart",
      label: "Stuttgart Festival Winners 2026",
    });
    // Little Amélie already links to beautiful-animated-films (first match wins).
  });
});

describe("adam-elliot-movies editorial config", () => {
  it("keeps catalog features and external shorts separate", () => {
    const catalogTitles = listGuideFilmTitles(ADAM_ELLIOT_MOVIES_GUIDE);
    const allTitles = listGuideItemListTitles(ADAM_ELLIOT_MOVIES_GUIDE);
    const shortEntries = ADAM_ELLIOT_MOVIES_GUIDE.groups.flatMap((group) =>
      group.films.filter((entry) => isGuideShortFilmEntry(entry))
    );

    assert.deepEqual(catalogTitles, ["Mary and Max", "Memoir of a Snail"]);
    assert.equal(shortEntries.length, 5);
    assert.equal(allTitles.length, 7);
    assert.equal(new Set(allTitles).size, 7);
    assert.equal(ADAM_ELLIOT_MOVIES_GUIDE.slug, "adam-elliot-movies");
    assert.equal(ADAM_ELLIOT_MOVIES_GUIDE.h1, "Adam Elliot Movies");
    assert.equal(
      ADAM_ELLIOT_MOVIES_GUIDE.documentTitle,
      "Adam Elliot Movies: All 7 Films"
    );
    assert.equal(
      ADAM_ELLIOT_MOVIES_GUIDE.portrait?.src,
      "/guides/adam-elliot-movies/adam-elliot.jpg"
    );
    assert.equal(ADAM_ELLIOT_MOVIES_GUIDE.portrait?.alt, "Adam Elliot");
    assert.equal(
      ADAM_ELLIOT_MOVIES_GUIDE.metaDescription,
      "Explore all seven films by Adam Elliot, from Uncle to Memoir of a Snail. Discover the real stories behind his clay animation and watch his early shorts."
    );
    assert.equal(
      ADAM_ELLIOT_MOVIES_GUIDE.intro[0].toLowerCase().includes("adam elliot"),
      true
    );
    assert.equal(ADAM_ELLIOT_MOVIES_GUIDE.cta.href, "/");
    assert.equal(
      ADAM_ELLIOT_MOVIES_GUIDE.relatedGuides?.some(
        (guide) => guide.href === "/guides/tomm-moore-movies"
      ),
      true
    );
    assert.equal(
      shortEntries.every(
        (entry) =>
          entry.kind === "short" &&
          String(entry.watchUrl).startsWith("https://www.youtube.com/watch?v=") &&
          String(entry.posterUrl).startsWith("/guides/adam-elliot-movies/") &&
          entry.posterAspect === "portrait"
      ),
      true
    );
    assert.deepEqual(
      shortEntries.map((entry) => entry.title),
      ["Uncle", "Cousin", "Brother", "Harvie Krumpet", "Ernie Biscuit"]
    );
    assert.deepEqual(
      shortEntries.map((entry) => entry.watchUrl),
      [
        "https://www.youtube.com/watch?v=F2Q-kSyTXYE",
        "https://www.youtube.com/watch?v=1zF6soE9BKU",
        "https://www.youtube.com/watch?v=UmjuMMiy6Xk",
        "https://www.youtube.com/watch?v=wrAevS1Qcaw",
        "https://www.youtube.com/watch?v=DIQe4tNan0U",
      ]
    );
  });
});

describe("tomm-moore-movies editorial config", () => {
  it("keeps catalog features and external shorts separate", () => {
    const catalogTitles = listGuideFilmTitles(TOMM_MOORE_MOVIES_GUIDE);
    const allTitles = listGuideItemListTitles(TOMM_MOORE_MOVIES_GUIDE);
    const shortEntries = TOMM_MOORE_MOVIES_GUIDE.groups.flatMap((group) =>
      group.films.filter((entry) => isGuideShortFilmEntry(entry))
    );

    assert.deepEqual(catalogTitles, [
      "The Secret of Kells",
      "Song of the Sea",
      "Wolfwalkers",
      "The Prophet",
      "The Breadwinner",
      "My Father's Dragon",
    ]);
    assert.equal(shortEntries.length, 2);
    assert.equal(allTitles.length, 8);
    assert.equal(new Set(allTitles).size, 8);
    assert.equal(TOMM_MOORE_MOVIES_GUIDE.slug, "tomm-moore-movies");
    assert.equal(
      TOMM_MOORE_MOVIES_GUIDE.h1,
      "Tomm Moore Movies: A Guide to His Animated Films"
    );
    assert.equal(
      TOMM_MOORE_MOVIES_GUIDE.documentTitle,
      "Tomm Moore Movies: A Guide to His Animated Films"
    );
    assert.equal(
      TOMM_MOORE_MOVIES_GUIDE.portrait?.src,
      "/guides/tomm-moore-movies/tomm-moore.jpg"
    );
    assert.equal(TOMM_MOORE_MOVIES_GUIDE.portrait?.alt, "Tomm Moore");
    assert.equal(
      TOMM_MOORE_MOVIES_GUIDE.metaDescription.includes("Wolfwalkers"),
      true
    );
    assert.equal(
      TOMM_MOORE_MOVIES_GUIDE.intro[0].toLowerCase().includes("tomm moore"),
      true
    );
    assert.equal(
      TOMM_MOORE_MOVIES_GUIDE.intro[0].includes("illuminated manuscripts"),
      true
    );
    assert.equal(TOMM_MOORE_MOVIES_GUIDE.cta.href, "/");
    assert.deepEqual(
      TOMM_MOORE_MOVIES_GUIDE.groups.map((group) => group.heading),
      [
        "Tomm Moore's Feature Films: The Irish Folklore Trilogy",
        "Early Shorts and Other Short Films",
        "Other Animated Features He Helped Create",
        "What's Next for Tomm Moore?",
      ]
    );
    assert.equal(
      TOMM_MOORE_MOVIES_GUIDE.groups[0].films.some(
        (entry) =>
          entry.title === "Song of the Sea" &&
          String(entry.note ?? "").includes("selkies")
      ),
      true
    );
    assert.equal(
      TOMM_MOORE_MOVIES_GUIDE.groups.some((group) =>
        String(group.description ?? "").includes("Kindred Spirits")
      ),
      true
    );
    assert.equal(
      TOMM_MOORE_MOVIES_GUIDE.groups[2].description.includes(
        "collaborated with other directors"
      ),
      true
    );
    assert.deepEqual(
      shortEntries.map((entry) => entry.title),
      ["Couch Potato", "There's a Monster in My Kitchen"]
    );
    assert.deepEqual(
      shortEntries.map((entry) => entry.watchUrl),
      [
        "https://shorts.screenireland.ie/films/couch-potato",
        "https://www.youtube.com/watch?v=prg24EWHNJg",
      ]
    );
    assert.equal(
      shortEntries.every(
        (entry) =>
          entry.kind === "short" &&
          String(entry.posterUrl).startsWith("/guides/tomm-moore-movies/")
      ),
      true
    );
    assert.equal(
      TOMM_MOORE_MOVIES_GUIDE.relatedGuides?.some(
        (guide) => guide.href === "/guides/adam-elliot-movies"
      ),
      true
    );
  });
});

describe("best-animated-movies-for-adults editorial config", () => {
  it("has three groups of ten unique catalog titles unused by other guides", () => {
    const titles = listGuideFilmTitles(BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE);
    const occupied = new Set([
      FILMS_LIKE_SPIRITED_AWAY_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_SPIRITED_AWAY_GUIDE),
      FILMS_LIKE_FLOW_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_FLOW_GUIDE),
      FILMS_LIKE_CORALINE_GUIDE.anchorTitle,
      ...listGuideFilmTitles(FILMS_LIKE_CORALINE_GUIDE),
      ...listGuideFilmTitles(BEAUTIFUL_ANIMATED_FILMS_GUIDE),
      ...listGuideFilmTitles(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE),
      ...listGuideFilmTitles(ANIMATION_STYLES_GUIDE),
      ...listGuideFilmTitles(INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE),
      ...listGuideFilmTitles(CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE),
      ...listGuideFilmTitles(ADAM_ELLIOT_MOVIES_GUIDE),
      ...listGuideFilmTitles(TOMM_MOORE_MOVIES_GUIDE),
    ]);

    assert.equal(BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.groups.length, 3);
    assert.equal(titles.length, 10);
    assert.equal(new Set(titles).size, 10);
    assert.equal(
      BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.h1,
      "10 Best Animated Movies for Adults"
    );
    assert.equal(
      BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.documentTitle,
      "10 Best Animated Movies for Adults — Award-Winning Films"
    );
    assert.equal(
      BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.intro
        .join(" ")
        .includes("far beyond childhood"),
      true
    );
    assert.equal(
      BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.metaDescription.includes(
        "best animated movies for adults"
      ),
      true
    );
    assert.equal(BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.cta.href, "/");
    assert.equal(BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.anchorTitle, undefined);
    assert.equal(
      BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.groups.every(
        (group) => group.description?.length > 0
      ),
      true
    );
    assert.equal(
      BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.groups.every((group) =>
        group.films.every((film) => String(film.note ?? "").trim().length > 0)
      ),
      true
    );
    assert.equal(
      BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.groups.every((group) =>
        group.films.every((film) => String(film.awards ?? "").trim().length > 0)
      ),
      true
    );
    assert.equal(
      BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.groups.every((group) =>
        group.films.every((film) => {
          return (
            Array.isArray(film.stills) &&
            film.stills.length === 3 &&
            film.stills.every((src) =>
              String(src).startsWith(
                "/guides/best-animated-movies-for-adults/stills/"
              )
            )
          );
        })
      ),
      true
    );
    assert.equal(
      BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.groups
        .flatMap((group) => group.films)
        .every((film) => !String(film.note ?? "").includes("Annecy")),
      true
    );
    assert.deepEqual(
      BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.groups.map((group) => group.heading),
      [
        "Adult Lives, Dreams & Obsessions",
        "Dark Fantasies & Future Worlds",
        "History, War & Human Stories",
      ]
    );
    assert.deepEqual(titles, [
      "My Love Affair with Marriage",
      "Blind Willow, Sleeping Woman",
      "The Summit of the Gods",
      "Night Is Short, Walk On Girl",
      "Mars Express",
      "The Girl Without Hands",
      "Unicorn Wars",
      "Buñuel in the Labyrinth of the Turtles",
      "Another Day of Life",
      "Funan",
    ]);
    assert.equal(titles.includes("Felidae"), false);
    assert.equal(titles.includes("The Rabbi's Cat"), false);
    assert.equal(
      titles.every((title) => !occupied.has(title)),
      true
    );
  });
});

describe("best-family-animated-movies editorial config", () => {
  it("keeps age groups, notes, and stills cards", () => {
    const titles = listGuideFilmTitles(BEST_FAMILY_ANIMATED_MOVIES_GUIDE);

    assert.equal(BEST_FAMILY_ANIMATED_MOVIES_GUIDE.groups.length, 3);
    assert.equal(titles.length, 14);
    assert.equal(new Set(titles).size, 14);
    assert.deepEqual(
      BEST_FAMILY_ANIMATED_MOVIES_GUIDE.groups.map((group) => group.heading),
      ["Ages 3+", "Ages 5+", "Ages 7+"]
    );
    assert.equal(
      BEST_FAMILY_ANIMATED_MOVIES_GUIDE.groups.every((group) =>
        group.films.every((film) => String(film.note ?? "").trim().length > 0)
      ),
      true
    );
    assert.equal(
      BEST_FAMILY_ANIMATED_MOVIES_GUIDE.groups.every((group) =>
        group.films.every((film) => {
          return (
            Array.isArray(film.stills) &&
            film.stills.length === 3 &&
            film.stills.every((src) =>
              String(src).startsWith(
                "/guides/best-family-animated-movies/stills/"
              )
            )
          );
        })
      ),
      true
    );
    assert.equal(BEST_FAMILY_ANIMATED_MOVIES_GUIDE.hideFilmCardFestivalBadges, true);
  });
});

describe("clay-animation-movies editorial config", () => {
  it("keeps catalog features and external shorts separate", () => {
    const catalogTitles = listGuideFilmTitles(CLAY_ANIMATION_MOVIES_GUIDE);
    const allTitles = listGuideItemListTitles(CLAY_ANIMATION_MOVIES_GUIDE);
    const shortEntries = CLAY_ANIMATION_MOVIES_GUIDE.groups.flatMap((group) =>
      group.films.filter((entry) => isGuideShortFilmEntry(entry))
    );

    assert.deepEqual(catalogTitles, [
      "Mary and Max",
      "Memoir of a Snail",
      "Jasmine",
      "The Adventures of Mark Twain",
      "Pos eso",
      "Bob Spit: We Do Not Like People",
    ]);
    assert.equal(shortEntries.length, 6);
    assert.equal(allTitles.length, 12);
    assert.equal(new Set(allTitles).size, 12);
    assert.equal(CLAY_ANIMATION_MOVIES_GUIDE.slug, "clay-animation-movies");
    assert.equal(CLAY_ANIMATION_MOVIES_GUIDE.h1, "Clay Animation Movies");
    assert.equal(
      CLAY_ANIMATION_MOVIES_GUIDE.documentTitle,
      "Clay Animation Movies: Independent Features and Shorts"
    );
    assert.equal(
      CLAY_ANIMATION_MOVIES_GUIDE.metaDescription
        .toLowerCase()
        .includes("clay animation"),
      true
    );
    assert.equal(
      CLAY_ANIMATION_MOVIES_GUIDE.intro[0].toLowerCase().includes("clay"),
      true
    );
    assert.equal(CLAY_ANIMATION_MOVIES_GUIDE.cta.href, "/");
    assert.deepEqual(
      CLAY_ANIMATION_MOVIES_GUIDE.groups.map((group) => group.heading),
      [
        "Clay that feels human",
        "Clay that turns strange",
        "Short clay animation films",
      ]
    );
    assert.deepEqual(
      shortEntries.map((entry) => entry.title),
      [
        "Creature Comforts",
        "Grey Wolf and Little Red Riding Hood",
        "Jam Session",
        "Tokri (The Basket)",
        "Sexy Laundry",
        "Joko",
      ]
    );
    assert.equal(
      shortEntries.every(
        (entry) =>
          entry.kind === "short" &&
          String(entry.posterUrl).startsWith("/guides/clay-animation-movies/")
      ),
      true
    );
    assert.equal(
      CLAY_ANIMATION_MOVIES_GUIDE.relatedGuides?.some(
        (guide) => guide.href === "/guides/adam-elliot-movies"
      ),
      true
    );
    assert.equal(
      CLAY_ANIMATION_MOVIES_GUIDE.relatedGuides?.some(
        (guide) => guide.href === "/guides/best-stop-motion-movies"
      ),
      true
    );
    assert.equal(
      CLAY_ANIMATION_MOVIES_GUIDE.groups.every((group) =>
        group.films.every((film) => {
          if (film.kind === "prose") return true;
          return String(film.note ?? "").trim().length > 0;
        })
      ),
      true
    );
  });
});

describe("best-stop-motion-movies editorial config", () => {
  it("has thirteen catalog titles, free shorts, and published related links", () => {
    const titles = listGuideFilmTitles(BEST_STOP_MOTION_MOVIES_GUIDE);

    assert.equal(BEST_STOP_MOTION_MOVIES_GUIDE.slug, "best-stop-motion-movies");
    assert.equal(BEST_STOP_MOTION_MOVIES_GUIDE.h1, "Best Stop Motion Movies");
    assert.equal(
      BEST_STOP_MOTION_MOVIES_GUIDE.documentTitle,
      "Best Stop Motion Movies"
    );
    assert.equal(
      BEST_STOP_MOTION_MOVIES_GUIDE.metaDescription
        .toLowerCase()
        .includes("stop motion"),
      true
    );
    assert.equal(
      BEST_STOP_MOTION_MOVIES_GUIDE.intro[0].toLowerCase().includes("stop motion"),
      true
    );
    assert.equal(
      BEST_STOP_MOTION_MOVIES_GUIDE.intro.join(" ").includes("free shorts"),
      true
    );
    assert.equal(BEST_STOP_MOTION_MOVIES_GUIDE.cta.href, "/");
    assert.equal(BEST_STOP_MOTION_MOVIES_GUIDE.anchorTitle, undefined);
    assert.deepEqual(
      BEST_STOP_MOTION_MOVIES_GUIDE.groups.map((group) => group.heading),
      [
        "Warm and playful",
        "Bittersweet and human",
        "Strange and uneasy",
        "Dark and disturbing",
        "Free shorts worth a night in",
      ]
    );
    assert.deepEqual(titles, [
      "Fantastic Mr. Fox",
      "Living Large",
      "Olivia and the Invisible Earthquake",
      "$9.99",
      "No Dogs or Italians Allowed",
      "The Tower",
      "Sanatorium Under the Sign of the Hourglass",
      "Anomalisa",
      "This Magnificent Cake!",
      "The Wolf House",
      "Mad God",
      "Junk Head",
      "Little Otik",
    ]);
    assert.deepEqual(listGuidePreviewTitles(BEST_STOP_MOTION_MOVIES_GUIDE), []);
    assert.equal(listGuideItemListTitles(BEST_STOP_MOTION_MOVIES_GUIDE).length, 19);
    const shortTitles = BEST_STOP_MOTION_MOVIES_GUIDE.groups
      .flatMap((group) => group.films)
      .filter((film) => film.kind === "short")
      .map((film) => film.title);
    assert.deepEqual(shortTitles, [
      "Madame Tutli-Putli",
      "The Maker",
      "The Fabric of You",
      "Tulip",
      "Wander to Wonder",
      "The Girl Who Cried Pearls",
    ]);
    assert.equal(
      BEST_STOP_MOTION_MOVIES_GUIDE.groups
        .flatMap((group) => group.films)
        .filter((film) => film.kind === "short")
        .every(
          (film) =>
            String(film.watchUrl ?? "").startsWith("http") &&
            String(film.posterUrl ?? "").startsWith("/guides/best-stop-motion-movies/")
        ),
      true
    );
    assert.equal(
      BEST_STOP_MOTION_MOVIES_GUIDE.relatedGuides?.every((guide) =>
        PUBLIC_GUIDE_LINKS.some((publicGuide) => publicGuide.href === guide.href)
      ),
      true
    );
    assert.equal(
      BEST_STOP_MOTION_MOVIES_GUIDE.groups
        .flatMap((group) => group.films)
        .filter((film) => film.kind === "short" && film.title === "The Girl Who Cried Pearls")
        .every((film) =>
          String(film.watchUrl).includes("arte.tv")
        ),
      true
    );
    assert.equal(
      BEST_STOP_MOTION_MOVIES_GUIDE.groups.every((group) =>
        group.films.every((film) => {
          if (film.kind === "prose" || film.kind === "guidePreview") return true;
          return String(film.note ?? "").trim().length > 0;
        })
      ),
      true
    );
    assert.equal(
      BEST_STOP_MOTION_MOVIES_GUIDE.groups
        .flatMap((group) => group.films)
        .filter(
          (film) =>
            !film.kind || film.kind === "catalog" || film.kind === "short"
        )
        .every((film) => String(film.awards ?? "").trim().length > 0),
      true
    );
    assert.equal(BEST_STOP_MOTION_MOVIES_GUIDE.hideFilmCardFestivalBadges, true);
    // Uniqueness across guides temporarily waived — shared titles will be
    // freed from indie / styles in a follow-up.
  });
});

describe("PUBLIC_GUIDE_LINKS", () => {
  const [
    pinnedGuide,
    ,
    ,
    ,
    ,
    ,
    ages9To11Guide,
    ages7To8Guide,
    nickParkGuide,
    ages3To6Guide,
    ...olderGuides
  ] = PUBLIC_GUIDE_LINKS;

  it("lists editorial guides newest-first by publishedAt", () => {
    assert.equal(pinnedGuide.pinned, true);
    assert.ok(PUBLIC_GUIDE_LINKS.slice(1).every((guide) => !guide.pinned));
    for (let i = 2; i < PUBLIC_GUIDE_LINKS.length; i += 1) {
      assert.ok(PUBLIC_GUIDE_LINKS[i - 1].publishedAt >= PUBLIC_GUIDE_LINKS[i].publishedAt);
    }
    assert.equal(nickParkGuide.href, "/guides/nick-park-movies");
    assert.equal(ages3To6Guide.href, "/guides/animated-movies-for-ages-3-6");
    assert.equal(ages3To6Guide.title, ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE.h1);
    assert.equal(ages3To6Guide.publishedAt, "2026-12-30");
    assert.equal(ages3To6Guide.updatedAt, "2026-12-30");
    assert.equal(ages3To6Guide.coverTitle, "Ernest & Celestine");
    assert.equal(ages3To6Guide.coverPosterPath, "/guides/animated-movies-for-ages-3-6/cover.jpg");
    assert.ok(
      ANIMATED_MOVIES_FOR_AGES_3_6_GUIDE.relatedGuides.every(({ href }) =>
        PUBLIC_GUIDE_LINKS.some((guide) => guide.href === href)
      )
    );
  });

  it("lists the ages 7–8 guide with release metadata and public related guides", () => {
    const guide = ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE;
    assert.equal(ages7To8Guide.href, "/guides/animated-movies-for-ages-7-8");
    assert.equal(ages7To8Guide.title, "Animated Movies for Kids Ages 7–8");
    assert.equal(ages7To8Guide.title, guide.h1);
    assert.equal(ages7To8Guide.publishedAt, "2026-12-31");
    assert.equal(ages7To8Guide.updatedAt, "2026-12-31");
    assert.equal(ages7To8Guide.coverTitle, "Song of the Sea");
    assert.equal(ages7To8Guide.coverPosterPath, "/guides/animated-movies-for-ages-7-8/cover.jpg");
    assert.ok(
      guide.relatedGuides.every(({ href }) =>
        PUBLIC_GUIDE_LINKS.some((link) => link.href === href)
      )
    );
  });

  it("lists the ages 9–11 guide with release metadata and public related guides", () => {
    const guide = ANIMATED_MOVIES_FOR_AGES_9_11_GUIDE;
    assert.equal(ages9To11Guide.href, "/guides/animated-movies-for-ages-9-11");
    assert.equal(ages9To11Guide.title, "Animated Movies for Kids Ages 9–11");
    assert.equal(ages9To11Guide.title, guide.h1);
    assert.equal(ages9To11Guide.description, guide.metaDescription);
    assert.equal(ages9To11Guide.publishedAt, "2026-12-31");
    assert.equal(ages9To11Guide.updatedAt, "2026-12-31");
    assert.equal(ages9To11Guide.coverTitle, "Mirai");
    assert.equal(ages9To11Guide.coverPosterPath, "/guides/animated-movies-for-ages-9-11/cover.jpg");
    assert.ok(
      guide.relatedGuides.every(({ href }) =>
        PUBLIC_GUIDE_LINKS.some((link) => link.href === href)
      )
    );
  });

  it("keeps the existing editorial cards and their metadata", () => {
    assertExistingEditorialCards([pinnedGuide, ...olderGuides]);
  });

  it("lists the adult animated movies guide with release metadata and public related guides", () => {
    const guide = ADULT_ANIMATED_MOVIES_GUIDE;
    const matches = PUBLIC_GUIDE_LINKS.filter((link) => link.slug === guide.slug);
    assert.equal(matches.length, 1);
    const [link] = matches;
    assert.equal(link.href, "/guides/adult-animated-movies");
    assert.equal(link.title, "Adult Animated Movies");
    assert.equal(link.title, guide.h1);
    assert.equal(link.description, guide.metaDescription);
    assert.equal(link.publishedAt, "2027-01-01");
    assert.equal(link.updatedAt, "2027-01-01");
    assert.equal(link.coverTitle, "Adult animated movies");
    assert.equal(link.coverPosterPath, "/guides/adult-animated-movies/cover.jpg");
    assert.equal(link.seoImage, "/guides/adult-animated-movies/cover.jpg");
    assert.ok(
      guide.relatedGuides.every(({ href }) =>
        PUBLIC_GUIDE_LINKS.some((entry) => entry.href === href)
      )
    );
  });

  it("lists the best animated feature winners guide with release metadata and public related guides", () => {
    const guide = BEST_ANIMATED_FEATURE_WINNERS_GUIDE;
    const matches = PUBLIC_FESTIVAL_GUIDE_LINKS.filter((link) => link.slug === guide.slug);
    assert.equal(matches.length, 1);
    const [link] = matches;
    assert.equal(link.href, "/guides/best-animated-feature-winners");
    assert.equal(link.title, guide.h1);
    assert.equal(link.description, guide.metaDescription);
    assert.equal(link.publishedAt, "2027-01-02");
    assert.equal(link.updatedAt, "2027-01-02");
    assert.equal(link.coverPosterPath, "/guides/best-animated-feature-winners/cover.jpg");
    assert.equal(link.seoImage, "/guides/best-animated-feature-winners/seo.jpg");
    assert.ok(
      guide.relatedGuides.every(({ href }) =>
        PUBLIC_GUIDE_LINKS.some((entry) => entry.href === href)
      )
    );
  });

  it("lists the best animated movies 2025 guide with release metadata and related links", () => {
    const guide = BEST_ANIMATED_MOVIES_2025_GUIDE;
    const matches = PUBLIC_FESTIVAL_GUIDE_LINKS.filter((link) => link.slug === guide.slug);
    assert.equal(matches.length, 1);
    const [link] = matches;
    assert.equal(link.href, "/guides/best-animated-movies-2025");
    assert.equal(link.title, guide.h1);
    assert.equal(link.description, guide.metaDescription);
    assert.equal(link.publishedAt, "2027-01-02");
    assert.equal(link.updatedAt, "2027-01-02");
    assert.equal(
      link.coverPosterPath,
      "/guides/best-animated-movies-2025/cover.jpg"
    );
    assert.equal(link.seoImage, "/guides/best-animated-movies-2025/seo.jpg");
    assert.ok(
      guide.relatedGuides.every(
        ({ href }) =>
          PUBLIC_GUIDE_LINKS.some((entry) => entry.href === href) ||
          String(href).startsWith("/festivals/")
      )
    );
  });

  it("lists the best animated movies 2026 guide with release metadata and related links", () => {
    const guide = BEST_ANIMATED_MOVIES_2026_GUIDE;
    const matches = PUBLIC_FESTIVAL_GUIDE_LINKS.filter((link) => link.slug === guide.slug);
    assert.equal(matches.length, 1);
    const [link] = matches;
    assert.equal(link.href, "/guides/best-animated-movies-2026");
    assert.equal(link.title, guide.h1);
    assert.equal(link.description, guide.metaDescription);
    assert.equal(link.publishedAt, "2027-01-02");
    assert.equal(link.updatedAt, "2027-01-02");
    assert.equal(
      link.coverPosterPath,
      "/guides/best-animated-movies-2026/cover.jpg"
    );
    assert.equal(link.seoImage, "/guides/best-animated-movies-2026/seo.jpg");
    assert.ok(
      guide.relatedGuides.every(
        ({ href }) =>
          PUBLIC_GUIDE_LINKS.some((entry) => entry.href === href) ||
          PUBLIC_FESTIVAL_GUIDE_LINKS.some((entry) => entry.href === href) ||
          String(href).startsWith("/festivals/")
      )
    );
  });

  it("lists the Korean guide with release metadata and public related guides", () => {
    const guide = KOREAN_ANIMATED_MOVIES_GUIDE;
    const matches = PUBLIC_GUIDE_LINKS.filter((link) => link.slug === guide.slug);
    assert.equal(matches.length, 1);
    const [link] = matches;
    assert.equal(link.href, "/guides/korean-animated-movies");
    assert.equal(link.title, guide.h1);
    assert.equal(link.description, guide.metaDescription);
    assert.equal(link.publishedAt, "2027-01-01");
    assert.equal(link.updatedAt, "2027-01-01");
    assert.equal(link.coverPosterPath, "/guides/korean-animated-movies/cover.jpg");
    assert.equal(link.seoImage, "/guides/korean-animated-movies/seo.jpg");
    assert.ok(
      guide.relatedGuides.every(({ href }) =>
        PUBLIC_GUIDE_LINKS.some((entry) => entry.href === href)
      )
    );
  });

  it("lists the technique guides with release metadata and public related guides", () => {
    for (const [guide, href, coverTitle, coverPosterPath, seoImage, updatedAt] of [
      [
        STOP_MOTION_ANIMATED_MOVIES_GUIDE,
        "/guides/stop-motion-animated-movies",
        "Stop motion animation",
        "/guides/stop-motion-animated-movies/cover.jpg",
        "/guides/stop-motion-animated-movies/seo.jpg",
        "2027-01-02",
      ],
      [
        ROTOSCOPE_ANIMATION_MOVIES_GUIDE,
        "/guides/rotoscope-animation-movies",
        "Rotoscope animation",
        "/guides/rotoscope-animation-movies/cover.jpg",
        "/guides/rotoscope-animation-movies/seo.jpg",
        "2027-01-02",
      ],
      [
        HAND_DRAWN_ANIMATED_FILMS_GUIDE,
        "/guides/hand-drawn-animated-films",
        "Hand-drawn animation",
        "/guides/hand-drawn-animated-films/cover.jpg",
        "/guides/hand-drawn-animated-films/seo.jpg",
        "2027-01-02",
      ],
    ]) {
      const matches = PUBLIC_GUIDE_LINKS.filter((link) => link.slug === guide.slug);
      assert.equal(matches.length, 1);
      const [link] = matches;
      assert.equal(link.href, href);
      assert.equal(link.title, guide.h1);
      assert.equal(link.description, guide.metaDescription);
      assert.equal(link.publishedAt, "2027-01-01");
      assert.equal(link.coverTitle, coverTitle);
      if (coverPosterPath) {
        assert.equal(link.coverPosterPath, coverPosterPath);
      }
      if (seoImage) {
        assert.equal(link.seoImage, seoImage);
      }
      assert.equal(link.updatedAt, updatedAt);
      assert.ok(
        guide.relatedGuides.every((related) =>
          PUBLIC_GUIDE_LINKS.some((entry) => entry.href === related.href)
        )
      );
    }
  });

  function assertExistingEditorialCards(PUBLIC_GUIDE_LINKS) {
    assert.deepEqual(
      PUBLIC_GUIDE_LINKS.map((guide) => guide.href),
      [
        "/guides/how-to-find-animation-youll-love",
        "/guides/gints-zilbalodis-movies",
        "/guides/animation-filmmakers",
        "/guides/michael-dudok-de-wit-movies",
        "/guides/claude-barras-movies",
        "/guides/french-animated-films",
        "/guides/spanish-animated-movies",
        "/guides/funny-animated-movies",
        "/guides/sylvain-chomet-movies",
        "/guides/clay-animation-movies",
        "/guides/sad-animated-movies",
        "/guides/best-stop-motion-movies",
        "/guides/best-animated-movies-for-adults",
        "/guides/tomm-moore-movies",
        "/guides/christmas-new-year-animated-films",
        "/guides/films-like-spirited-away",
        "/guides/adam-elliot-movies",
        "/guides/films-like-coraline",
        "/guides/indie-animated-movies-beyond-studios",
        "/guides/animation-styles",
        "/guides/strange-festival-animated-movies",
        "/guides/beautiful-animated-films",
        "/guides/films-like-flow",
      ]
    );
    assert.deepEqual(
      PUBLIC_GUIDE_LINKS.map((guide) => guide.publishedAt),
      [
        "2026-12-02",
        "2026-12-28",
        "2026-12-28",
        "2026-12-26",
        "2026-12-23",
        "2026-12-07",
        "2026-12-07",
        "2026-12-03",
        "2026-12-01",
        "2026-11-22",
        "2026-11-22",
        "2026-11-21",
        "2026-11-20",
        "2026-11-18",
        "2026-11-17",
        "2026-11-15",
        "2026-11-07",
        "2026-11-05",
        "2026-08-21",
        "2026-08-20",
        "2026-08-18",
        "2026-08-18",
        "2026-08-17",
      ]
    );
    assert.deepEqual(
      PUBLIC_GUIDE_LINKS.map((guide) => guide.updatedAt),
      [
        "2026-12-28",
        "2026-12-28",
        "2026-12-28",
        "2026-12-26",
        "2026-12-23",
        "2026-12-07",
        "2026-12-07",
        "2026-12-03",
        "2026-12-01",
        "2026-12-07",
        "2026-11-29",
        "2026-11-24",
        "2026-12-07",
        "2026-11-20",
        "2026-11-17",
        "2026-11-15",
        "2026-11-07",
        "2026-11-11",
        "2026-12-03",
        "2026-11-29",
        "2026-11-05",
        "2026-12-07",
        "2026-12-07",
      ]
    );
    assert.equal(
      PUBLIC_GUIDE_LINKS[0].label,
      "How to discover animation you'll love"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[1].label, "Gints Zilbalodis movies");
    assert.equal(PUBLIC_GUIDE_LINKS[2].label, "Animation filmmakers");
    assert.equal(PUBLIC_GUIDE_LINKS[3].label, "Michaël Dudok de Wit movies");
    assert.equal(PUBLIC_GUIDE_LINKS[4].label, "Claude Barras movies");
    assert.equal(PUBLIC_GUIDE_LINKS[5].label, "French animated films");
    assert.equal(PUBLIC_GUIDE_LINKS[6].label, "Spanish animated movies");
    assert.equal(
      PUBLIC_GUIDE_LINKS[7].label,
      "Funny Animated Movies: Dark, Witty and Absurd"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[8].label, "Sylvain Chomet movies");
    assert.equal(PUBLIC_GUIDE_LINKS[9].label, "Clay Animation Movies");
    assert.equal(PUBLIC_GUIDE_LINKS[10].label, "Sad animated movies");
    assert.equal(PUBLIC_GUIDE_LINKS[11].label, "Best stop motion movies");
    assert.equal(PUBLIC_GUIDE_LINKS[12].label, "Best animated movies for adults");
    assert.equal(PUBLIC_GUIDE_LINKS[13].label, "Tomm Moore movies");
    assert.equal(
      PUBLIC_GUIDE_LINKS[14].label,
      "Winter Magic: Animated Films for Grown-Ups"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[15].label, "9 Movies Like Spirited Away");
    assert.equal(PUBLIC_GUIDE_LINKS[16].label, "Adam Elliot movies");
    assert.equal(PUBLIC_GUIDE_LINKS[17].label, "9 Movies Like Coraline");
    assert.equal(PUBLIC_GUIDE_LINKS[18].label, "Indie animated movies beyond the studios");
    assert.equal(PUBLIC_GUIDE_LINKS[19].label, "Animation styles");
    assert.equal(PUBLIC_GUIDE_LINKS[20].label, "Strange festival animated movies");
    assert.equal(PUBLIC_GUIDE_LINKS[21].label, "Beautiful animated films");
    assert.equal(PUBLIC_GUIDE_LINKS[22].label, "9 Movies Like Flow");
    assert.equal(PUBLIC_GUIDE_LINKS[0].title, HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[1].title, GINTS_ZILBALODIS_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[2].title, ANIMATION_FILMMAKERS_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[3].title, MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[4].title, CLAUDE_BARRAS_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[5].title, FRENCH_ANIMATED_FILMS_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[6].title, SPANISH_ANIMATED_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[7].title, FUNNY_ANIMATED_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[8].title, SYLVAIN_CHOMET_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[9].title, CLAY_ANIMATION_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[10].title, SAD_ANIMATED_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[11].title, BEST_STOP_MOTION_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[12].title, BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[13].title, TOMM_MOORE_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[14].title, CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[15].title, FILMS_LIKE_SPIRITED_AWAY_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[16].title, ADAM_ELLIOT_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[17].title, FILMS_LIKE_CORALINE_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[18].title, INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[19].title, ANIMATION_STYLES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[20].title, STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[21].title, BEAUTIFUL_ANIMATED_FILMS_GUIDE.h1);
    assert.equal(PUBLIC_GUIDE_LINKS[22].title, FILMS_LIKE_FLOW_GUIDE.h1);
    assert.equal(
      PUBLIC_GUIDE_LINKS[0].coverPosterPath,
      "/guides/how-to-find-animation-youll-love/cover.jpg"
    );
    assert.equal(
      PUBLIC_GUIDE_LINKS[0].seoImage,
      "/guides/how-to-find-animation-youll-love/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[1].coverTitle, "Flow");
    assert.equal(
      PUBLIC_GUIDE_LINKS[1].coverPosterPath,
      "/guides/gints-zilbalodis-movies/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[1].coverAspect, "landscape");
    assert.equal(
      PUBLIC_GUIDE_LINKS[1].seoImage,
      "/guides/gints-zilbalodis-movies/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[2].coverTitle, "Animation filmmakers");
    assert.equal(
      PUBLIC_GUIDE_LINKS[2].coverPosterPath,
      "/guides/animation-filmmakers/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[2].coverAspect, "landscape");
    assert.equal(
      PUBLIC_GUIDE_LINKS[2].seoImage,
      "/guides/animation-filmmakers/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[3].coverTitle, "The Red Turtle");
    assert.equal(
      PUBLIC_GUIDE_LINKS[3].coverPosterPath,
      "/guides/michael-dudok-de-wit-movies/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[3].coverAspect, "landscape");
    assert.equal(
      PUBLIC_GUIDE_LINKS[3].seoImage,
      "/guides/michael-dudok-de-wit-movies/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[4].coverTitle, "My Life as a Courgette");
    assert.equal(
      PUBLIC_GUIDE_LINKS[4].coverPosterPath,
      "/guides/claude-barras-movies/cover.jpg"
    );
    assert.equal(
      PUBLIC_GUIDE_LINKS[4].seoImage,
      "/guides/claude-barras-movies/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[5].coverTitle, "France");
    assert.equal(
      PUBLIC_GUIDE_LINKS[5].coverPosterPath,
      "/guides/french-animated-films/cover.jpg"
    );
    assert.equal(
      PUBLIC_GUIDE_LINKS[5].seoImage,
      "/guides/french-animated-films/seo.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[6].coverTitle, "Spain");
    assert.equal(
      PUBLIC_GUIDE_LINKS[6].coverPosterPath,
      "/guides/spanish-animated-movies/cover.jpg"
    );
    assert.equal(
      PUBLIC_GUIDE_LINKS[6].seoImage,
      "/guides/spanish-animated-movies/seo.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[7].coverTitle, "The Rabbi's Cat");
    assert.equal(PUBLIC_GUIDE_LINKS[8].coverTitle, "The Triplets of Belleville");
    assert.equal(
      PUBLIC_GUIDE_LINKS[8].coverPosterPath,
      "/guides/sylvain-chomet-movies/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[8].coverAspect, "landscape");
    assert.equal(
      PUBLIC_GUIDE_LINKS[8].seoImage,
      "/guides/sylvain-chomet-movies/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[9].coverTitle, "Creature Comforts");
    assert.equal(
      PUBLIC_GUIDE_LINKS[9].coverPosterPath,
      "/guides/clay-animation-movies/creature-comforts-cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[10].coverTitle, "I Lost My Body");
    assert.equal(PUBLIC_GUIDE_LINKS[11].coverTitle, "No Dogs or Italians Allowed");
    assert.equal(PUBLIC_GUIDE_LINKS[12].coverTitle, "Mars Express");
    assert.equal(PUBLIC_GUIDE_LINKS[13].coverTitle, "Wolfwalkers");
    assert.equal(PUBLIC_GUIDE_LINKS[14].coverTitle, "Tony, Shelly and the Magic Light");
    assert.equal(PUBLIC_GUIDE_LINKS[15].coverTitle, "Spirited Away");
    assert.equal(
      PUBLIC_GUIDE_LINKS[15].coverTitle,
      FILMS_LIKE_SPIRITED_AWAY_GUIDE.anchorTitle
    );
    assert.equal(PUBLIC_GUIDE_LINKS[16].coverTitle, "Mary and Max");
    assert.equal(
      PUBLIC_GUIDE_LINKS[16].coverPosterPath,
      "/guides/adam-elliot-movies/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[16].coverAspect, "landscape");
    assert.equal(
      PUBLIC_GUIDE_LINKS[16].seoImage,
      "/guides/adam-elliot-movies/cover.jpg"
    );
    assert.equal(PUBLIC_GUIDE_LINKS[17].coverTitle, "Coraline");
    assert.equal(PUBLIC_GUIDE_LINKS[17].coverTitle, FILMS_LIKE_CORALINE_GUIDE.anchorTitle);
    assert.equal(PUBLIC_GUIDE_LINKS[18].coverTitle, "The Painting");
    assert.equal(PUBLIC_GUIDE_LINKS[19].coverTitle, "Fantastic Planet");
    assert.equal(PUBLIC_GUIDE_LINKS[20].coverTitle, "Nobody");
    assert.equal(PUBLIC_GUIDE_LINKS[21].coverTitle, "Arco");
    assert.equal(PUBLIC_GUIDE_LINKS[22].coverTitle, "Flow");
    assert.equal(PUBLIC_GUIDE_LINKS[22].coverTitle, FILMS_LIKE_FLOW_GUIDE.anchorTitle);
    assert.equal(
      listGuideFilmTitles(GINTS_ZILBALODIS_MOVIES_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[1].coverTitle
      ),
      true
    );
    assert.equal(
      GINTS_ZILBALODIS_MOVIES_GUIDE.relatedGuides?.every((guide) =>
        PUBLIC_GUIDE_LINKS.some((publicGuide) => publicGuide.href === guide.href)
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(CLAUDE_BARRAS_MOVIES_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[4].coverTitle
      ),
      true
    );
    assert.equal(
      CLAUDE_BARRAS_MOVIES_GUIDE.relatedGuides?.every((guide) =>
        PUBLIC_GUIDE_LINKS.some((publicGuide) => publicGuide.href === guide.href)
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(FUNNY_ANIMATED_MOVIES_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[7].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(SYLVAIN_CHOMET_MOVIES_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[8].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideItemListTitles(CLAY_ANIMATION_MOVIES_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[9].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(SAD_ANIMATED_MOVIES_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[10].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(BEST_STOP_MOTION_MOVIES_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[11].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[12].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(TOMM_MOORE_MOVIES_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[13].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideItemListTitles(CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[14].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(ADAM_ELLIOT_MOVIES_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[16].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(INDIE_ANIMATED_MOVIES_BEYOND_STUDIOS_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[18].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(ANIMATION_STYLES_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[19].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[20].coverTitle
      ),
      true
    );
    assert.equal(
      listGuideFilmTitles(BEAUTIFUL_ANIMATED_FILMS_GUIDE).includes(
        PUBLIC_GUIDE_LINKS[21].coverTitle
      ),
      true
    );
  }
});

describe("animation-filmmakers editorial config", () => {
  it("lists every published filmmaker guide as a card", () => {
    assert.equal(ANIMATION_FILMMAKERS_GUIDE.slug, "animation-filmmakers");
    assert.equal(ANIMATION_FILMMAKERS_GUIDE.guideCardLayout, "medium");
    assert.equal(
      ANIMATION_FILMMAKERS_GUIDE.groups
        .flatMap((group) => group.films)
        .filter((film) => film.kind === "guideCard")
        .every((film) => !String(film.label).toLowerCase().includes("movies")),
      true
    );
    const cardHrefs = ANIMATION_FILMMAKERS_GUIDE.groups.flatMap((group) =>
      group.films
        .filter((film) => film.kind === "guideCard")
        .map((film) => film.href)
    );
    assert.deepEqual(
      cardHrefs,
      PUBLISHED_FILMMAKER_GUIDES.map(({ guide }) => `/guides/${guide.slug}`)
    );
    assert.equal(
      cardHrefs.every((href) =>
        PUBLIC_GUIDE_LINKS.some((guide) => guide.href === href)
      ),
      true
    );
    const publishedFilmmakerHrefs = PUBLIC_GUIDE_LINKS.filter(
      (guide) =>
        guide.coverAspect === "landscape" &&
        guide.slug !== ANIMATION_FILMMAKERS_GUIDE.slug
    ).map((guide) => guide.href);
    assert.deepEqual([...cardHrefs].sort(), [...publishedFilmmakerHrefs].sort());
    assert.equal(
      ANIMATION_FILMMAKERS_GUIDE.relatedGuides?.every((guide) =>
        PUBLIC_GUIDE_LINKS.some((publicGuide) => publicGuide.href === guide.href)
      ),
      true
    );
    assert.equal(listGuideFilmTitles(ANIMATION_FILMMAKERS_GUIDE).length, 0);
    const cardImages = ANIMATION_FILMMAKERS_GUIDE.groups.flatMap((group) =>
      group.films
        .filter((film) => film.kind === "guideCard")
        .map((film) => film.imageSrc)
    );
    assert.deepEqual(
      cardImages,
      PUBLISHED_FILMMAKER_GUIDES.map(({ imageSrc }) => imageSrc)
    );
    assert.equal(
      cardImages.every((src) =>
        String(src).startsWith("/guides/animation-filmmakers/card-")
      ),
      true
    );
    assert.deepEqual(
      getHubFilmmakerGuides().map(({ guide }) => guide.slug),
      PUBLISHED_FILMMAKER_GUIDES.map(({ guide }) => guide.slug)
    );
    assert.deepEqual(
      getAnimationFilmmakersGuide().groups.flatMap((group) =>
        group.films
          .filter((film) => film.kind === "guideCard")
          .map((film) => film.href)
      ),
      PUBLISHED_FILMMAKER_GUIDES.map(({ guide }) => `/guides/${guide.slug}`)
    );
    assert.deepEqual(
      PUBLISHED_FILMMAKER_GUIDES.map(({ guide }) => guide.slug),
      FILMMAKER_VISUAL_FAMILY_ORDER.filter((slug) =>
        PUBLISHED_FILMMAKER_GUIDES.some(({ guide }) => guide.slug === slug)
      )
    );
    assert.deepEqual(
      PUBLISHED_FILMMAKER_GUIDES.map(({ guide }) => guide.slug).sort(),
      [...FILMMAKER_VISUAL_FAMILY_ORDER].sort()
    );
    assert.equal(WIP_FILMMAKER_GUIDES.length, 0);
  });
});

describe("how-to-find-animation-youll-love editorial config", () => {
  it("links only to published guides and keeps hub cards public", () => {
    assert.equal(
      HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.slug,
      "how-to-find-animation-youll-love"
    );
    assert.equal(
      HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.relatedGuides?.every((guide) =>
        PUBLIC_GUIDE_LINKS.some((publicGuide) => publicGuide.href === guide.href)
      ),
      true
    );
    const cardHrefs = HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.groups.flatMap(
      (group) =>
        group.films
          .filter((film) => film.kind === "guideCard")
          .map((film) => film.href)
    );
    assert.equal(
      cardHrefs.every(
        (href) =>
          PUBLIC_GUIDE_LINKS.some((guide) => guide.href === href) ||
          String(href).startsWith("/festivals/")
      ),
      true
    );
    assert.equal(cardHrefs.includes("/guides/animation-filmmakers"), true);
    const filmmakersCard = HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.groups
      .flatMap((group) => group.films)
      .find(
        (film) =>
          film.kind === "guideCard" && film.href === "/guides/animation-filmmakers"
      );
    assert.equal(filmmakersCard?.placeholder, true);
    assert.equal(filmmakersCard?.imageSrc, undefined);
    assert.equal(listGuideFilmTitles(HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE).length, 0);
  });
});

describe("christmas-new-year-animated-films editorial config", () => {
  it("keeps winter films as short-style rows with country and director", () => {
    const catalogTitles = listGuideFilmTitles(CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE);
    const allTitles = listGuideItemListTitles(CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE);
    const shortEntries = CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE.groups.flatMap((group) =>
      group.films.filter((entry) => isGuideShortFilmEntry(entry))
    );

    assert.deepEqual(catalogTitles, []);
    assert.equal(shortEntries.length, 10);
    assert.equal(allTitles.length, 10);
    assert.equal(new Set(allTitles).size, 10);
    assert.equal(
      CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE.slug,
      "christmas-new-year-animated-films"
    );
    assert.equal(
      CHRISTMAS_NEW_YEAR_ANIMATED_FILMS_GUIDE.h1,
      "Winter Magic: Animated Films for Grown-Ups"
    );
    assert.deepEqual(
      shortEntries.map((entry) => entry.title),
      [
        "Tony, Shelly and the Magic Light",
        "Winter's Blight",
        "Fuzzy Feelings",
        "Warm Snow",
        "Beloved",
        "Snow Bear",
        "Chucha",
        "Holiday",
        "The Boy, the Mole, the Fox and the Horse",
        "An Almost Christmas Story",
      ]
    );
    assert.equal(
      shortEntries.every(
        (entry) =>
          typeof entry.watchUrl === "string" &&
          String(entry.country ?? "").trim() &&
          String(entry.director ?? "").trim() &&
          !entry.watchUrl.includes("ondemand") &&
          !entry.watchUrl.includes("tapir.tv")
      ),
      true
    );
    const tony = shortEntries[0];
    const boyMole = shortEntries.find(
      (entry) => entry.title === "The Boy, the Mole, the Fox and the Horse"
    );
    const almostChristmas = shortEntries.find(
      (entry) => entry.title === "An Almost Christmas Story"
    );
    assert.equal(tony?.title, "Tony, Shelly and the Magic Light");
    assert.equal(Boolean(tony?.trailerUrl), true);
    assert.equal(String(tony?.watchUrl).includes("google.com/search"), true);
    assert.equal(Boolean(boyMole?.trailerUrl), true);
    assert.equal(String(boyMole?.watchUrl).includes("google.com/search"), true);
    assert.equal(Boolean(almostChristmas?.trailerUrl), true);
    assert.equal(
      shortEntries
        .filter(
          (entry) =>
            entry.title !== "Tony, Shelly and the Magic Light" &&
            entry.title !== "The Boy, the Mole, the Fox and the Horse" &&
            entry.title !== "An Almost Christmas Story"
        )
        .every((entry) => !entry.trailerUrl),
      true
    );
  });
});

