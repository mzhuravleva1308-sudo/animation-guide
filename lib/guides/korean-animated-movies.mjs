/** @type {import("./resolve-guide-films.mjs").GuidePageContent} */
export const KOREAN_ANIMATED_MOVIES_GUIDE = {
  slug: "korean-animated-movies",
  h1: "Korean Animated Movies",
  documentTitle: "Korean Animated Movies: Indie & Festival Films",
  metaDescription:
    "Explore Korean animated movies beyond the mainstream: Seoul Station, The King of Pigs, Padak, The Square and more indie and festival films from South Korea.",
  intro: [
    "South Korea released its first animated feature, A Story of Hong Gil-dong, in 1967. For decades, the country was a major animation production hub, working on international series such as The Simpsons while producing relatively few features of its own.",
    "Korean animated cinema gained international recognition in the early 2000s, when My Beautiful Girl, Mari (2002) and Oseam (2004) won the top prize at Annecy.",
    "This growing collection focuses on independent and festival animated feature films from South Korea.",
  ],
  personalNote:
    "If one of these Korean films stayed with you and you want something close to it in mood or storytelling, from any country, Resonale can help you find the next one.",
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
      href: "/guides/sad-animated-movies",
      label: "Sad animated movies",
    },
    {
      href: "/guides/strange-festival-animated-movies",
      label: "Strange festival animated movies",
    },
    {
      href: "/guides/films-like-flow",
      label: "Movies like Flow",
    },
  ],
  catalogFilter: {
    countries: ["South Korea"],
    // Small national selection: keep festival titles that are not streaming yet.
    includeWithoutWatch: true,
    sort: "year-desc",
  },
  groups: [],
};
