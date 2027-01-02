import { ADAM_ELLIOT_MOVIES_GUIDE } from "./adam-elliot-movies.mjs";
import { CLAUDE_BARRAS_MOVIES_GUIDE } from "./claude-barras-movies.mjs";
import { GINTS_ZILBALODIS_MOVIES_GUIDE } from "./gints-zilbalodis-movies.mjs";
import { MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE } from "./michael-dudok-de-wit-movies.mjs";
import { NICK_PARK_MOVIES_GUIDE } from "./nick-park-movies.mjs";
import { SYLVAIN_CHOMET_MOVIES_GUIDE } from "./sylvain-chomet-movies.mjs";
import { TOMM_MOORE_MOVIES_GUIDE } from "./tomm-moore-movies.mjs";

/**
 * Hub cards are grouped by visual families row-by-row so neighboring cards
 * feel harmonious in the 3-column grid.
 */
export const FILMMAKER_VISUAL_FAMILY_ORDER = [
  "michael-dudok-de-wit-movies",
  "adam-elliot-movies",
  "claude-barras-movies",
  "nick-park-movies",
  "sylvain-chomet-movies",
  "gints-zilbalodis-movies",
  "tomm-moore-movies",
];

/**
 * @param {{ guide: { slug: string } }[]} filmmakers
 */
function sortFilmmakersByVisualFamily(filmmakers) {
  const rank = new Map(
    FILMMAKER_VISUAL_FAMILY_ORDER.map((slug, index) => [slug, index])
  );
  return [...filmmakers].sort((left, right) => {
    const leftRank = rank.get(left.guide.slug) ?? Number.MAX_SAFE_INTEGER;
    const rightRank = rank.get(right.guide.slug) ?? Number.MAX_SAFE_INTEGER;
    return leftRank - rightRank;
  });
}

/**
 * Published animation filmmaker guides, ordered by visual family.
 * Keep this list in sync when a director article moves from WIP to public.
 *
 * @type {{
 *   guide: { slug: string, h1: string },
 *   label: string,
 *   cardLabel: string,
 *   blurb: string,
 *   imageSrc: string,
 *   imageAlt: string,
 * }[]}
 */
export const PUBLISHED_FILMMAKER_GUIDES = sortFilmmakersByVisualFamily([
  {
    guide: GINTS_ZILBALODIS_MOVIES_GUIDE,
    label: "Gints Zilbalodis movies",
    cardLabel: "Gints Zilbalodis",
    blurb: "Quiet worlds, a lone traveller, and films made almost entirely by one person.",
    imageSrc: "/guides/animation-filmmakers/card-zilbalodis.jpg",
    imageAlt:
      "Gints Zilbalodis with stills from Flow",
  },
  {
    guide: MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE,
    label: "Michaël Dudok de Wit movies",
    cardLabel: "Michaël Dudok de Wit",
    blurb: "Wordless stories, patience, and a late first feature.",
    imageSrc: "/guides/animation-filmmakers/card-dudok.jpg",
    imageAlt:
      "Michaël Dudok de Wit with stills from The Red Turtle",
  },
  {
    guide: CLAUDE_BARRAS_MOVIES_GUIDE,
    label: "Claude Barras movies",
    cardLabel: "Claude Barras",
    blurb: "Stop-motion childhoods, social questions, handmade faces.",
    imageSrc: "/guides/animation-filmmakers/card-barras.jpg",
    imageAlt:
      "Claude Barras with stills from My Life as a Courgette",
  },
  {
    guide: SYLVAIN_CHOMET_MOVIES_GUIDE,
    label: "Sylvain Chomet movies",
    cardLabel: "Sylvain Chomet",
    blurb: "Elastic caricature, nearly silent comedy, drawn tenderness.",
    imageSrc: "/guides/animation-filmmakers/card-chomet.jpg",
    imageAlt:
      "Sylvain Chomet with stills from The Triplets of Belleville",
  },
  {
    guide: TOMM_MOORE_MOVIES_GUIDE,
    label: "Tomm Moore movies",
    cardLabel: "Tomm Moore",
    blurb: "Hand-drawn Irish folklore — spirals, flat colour, manuscripts in motion.",
    imageSrc: "/guides/animation-filmmakers/card-tomm.jpg",
    imageAlt:
      "Tomm Moore with stills from Wolfwalkers",
  },
  {
    guide: ADAM_ELLIOT_MOVIES_GUIDE,
    label: "Adam Elliot movies",
    cardLabel: "Adam Elliot",
    blurb: "Clayographies of awkward adult life, fingerprints left visible.",
    imageSrc: "/guides/animation-filmmakers/card-adam.jpg",
    imageAlt:
      "Adam Elliot with stills from Mary and Max",
  },
  {
    guide: NICK_PARK_MOVIES_GUIDE,
    label: "Nick Park movies",
    cardLabel: "Nick Park",
    blurb: "Wallace & Gromit, Aardman clay, dry comic timing.",
    imageSrc: "/guides/animation-filmmakers/card-park.jpg",
    imageAlt:
      "Nick Park with stills from Wallace & Gromit: The Curse of the Were-Rabbit",
  },
]);

