/** @type {import("./resolve-guide-films.mjs").GuidePageContent} */
export const HAND_DRAWN_ANIMATED_FILMS_GUIDE = {
  slug: "hand-drawn-animated-films",
  h1: "Hand-Drawn Animated Films",
  documentTitle: "Hand-Drawn Animated Films: Indie & Festival Features",
  metaDescription:
    "Explore hand-drawn animated films: indie and festival features from pencil animation to digital drawing, including Song of the Sea, Wolfwalkers, Persepolis and The Breadwinner.",
  intro: [
    "Hand-drawn animation creates movement through a sequence of drawings. Artists can work with pencil and paper, ink, paint or digital drawing tools.",
    "In 1908, French caricaturist Émile Cohl created Fantasmagorie, one of the earliest hand-drawn animated films. Its running time was less than two minutes, yet it required around 700 individual drawings.",
    "In 1915, American animator Earl Hurd patented a technique that allowed characters to be drawn on transparent sheets and placed over a fixed background. This became the foundation of traditional cel animation for much of the 20th century.",
    "This growing collection brings together independent and festival animated feature films that use hand-drawn animation, from traditional pencil drawings to modern digital techniques.",
  ],
  personalNote:
    "If one of these hand-drawn films stayed with you and you want something close to it in mood or storytelling, in any technique, Resonale can help you find the next one.",
  cta: {
    href: "/",
    label: "Explore more animation in Resonale",
  },
  relatedGuides: [
    {
      href: "/guides/animation-styles",
      label: "Animation styles",
    },
    {
      href: "/guides/tomm-moore-movies",
      label: "Tomm Moore movies",
    },
    {
      href: "/guides/french-animated-films",
      label: "French animated films",
    },
    {
      href: "/guides/beautiful-animated-films",
      label: "Beautiful animated films",
    },
  ],
  catalogFilter: {
    techniques: ["hand-drawn"],
    // The page promises every hand-drawn feature, including ones not streaming yet.
    includeWithoutWatch: true,
    sort: "year-desc",
  },
  groups: [],
};