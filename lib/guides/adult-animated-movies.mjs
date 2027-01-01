/** @type {import("./resolve-guide-films.mjs").GuidePageContent} */
export const ADULT_ANIMATED_MOVIES_GUIDE = {
  slug: "adult-animated-movies",
  h1: "Adult Animated Movies",
  documentTitle: "Adult Animated Movies: Indie & Festival",
  metaDescription:
    "Discover adult animated movies from around the world: personal dramas, historical documentaries, psychological thrillers, sci-fi and dark comedies.",
  intro: [
    "Animation made for adults covers a wide range of genres, from personal dramas and historical documentaries to psychological thrillers, science fiction and dark comedies.",
    "This growing collection brings together animated films made primarily for adult audiences, with a focus on independent and international animation.",
  ],
  personalNote:
    "If one of these films stayed with you and you want another in the same mood, Resonale can help you find it. Rate a few titles you know, and it will suggest what to watch next.",
  cta: {
    href: "/",
    label: "Explore more animation in Resonale",
  },
  relatedGuides: [
    {
      href: "/guides/best-animated-movies-for-adults",
      label: "Best animated movies for adults",
    },
    {
      href: "/guides/strange-festival-animated-movies",
      label: "Strange festival animated movies",
    },
    {
      href: "/guides/sad-animated-movies",
      label: "Sad animated movies",
    },
    {
      href: "/guides/adam-elliot-movies",
      label: "Adam Elliot movies",
    },
  ],
  catalogFilter: {
    quickFilters: ["for-adults"],
    // The page promises every tagged film, including ones not streaming yet.
    includeWithoutWatch: true,
    sort: "year-desc",
  },
  groups: [],
};