/**
 * Draft filmmaker guides. Shown on the hub only in development, like /guides WIP cards.
 *
 * @type {typeof PUBLISHED_FILMMAKER_GUIDES}
 */
export const WIP_FILMMAKER_GUIDES = [];

/**
 * Hub cards: published filmmakers, plus draft author pages in development.
 *
 * @returns {typeof PUBLISHED_FILMMAKER_GUIDES}
 */
export function getHubFilmmakerGuides() {
  if (process.env.NODE_ENV === "development") {
    return sortFilmmakersByVisualFamily([
      ...PUBLISHED_FILMMAKER_GUIDES,
      ...WIP_FILMMAKER_GUIDES,
    ]);
  }
  return PUBLISHED_FILMMAKER_GUIDES;
}

/**
 * @param {typeof PUBLISHED_FILMMAKER_GUIDES} filmmakers
 */
function filmmakerGuideCards(filmmakers) {
  return filmmakers.map(({ guide, cardLabel, blurb, imageSrc, imageAlt }) => ({
    kind: "guideCard",
    href: `/guides/${guide.slug}`,
    label: cardLabel,
    blurb,
    imageSrc,
    imageAlt,
  }));
}

/**
 * Hub: published animation filmmaker guides.
 * Production and tests keep this published-only list.
 *
 * @type {import("./resolve-guide-films.mjs").GuidePageContent}
 */
export const ANIMATION_FILMMAKERS_GUIDE = {
  slug: "animation-filmmakers",
  guideCardLayout: "medium",
  h1: "Animation Filmmakers",
  documentTitle: "Animation Filmmakers: Directors and Their Films",
  metaDescription:
    "Guides to animation filmmakers and the films they made — shorts, features, and the stories behind how those films were made.",
  intro: [
    "Each guide here stays with one animation filmmaker: the films, the making of them, and the questions that keep returning from one work to the next.",
    "Watching several films by the same director is a way of getting to know another person’s imagination over time.",
  ],
  personalNote: "",
  cta: {
    href: "/",
    label: "Find your next film",
  },
  relatedGuides: [
    {
      href: "/guides/how-to-find-animation-youll-love",
      label: "How to discover animation you'll love",
    },
    ...PUBLISHED_FILMMAKER_GUIDES.map(({ guide, label }) => ({
      href: `/guides/${guide.slug}`,
      label,
    })),
  ],
  groups: [
    {
      heading: "",
      films: filmmakerGuideCards(PUBLISHED_FILMMAKER_GUIDES),
    },
  ],
};

/**
 * Hub page content. Development includes draft author cards.
 *
 * @returns {typeof ANIMATION_FILMMAKERS_GUIDE}
 */
export function getAnimationFilmmakersGuide() {
  const filmmakers = getHubFilmmakerGuides();
  if (
    filmmakers.length === PUBLISHED_FILMMAKER_GUIDES.length &&
    filmmakers.every(
      (entry, index) => entry === PUBLISHED_FILMMAKER_GUIDES[index]
    )
  ) {
    return ANIMATION_FILMMAKERS_GUIDE;
  }
  return {
    ...ANIMATION_FILMMAKERS_GUIDE,
    groups: [
      {
        heading: "",
        films: filmmakerGuideCards(filmmakers),
      },
    ],
  };
}
