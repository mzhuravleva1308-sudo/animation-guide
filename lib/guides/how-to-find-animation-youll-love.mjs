/**
 * Hub guide: discovery methods mapped to existing public guides.
 * Body uses guideCard stills (not posters) — one visualization → one article.
 *
 * @type {import("./resolve-guide-films.mjs").GuidePageContent}
 */
export const HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE = {
  slug: "how-to-find-animation-youll-love",
  h1: "How to Discover Animated Movies You’ll Actually Love",
  documentTitle: "How to Discover Animated Movies You’ll Actually Love",
  metaDescription:
    "Discover animated movies through the films you love, distinctive visual styles, filmmakers, moods, and animation festivals. Find what speaks to you.",
  intro: [
    "Two people can love the same animated film for entirely different reasons. One remembers the story, another remembers the colours, and someone else cannot quite explain why it stayed with them.",
    "What draws us to a film can tell us a lot about what to watch next.",
  ],
  discoveryHero: {
    deck: [
      "Two people can love the same animated film for entirely different reasons. One remembers the story, another remembers the colours, and someone else cannot quite explain why it stayed with them.",
      "What draws us to a film can tell us a lot about what to watch next.",
    ],
    doors: [
      {
        label: "A film I loved",
        href: "#start-with-one-film-you-already-love",
        imageSrc: "/guides/how-to-find-animation-youll-love/door-film.jpg",
        imageAlt: "A film reel on a desk — frames from a film you loved",
      },
      {
        label: "A visual style",
        href: "#follow-the-look-and-the-material",
        imageSrc: "/guides/how-to-find-animation-youll-love/door-style.jpg",
        imageAlt: "Three animation styles layered — paint, clay, and sketch",
      },
      {
        label: "A filmmaker",
        href: "#stay-with-one-filmmaker",
        imageSrc: "/guides/how-to-find-animation-youll-love/door-filmmaker.jpg",
        imageAlt: "A director’s chair, lamp, and storyboard wall",
      },
      {
        label: "A mood or theme",
        href: "#follow-a-feeling",
        imageSrc: "/guides/how-to-find-animation-youll-love/door-mood.jpg",
        imageAlt: "Three moods layered — bright field, strange industry, quiet rain",
      },
      {
        label: "Festivals",
        href: "#explore-animation-festivals",
        imageSrc: "/guides/how-to-find-animation-youll-love/door-festivals.jpg",
        imageAlt: "An outdoor festival screening under string lights",
      },
      {
        label: "A curated list",
        href: "#browse-a-curated-list",
        imageSrc: "/guides/how-to-find-animation-youll-love/door-curated.jpg",
        imageAlt: "An open door onto a bright landscape — a curated way in",
      },
    ],
  },
  personalNote: "",
  cta: {
    href: "/",
    label: "Find your next film",
  },
  discoveryPromo: {
    eyebrow: "Discover with Resonale",
    heading: "Your next favorite film is out there.",
    body: "We all love animation for different reasons. Resonale helps you explore your own taste — through the visual worlds, stories, and animation techniques you're drawn to.\n\nRate the films you've loved and discover independent and festival animation that speaks to you.",
    ctaHref: "/",
    ctaLabel: "Find your next film",
    imageSrc: "/guides/how-to-find-animation-youll-love/discover-cta-art.png",
    imageAlt:
      "Painterly paths of film stills flowing into Visual, Story, and Material — how Resonale reads taste",
  },
  relatedGuides: [
    {
      href: "/guides/films-like-flow",
      label: "9 Movies Like Flow",
    },
    {
      href: "/guides/films-like-spirited-away",
      label: "9 Movies Like Spirited Away",
    },
    {
      href: "/guides/films-like-coraline",
      label: "9 Movies Like Coraline",
    },
    {
      href: "/guides/animation-styles",
      label: "Animation styles",
    },
    {
      href: "/guides/best-stop-motion-movies",
      label: "Best stop motion movies",
    },
    {
      href: "/guides/clay-animation-movies",
      label: "Clay Animation Movies",
    },
    {
      href: "/guides/beautiful-animated-films",
      label: "Beautiful animated films",
    },
    {
      href: "/guides/adam-elliot-movies",
      label: "Adam Elliot movies",
    },
    {
      href: "/guides/tomm-moore-movies",
      label: "Tomm Moore movies",
    },
    {
      href: "/guides/sylvain-chomet-movies",
      label: "Sylvain Chomet movies",
    },
    {
      href: "/guides/animation-filmmakers",
      label: "Animation filmmakers",
    },
    {
      href: "/guides/sad-animated-movies",
      label: "Sad animated movies",
    },
    {
      href: "/guides/funny-animated-movies",
      label: "Funny Animated Movies: Dark, Witty and Absurd",
    },
    {
      href: "/guides/best-animated-movies-for-adults",
      label: "Best animated movies for adults",
    },
    {
      href: "/guides/christmas-new-year-animated-films",
      label: "Winter Magic: Animated Films for Grown-Ups",
    },
    {
      href: "/guides/strange-festival-animated-movies",
      label: "Strange festival animated movies",
    },
    {
      href: "/guides/indie-animated-movies-beyond-studios",
      label: "Indie animated movies beyond the studios",
    },
  ],
  groups: [
    {
      heading: "Start with one film you already love",
      description:
        "Finding a film like your favourite doesn't necessarily mean finding a similar story. You might love a film about a cat for the same reason you love a film about a lonely old man. The connection may lie in how the story is told, how silence is used, or how the world feels.\n\nThe interesting part is figuring out what that connection is.",
      films: [
        {
          kind: "guideCard",
          href: "/guides/films-like-flow",
          label: "Films like Flow",
          blurb: "Quiet worlds, vulnerable animals, gentle adventure.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-flow.jpg",
          imageAlt: "Flow — a black cat on a sailboat through a flooded city",
        },
        {
          kind: "guideCard",
          href: "/guides/films-like-spirited-away",
          label: "Films like Spirited Away",
          blurb: "Threshold worlds, spirit logic, and mythic coming-of-age.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-spirited.jpg",
          imageAlt: "Spirited Away — a spirit-world landscape at dusk",
        },
        {
          kind: "guideCard",
          href: "/guides/films-like-coraline",
          label: "Films like Coraline",
          blurb: "Other houses, wrong-perfect worlds, handmade dread.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-coraline.jpg",
          imageAlt: "Coraline — a grey hill overlooking the Pink Palace with the black cat",
        },
      ],
    },
    {
      heading: "Follow the look and the material",
      description:
        "In animation, even the material can be part of the storytelling. A fingerprint left in clay, a visible pencil line, or the grain of a wooden puppet can change how close we feel to a character.\n\nSometimes discovering a new animation technique is almost like discovering a new genre of cinema.",
      films: [
        {
          kind: "guideCard",
          href: "/guides/animation-styles",
          label: "Animation styles",
          blurb: "From hand-drawn worlds to experimental techniques.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-styles.jpg",
          imageAlt: "Three animation styles — painted, clay, and hand-drawn",
        },
        {
          kind: "guideCard",
          href: "/guides/best-stop-motion-movies",
          label: "Stop-motion worlds",
          blurb: "Handmade characters, tactile worlds, and imperfect textures.",
          imageSrc:
            "/guides/how-to-find-animation-youll-love/card-stop-motion.jpg",
          imageAlt: "No Dogs or Italians Allowed — stop-motion puppets in a family portrait",
        },
        {
          kind: "guideCard",
          href: "/guides/clay-animation-movies",
          label: "Clay animation movies",
          blurb: "Plasticine fingerprints, squash-and-stretch, handmade faces.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-clay.jpg",
          imageAlt: "Mary and Max — Max at the window with Mary’s drawing",
        },
        {
          kind: "guideCard",
          href: "/guides/beautiful-animated-films",
          label: "Beautiful animated films",
          blurb: "Films where the world on screen feels alive to look at.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-beautiful.jpg",
          imageAlt: "Arco — a figure flying through luminous clouds",
        },
      ],
    },
    {
      heading: "Stay with one filmmaker",
      description:
        "Filmmakers often spend years returning to the same questions, sometimes without deliberately setting out to do so. Their characters change, their techniques evolve, but certain preoccupations remain.\n\nWatching several films by the same director is a way of getting to know another person's imagination over time.",
      films: [
        {
          kind: "guideCard",
          href: "/guides/adam-elliot-movies",
          label: "Adam Elliot movies",
          blurb: "Clayographies of awkward adult life, fingerprints left visible.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-adam.jpg",
          imageAlt: "Adam Elliot with stills from Mary and Max, Memoir of a Snail, and Harvie Krumpet",
        },
        {
          kind: "guideCard",
          href: "/guides/tomm-moore-movies",
          label: "Tomm Moore movies",
          blurb: "Hand-drawn Irish folklore — spirals, flat colour, manuscripts in motion.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-tomm.jpg",
          imageAlt: "Tomm Moore with stills from Wolfwalkers, Song of the Sea, and The Secret of Kells",
        },
        {
          kind: "guideCard",
          href: "/guides/sylvain-chomet-movies",
          label: "Sylvain Chomet movies",
          blurb: "Elastic caricature, nearly silent comedy, drawn tenderness.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-chomet.jpg",
          imageAlt:
            "Sylvain Chomet with stills from The Triplets of Belleville, The Illusionist, and A Magnificent Life",
        },
        {
          kind: "guideCard",
          href: "/guides/animation-filmmakers",
          label: "Animation filmmakers",
          blurb: "All filmmaker guides in one place.",
          placeholder: true,
        },
      ],
    },
    {
      heading: "Follow a feeling",
      description:
        "There are films whose plots I can barely remember, yet I remember exactly how it felt to watch them.\n\nTraditional genres aren't particularly good at capturing this. Two films described as fantasy might offer completely different emotional experiences, while a comedy and a tragedy might share an unexpected tenderness.\n\nSometimes a feeling is a better search term than a genre.",
      films: [
        {
          kind: "guideCard",
          href: "/guides/christmas-new-year-animated-films",
          label: "Winter magic for grown-ups",
          blurb: "Seasonal animation without a kids’ holiday playlist.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-winter.jpg",
          imageAlt: "Tony, Shelly and the Magic Light — soft winter glow",
        },
        {
          kind: "guideCard",
          href: "/guides/strange-festival-animated-movies",
          label: "Strange festival films",
          blurb: "Odd, festival-minded animation that refuses to behave.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-strange.jpg",
          imageAlt: "The Pied Piper — a rat emerging from a stone gargoyle’s mouth",
        },
        {
          kind: "guideCard",
          href: "/guides/sad-animated-movies",
          label: "Sad animated movies",
          blurb: "Quiet longing and grief that animation holds without rushing.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-sad.jpg",
          imageAlt: "I Lost My Body — two people sharing a lantern-lit attic moment",
        },
        {
          kind: "guideCard",
          href: "/guides/funny-animated-movies",
          label: "Funny Animated Movies: Dark, Witty and Absurd",
          blurb: "Dark humour, sharp satire, and absurd comedy that refuses to behave.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-funny.jpg",
          imageAlt:
            "A Town Called Panic — Cowboy, Indian, and Horse balancing on a snowball",
        },
      ],
    },
    {
      heading: "Explore animation festivals",
      description:
        "An animation festival programme offers a rather different picture of cinema than the one we see on streaming platforms. It brings together filmmakers working in different countries, with different budgets, materials, and storytelling traditions.\n\nFollowing festivals is also a way to discover films before you know what to look for.",
      films: [
        {
          kind: "guideCard",
          href: "/festivals/2026/annecy",
          label: "Annecy 2026 winners",
          blurb: "Feature award winners from the world’s biggest animation festival.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-annecy.jpg",
          imageAlt: "A still representing Annecy Festival feature winners",
        },
        {
          kind: "guideCard",
          href: "/festivals/2026/ottawa",
          label: "Ottawa 2026 winners",
          blurb: "Award-winning animation from Ottawa International Animation Festival.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-ottawa.jpg",
          imageAlt: "A still representing Ottawa Festival feature winners",
        },
        {
          kind: "guideCard",
          href: "/festivals/2026/zagreb",
          label: "Animafest Zagreb 2026",
          blurb: "Winners from Animafest Zagreb’s feature competition.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-zagreb.jpg",
          imageAlt: "A still representing Animafest Zagreb winners",
        },
        {
          kind: "guideCard",
          href: "/festivals/2026/stuttgart",
          label: "Stuttgart 2026 winners",
          blurb: "AniMovie winners from the International Trickfilm Festival.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-stuttgart.jpg",
          imageAlt: "A still representing Stuttgart Festival winners",
        },
      ],
    },
    {
      heading: "Browse a curated list",
      description:
        "One of the pleasures of browsing a bookshop is leaving with a book you didn't know existed. Online film recommendations, built around our previous choices, don't always leave much room for that kind of discovery.\n\nA good curated list should make room for a little serendipity — something you wouldn't have thought to search for yourself.",
      films: [
        {
          kind: "guideCard",
          href: "/guides/best-animated-movies-for-adults",
          label: "Best animated movies for adults",
          blurb: "Off the family shelf — history, noir, satire, grown-up lives.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-adults.jpg",
          imageAlt: "Mars Express — a night city built for adults",
        },
        {
          kind: "guideCard",
          href: "/guides/indie-animated-movies-beyond-studios",
          label: "Indie beyond the studios",
          blurb: "Independent features with wonder studios would not greenlight.",
          imageSrc: "/guides/how-to-find-animation-youll-love/card-indie.jpg",
          imageAlt: "The Painting — figures living inside a painted world",
        },
      ],
    },
  ],
};
