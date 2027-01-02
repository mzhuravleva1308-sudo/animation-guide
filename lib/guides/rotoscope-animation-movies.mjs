/** @type {import("./resolve-guide-films.mjs").GuidePageContent} */
export const ROTOSCOPE_ANIMATION_MOVIES_GUIDE = {
  slug: "rotoscope-animation-movies",
  h1: "Rotoscope Animated Movies",
  documentTitle: "Rotoscope Animated Movies: Films Traced from Live Action",
  metaDescription:
    "Explore rotoscope animated movies: Waking Life, Loving Vincent, A Scanner Darkly, The Peasants, Tehran Taboo, Alois Nebel and more films drawn from live action.",
  intro: [
    "Rotoscoping is an animation technique in which artists trace or redraw live-action footage frame by frame. It allows them to capture subtle facial expressions, body language and movements that can be difficult to recreate from scratch.",
    "In 1915, Max Fleischer set out to improve the jerky movements of early animated films. He built a device that projected individual film frames onto a drawing surface, allowing animators to trace a real performance. For one of his first experiments, he filmed his brother Dave dressed as a clown. Producing just one minute of animation took a year.",
    "Originally developed to make animation more realistic, rotoscoping has since become a means of artistic experimentation, from the constantly shifting digital imagery of Waking Life (2001) to the hand-painted oil animation of Loving Vincent (2017).",
    "This collection brings together animated feature films that use rotoscoping as their primary technique or combine it with other animation methods.",
  ],
  personalNote:
    "If one of these films stayed with you and you want something close to it in mood or storytelling, in any technique, Resonale can help you find the next one.",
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
      href: "/guides/stop-motion-animated-movies",
      label: "Stop motion animated movies",
    },
    {
      href: "/guides/adult-animated-movies",
      label: "Adult animated movies",
    },
    {
      href: "/guides/strange-festival-animated-movies",
      label: "Strange festival animated movies",
    },
  ],
  catalogFilter: {
    techniques: ["rotoscope"],
    // The page promises every rotoscoped film, including ones not streaming yet.
    includeWithoutWatch: true,
    sort: "year-desc",
  },
  groups: [],
};