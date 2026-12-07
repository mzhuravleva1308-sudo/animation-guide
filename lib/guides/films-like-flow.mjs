/**
 * @param {string} slug
 * @param {number} [count]
 * @returns {string[]}
 */
function flowStills(slug, count = 3) {
  return Array.from(
    { length: count },
    (_, index) => `/guides/films-like-flow/stills/${slug}-${index + 1}.jpg`
  );
}

/** @type {import("./resolve-guide-films.mjs").GuidePageContent} */
export const FILMS_LIKE_FLOW_GUIDE = {
  slug: "films-like-flow",
  h1: "9 Movies Like Flow",
  metaDescription:
    "Loved Flow (2024) for its quiet storytelling, emotional animal characters, or sense of adventure? Find more of what you loved in these 9 animated films.",
  anchorTitle: "Flow",
  collageUnderlay: {
    src: "/guides/films-like-flow/underlay.png",
    title: "Flow",
  },
  /** Shorter intro → keep collage + underlay smaller than Spirited Away. */
  collageSize: "compact",
  intro: [
    "What struck me most about Flow was how quiet it could be — how much wonder and emotion it created without ever raising its voice. The story feels adventurous and absorbing, but also unexpectedly tender — its animals feel vulnerable, close, and completely alive.",
    "If that’s what you loved too, these nine films like Flow are a good place to go next. From indie and festival animation to distinctive auteur films, they share its quiet storytelling, emotional animal characters, and gentle sense of adventure through strange, beautiful worlds.",
  ],
  personalNote:
    "If films like Flow feel surprisingly hard to come across, I know the feeling. That’s why I built Resonale: to collect independent and festival animation that is a little harder to find — and make it easier to discover what to watch next.",
  cta: {
    href: "/",
    label: "Explore more animation in Resonale",
  },
  relatedGuides: [
    {
      href: "/guides/films-like-spirited-away",
      label: "9 Movies Like Spirited Away",
    },
    {
      href: "/guides/films-like-coraline",
      label: "9 Movies Like Coraline",
    },
    {
      href: "/guides/beautiful-animated-films",
      label: "Beautiful animated films",
    },
    {
      href: "/guides/indie-animated-movies-beyond-studios",
      label: "Indie animated movies beyond the studios",
    },
  ],
  groups: [
    {
      heading: "If you loved how quiet it felt",
      description:
        "These films make space for silence. They linger on weather, faces, and ordinary moments, trusting you to notice what the characters cannot quite put into words.",
      films: [
        {
          title: "A Boat in the Garden",
          note: "The adventure begins long before anyone sets sail. Much like Flow, it finds wonder in waiting, watching, and sensing that something bigger lies ahead.",
          stills: flowStills("a-boat-in-the-garden"),
        },
        {
          title: "Miss Hokusai",
          note: "Unlike Flow, this is a story full of people, conversations, and everyday life. But both films find beauty in small, easily overlooked moments — a passing season, a familiar street, a quiet moment between characters.",
          stills: flowStills("miss-hokusai"),
        },
        {
          title: "Louise by the Shore",
          note: "Like Flow, it trusts quiet more than explanation. Louise spends a winter alone by the sea, and the stillness itself becomes the journey — weather, memory, and a world that asks nothing of her.",
          stills: flowStills("louise-by-the-shore"),
        },
      ],
    },
    {
      heading: "If you wanted to keep travelling",
      description:
        "Part of the pleasure of Flow is simply moving through its world and seeing what comes next. These films have that same sense of discovery: new places, changing landscapes, small dangers, and the feeling that the journey itself matters as much as the destination.",
      films: [
        {
          title: "Sirocco and the Kingdom of the Winds",
          note: "If Flow made you want to keep exploring, Sirocco offers that pleasure in a more playful form. Its world seems to have endless surprises, and getting lost in it is half the fun.",
          stills: flowStills("sirocco-and-the-kingdom-of-the-winds"),
        },
        {
          title: "Long Way North",
          note: "Here, the destination is known from the beginning. What makes it rewarding for a Flow admirer is everything that happens along the way: learning to navigate uncertainty, rely on others, and keep moving.",
          stills: flowStills("long-way-north"),
        },
        {
          title: "Boy and the World",
          note: "Like Flow, it tells much of its story through images, music, and movement rather than dialogue. But behind the colourful landscapes lies a much sharper story about the world humans have built.",
          stills: flowStills("boy-and-the-world"),
        },
      ],
    },
    {
      heading: "If the animals felt like people",
      description:
        "These animals are characters rather than sidekicks. They feel fear, form attachments, and make choices of their own. Whether they speak or stay silent, their inner lives matter as much as anyone else's.",
      films: [
        {
          title: "Birdboy: The Forgotten Children",
          note: "The world is crueler, and its creatures are far less innocent. But beneath the darkness is a similar concern with how fragile beings find trust, companionship, and reasons to keep going.",
          stills: flowStills("birdboy-the-forgotten-children"),
        },
        {
          title: "Marona's Fantastic Tale",
          note: "Flow asks us to understand its animals without words. Marona does the opposite: she gives a dog a voice, and lets us discover how differently she sees the humans around her.",
          stills: flowStills("maronas-fantastic-tale"),
        },
        {
          title: "Padak",
          note: "In Flow, danger comes largely from a changing natural world. Padak makes the threat deliberately human, turning an animal's fight for survival into something much more uncomfortable.",
          stills: flowStills("padak"),
        },
      ],
    },
  ],
};
