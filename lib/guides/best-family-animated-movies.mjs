/**
 * @param {string} slug
 * @param {number} [count]
 * @returns {string[]}
 */
function familyStills(slug, count = 3) {
  return Array.from(
    { length: count },
    (_, index) =>
      `/guides/best-family-animated-movies/stills/${slug}-${index + 1}.jpg`
  );
}

/** @type {import("./resolve-guide-films.mjs").GuidePageContent} */
export const BEST_FAMILY_ANIMATED_MOVIES_GUIDE = {
  slug: "best-family-animated-movies",
  h1: "Best Family Animated Movies That Adults Will Love Too",
  documentTitle:
    "Best Family Animated Movies That Adults Will Love Too",
  metaDescription:
    "Best family animated movies for parents and kids: distinctive indie and festival animation grouped by age — films worth watching together.",
  intro: [
    "Most “best family animated movies” lists end up with the same studio titles you already know by heart. This one is for parents who want something the whole family can share — and that adults will actually want to rewatch.",
    "The films below come from independent studios and festival animation. They are grouped by age so you can pick a night that fits your household: gentler stories for the youngest, richer adventures from five, and films with a little more depth from seven.",
  ],
  personalNote:
    "If family movie night still defaults to the same handful of studio titles, I know the feeling. Resonale helps you find distinctive animated films that match your taste — including ones worth watching with your kids.",
  hideFilmCardFestivalBadges: true,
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
      href: "/guides/tomm-moore-movies",
      label: "Tomm Moore movies",
    },
    {
      href: "/guides/beautiful-animated-films",
      label: "Beautiful animated films",
    },
    {
      href: "/guides/funny-animated-movies",
      label: "Funny animated movies",
    },
    {
      href: "/guides/indie-animated-movies-beyond-studios",
      label: "Indie animated movies beyond the studios",
    },
    {
      href: "/guides/how-to-find-animation-youll-love",
      label: "How to discover animation you'll love",
    },
  ],
  groups: [
    {
      heading: "Ages 3+",
      description:
        "Gentle stories with clear emotions, soft humour, and worlds that feel safe to sit inside. These are the easiest shared watches for preschoolers — and still warm enough for tired parents.",
      films: [
        {
          title: "Ernest & Celestine",
          note: "Ages 3+. A bear and a mouse become friends in a world that insists they should stay apart. The watercolour look is soft and inviting, the stakes stay small, and the film trusts kindness without turning sugary. Parents tend to notice the quiet satire of prejudice; younger kids simply follow two outsiders who invent their own family.",
          awards:
            "César for Best Animated Film (2014) · European Film Award for Best Animated Feature (2013) · Magritte Award for Best Film (2014) · Academy Award nomination for Best Animated Feature (2014)",
          stills: familyStills("ernest-and-celestine"),
        },
        {
          title: "The Big Bad Fox and Other Tales",
          note: "Ages 3+. A fox who is terrible at being frightening, chickens with opinions, and a countryside full of small disasters. The humour is physical and silly rather than sharp, which makes it an easy early watch — while adults enjoy how often the “villain” fails at his own plans.",
          awards: "Cristal for a Feature Film, Annecy (2017)",
          stills: familyStills("the-big-bad-fox-and-other-tales"),
        },
        {
          title: "My Father's Dragon",
          note: "Ages 3+. Nora Twomey’s Cartoon Saloon adventure follows a boy who sails to a mysterious island to help a dragon. The dangers are framed for younger viewers, the colours stay bright, and the story keeps returning to courage, friendship, and asking for help.",
          stills: familyStills("my-fathers-dragon"),
        },
        {
          title: "Okko's Inn",
          note: "Ages 3+. After a sudden loss, a young girl helps run a traditional inn with her grandmother — and a handful of gentle spirits. The film treats grief with unusual lightness for children: soft humour, everyday chores, and a world where caring for guests becomes a way to heal.",
          stills: familyStills("okkos-inn"),
        },
        {
          title: "Tales from the Magic Garden",
          note: "Ages 3+. Three children spend the night at their grandpa’s house after losing their grandma — the family’s storyteller. To fill the silence, they invent their own tales. This puppet feature keeps the tone gentle and playful, while adults feel how storytelling becomes a way to stay close when someone is missing.",
          awards:
            "Czech Lion for Best Animated Film (2026) · Vesna for Best Animated Film, Slovene Film Festival (2025) · Sun in a Net for Best Animated Feature (2026)",
          stills: familyStills("tales-from-the-magic-garden"),
        },
      ],
    },
    {
      heading: "Ages 5+",
      description:
        "A little more adventure, longer journeys, and stories that still stay watchable for younger kids. These are good middle-ground picks when the room mixes ages — and when parents want craft and feeling alongside the plot.",
      films: [
        {
          title: "Zarafa",
          note: "Ages 5+. Inspired by the true journey of the first giraffe brought to France, this hand-drawn adventure follows a boy, a baby giraffe, and a desert prince across Africa and Europe. Younger viewers stay with the friendship and the hot-air balloon; adults get a sharper look at colonialism and royal vanity along the way.",
          stills: familyStills("zarafa"),
        },
        {
          title: "The Bears' Famous Invasion of Sicily",
          note: "Ages 5+. Lorenzo Mattotti adapts Dino Buzzati’s fable about bears who leave the mountains after the king’s son is taken by hunters. The graphic shapes and bold colour make it feel like a moving illustration, while the story quietly asks what happens when wildness tries to live among people.",
          stills: familyStills("the-bears-famous-invasion-of-sicily"),
        },
        {
          title: "Kensuke's Kingdom",
          note: "Ages 5+. A boy and his dog wash ashore on a remote island and meet a secretive Japanese man living alone. Based on Michael Morpurgo’s novel, the film is patient with nature, companionship, and responsibility — the kind of adventure parents often enjoy as much as children.",
          stills: familyStills("kensukes-kingdom"),
        },
        {
          title: "Mary Anning",
          note: "Ages 5+. Marcel Barelli’s film follows twelve-year-old Mary as she searches the cliffs for fossils after her father’s death. It is calm, curious, and rooted in a real life: a girl who helped invent palaeontology while adults tried to keep science as a gentlemen’s club.",
          stills: familyStills("mary-anning"),
        },
        {
          title: "The Imaginary",
          note: "Ages 5+. Studio Ponoc’s story of an imaginary friend left behind mixes wonder with a thread of grief. Younger viewers follow the make-believe world; adults tend to feel the quieter question underneath — what happens to the companions children invent when childhood moves on.",
          stills: familyStills("the-imaginary"),
        },
      ],
    },
    {
      heading: "Ages 7+",
      description:
        "Richer folklore, sharper emotion, and stories that reward a second viewing. From about nine or ten, finding watchable animation is rarely the hard part — these are the ones parents still choose for themselves.",
      films: [
        {
          title: "Little Nicholas: Happy as Can Be",
          note: "Ages 7+. Jean-Jacques Sempé and René Goscinny bring a mischievous schoolboy to life, then find themselves questioned by their own creation. Kids get schoolyard pranks and toast-loving friends; adults get a tender portrait of two artists, friendship, and childhoods they never quite had.",
          awards: "Cristal for a Feature Film, Annecy (2022)",
          stills: familyStills("little-nicholas-happy-as-can-be"),
        },
        {
          title: "Song of the Sea",
          note: "Ages 7+. Tomm Moore’s selkie story follows a brother and his mute sister through Irish folklore, grief, and the pull between the human world and the sea. The visuals are intricate without becoming cold, and parents often feel the adult characters’ loneliness as strongly as the children’s adventure.",
          awards:
            "Annie Award for Best Animated Feature (2015) · Grand Prize, Tokyo Anime Award Festival (2015) · Irish Film & Television Award for Best Animation (2015)",
          stills: familyStills("song-of-the-sea"),
        },
        {
          title: "The Secret of Kells",
          note: "Ages 7+. A boy inside a monastery wall meets a forest fairy while helping finish an illuminated book as Viking raids threaten. Geometric Celtic design fills every frame; the story is about protecting beauty and curiosity when fear wants everything locked away.",
          awards:
            "Cristal for a Feature Film, Annecy (2009) · Irish Film and Television Award for Best Animation (2010) · Best Children’s Film, BFI London Film Festival (2009)",
          stills: familyStills("the-secret-of-kells"),
        },
        {
          title: "Mirai",
          note: "Ages 7+. Mamoru Hosoda turns a toddler’s jealousy of a new baby sister into a time-bending family story. Younger kids recognise the tantrums; parents recognise themselves — the exhausted negotiations, the love that arrives awkwardly, and the long chain of family that holds a child up.",
          awards: "AGF Animation of the Year, Tokyo Anime Award Festival (2019)",
          stills: familyStills("mirai"),
        },
      ],
    },
  ],
};
