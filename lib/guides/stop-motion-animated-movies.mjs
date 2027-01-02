/** @type {import("./resolve-guide-films.mjs").GuidePageContent} */
export const STOP_MOTION_ANIMATED_MOVIES_GUIDE = {
  slug: "stop-motion-animated-movies",
  h1: "Stop Motion Animated Movies",
  documentTitle: "Stop Motion Animated Movies: Clay, Puppet & Model Films",
  metaDescription:
    "Explore stop motion animated movies from around the world: clay animation, puppet films and features that combine stop motion with other techniques.",
  intro: [
    "Stop motion animation is created by moving physical objects and photographing them frame by frame. Characters can be made from clay, silicone, fabric, paper or everyday objects.",
    "In 1910, Ladislas Starevich set out to film a fight between two stag beetles. When the insects stopped moving under the filming lights, he turned dead beetles into articulated puppets and recreated the fight frame by frame. This experiment became one of the earliest examples of puppet animation. Twenty years later, he completed The Tale of the Fox, one of the first puppet-animated feature films.",
    "This collection brings together stop motion animated movies from around the world, including clay animation, puppet animation and films that combine stop motion with other animation techniques.",
  ],
  personalNote:
    "If one of these handmade worlds stayed with you and you want something close to it in mood or storytelling, in any technique, Resonale can help you find the next one.",
  cta: {
    href: "/",
    label: "Explore more animation in Resonale",
  },
  relatedGuides: [
    {
      href: "/guides/best-stop-motion-movies",
      label: "Best stop motion movies",
    },
    {
      href: "/guides/clay-animation-movies",
      label: "Clay animation movies",
    },
    {
      href: "/guides/films-like-coraline",
      label: "9 Movies Like Coraline",
    },
    {
      href: "/guides/rotoscope-animation-movies",
      label: "Rotoscope animated movies",
    },
    {
      href: "/guides/animation-styles",
      label: "Animation styles",
    },
  ],
  catalogFilter: {
    techniques: ["stop-motion"],
    // The page promises every stop motion film, including ones not streaming yet.
    includeWithoutWatch: true,
    sort: "year-desc",
  },
  groups: [],
};