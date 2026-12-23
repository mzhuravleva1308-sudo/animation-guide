/** @type {import("./resolve-guide-films.mjs").GuidePageContent} */
export const CLAUDE_BARRAS_MOVIES_GUIDE = {
  slug: "claude-barras-movies",
  h1: "Claude Barras Movies",
  documentTitle: "Claude Barras Movies: Courgette, Savages and His Early Shorts",
  metaDescription:
    "A guide to Claude Barras movies: My Life as a Courgette, Savages, his early shorts, and the stories behind his stop-motion films.",
  intro: [
    "Claude Barras is a Swiss filmmaker best known for his stop-motion films My Life as a Courgette (2016) and Savages (2024). Both explore complex social issues through the eyes of children.",
    "Barras grew up in the Valais, in a farming family. His father, a winegrower, painted on Sundays and taught him to draw. Drawing stayed with him through comics, children’s books, and illustration.",
    "He later took a course in computer graphics and worked as a technician and modeler on Max & Co (2007). After that job, he chose stop-motion. He has said he prefers physical materials, a real set, and working with people in the same room rather than through a screen.",
    "This guide explores his early shorts, the stories behind his two feature films, and the development of his stop-motion style.",
  ],
  portrait: {
    src: "/guides/claude-barras-movies/claude-barras.jpg",
    alt: "Claude Barras",
    credit: "Georges Biard / Wikimedia Commons (CC BY-SA 3.0)",
    creditHref:
      "https://commons.wikimedia.org/wiki/File:Claude_Barras_2017_(cropped).jpg",
  },
  careerTimeline: {
    layout: "barras",
    masthead: {
      eyebrow: "Claude Barras",
      titleLines: ["From Shorts", "to Features"],
      dek: "Early shorts, then My Life as a Courgette and Savages.",
    },
    ticks: [2005, 2007, 2009, 2010, 2012, 2016, 2019, 2024],
    features: [
      {
        year: 2016,
        title: "My Life as a Courgette",
        countries: "Switzerland, France",
        image:
          "/guides/claude-barras-movies/timeline/my-life-as-a-courgette.png",
      },
      {
        year: 2024,
        title: "Savages",
        countries: "Switzerland, France, Belgium",
        image: "/guides/claude-barras-movies/timeline/savages.png",
      },
    ],
    other: [
      {
        year: 2005,
        title: "Banquise",
        articleTitle: "Banquise",
        icon: "sparkle",
        type: "Short film",
      },
      {
        year: 2005,
        title: "The Genie in a Tin of Ravioli",
        articleTitle: "The Genie in a Tin of Ravioli",
        icon: "sparkle",
        type: "Short film",
      },
      {
        year: 2007,
        title: "Sainte Barbe",
        articleTitle: "Sainte Barbe",
        icon: "sparkle",
        type: "Short film",
      },
      {
        year: 2009,
        title: "Land of the Heads",
        articleTitle: "Land of the Heads",
        icon: "sparkle",
        type: "Short film",
      },
      {
        year: 2010,
        title: "Courgette pilot",
        articleTitle: "My Life as a Courgette (pilot)",
        icon: "camera",
        type: "Pilot",
      },
      {
        year: 2012,
        title: "Room 69",
        articleTitle: "Room 69",
        icon: "sparkle",
        type: "Short film",
      },
      {
        year: 2019,
        title: "Savages pilot",
        articleTitle: "Savages (pilot)",
        icon: "camera",
        type: "Pilot",
      },
    ],
  },
  personalNote:
    "If you want more handmade stop-motion that stays close to children’s lives, Resonale collects independent and festival films with that same physical, carefully watched world.",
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
      href: "/guides/beautiful-animated-films",
      label: "Beautiful animated films",
    },
    {
      href: "/guides/indie-animated-movies-beyond-studios",
      label: "Indie animated movies beyond the studios",
    },
    {
      href: "/guides/french-animated-films",
      label: "French Animated Films",
    },
    {
      href: "/guides/adam-elliot-movies",
      label: "Adam Elliot movies",
    },
    {
      href: "/guides/sylvain-chomet-movies",
      label: "Sylvain Chomet movies",
    },
  ],
  groups: [
    {
      heading: "Hélium Films and the Early Shorts",
      description:
        "In 2002 Barras and the Belgian filmmaker Cédric Louis founded Hélium Films in Lausanne. Their first widely seen short together was Banquise.",
      films: [
        {
          kind: "short",
          title: "Banquise",
          year: 2005,
          runtimeLabel: "7 min · Cut-out",
          watchUrl: "https://vimeo.com/41758803",
          posterUrl: "/guides/claude-barras-movies/banquise.jpg",
          posterAspect: "landscape",
          country: "Switzerland",
          director: "Claude Barras, Cédric Louis",
          note: "Marine suffers the summer heat and the stares of other people, and dreams of a cooler life among penguins on an ice floe. The English title is Ice Floe.",
          awards: "Official Competition, Short Films, Cannes Film Festival (2006)",
        },
        {
          kind: "prose",
          text: "After Banquise, Louis gave Barras the novel Autobiographie d’une Courgette. Barras has said he liked the book immediately. They obtained the rights and worked on the adaptation between shorts for about seven years.",
        },
        {
          kind: "short",
          title: "The Genie in a Tin of Ravioli",
          year: 2005,
          runtimeLabel: "8 min · Stop-motion",
          watchUrl:
            "https://folimage.vhx.tv/products/the-genie-in-a-tin-of-ravioli",
          posterUrl: "/guides/claude-barras-movies/genie.jpg",
          posterAspect: "landscape",
          director: "Claude Barras",
          note: "Barras’s first solo puppet short. A factory worker opens a tin of ravioli and meets a genie.",
        },
        {
          kind: "prose",
          text: "Barras then moved from cut-out animation to puppets, and made Sainte Barbe and Land of the Heads with Louis.",
        },
        {
          kind: "short",
          title: "Sainte Barbe",
          year: 2007,
          runtimeLabel: "8 min · Stop-motion",
          watchUrl: "https://www.nfb.ca/film/sainte_barbe-en/",
          posterUrl: "/guides/claude-barras-movies/sainte-barbe.jpg",
          posterAspect: "landscape",
          director: "Claude Barras, Cédric Louis",
          note: "A silent puppet short about a bald little boy and his grandfather’s beard. Co-produced with the NFB.",
        },
        {
          kind: "short",
          title: "Land of the Heads",
          year: 2009,
          runtimeLabel: "6 min · Stop-motion",
          watchUrl: "https://www.nfb.ca/film/land_of_the_heads/",
          posterUrl: "/guides/claude-barras-movies/land-of-the-heads.jpg",
          posterAspect: "landscape",
          director: "Claude Barras, Cédric Louis",
          note: "A reluctant vampire has to collect children’s heads for his vain wife. The second NFB short, made while Courgette was still in progress.",
        },
        {
          kind: "prose",
          text: "Barras made Room 69 in 2012, while Courgette was already in development.",
        },
        {
          kind: "short",
          title: "Room 69",
          year: 2012,
          runtimeLabel: "3 min · Stop-motion",
          watchUrl:
            "https://www.20min.ch/fr/video/court-metrage-chambre-69-506385822496",
          posterUrl: "/guides/claude-barras-movies/room-69.jpg",
          posterAspect: "landscape",
          country: "Switzerland",
          director: "Claude Barras",
          note: "A three-minute silent short. A man arrives at a desert motel and goes into room 69.",
        },
      ],
    },
    {
      heading: "My Life as a Courgette",
      description:
        "By 2009, Cédric Louis had turned toward documentary filmmaking, leaving Barras to develop Courgette on his own. The original novel was written for adults and consisted of separate episodes from a boy’s life. Barras wanted to turn it into a coherent story that children could also relate to. A screenwriter simplified the plot and found a balance between humour and the darker themes of the book.\n\nThe producers liked Barras’s character designs but worried that the oversized heads would make the puppets difficult to animate. To convince them, Barras made a short animation test inspired by The 400 Blows and Creature Comforts. He also cast non-professional child actors and recorded them acting out scenes together to capture natural dialogue.\n\nFilming began in 2014, but the animators were producing only 2.5 seconds of animation per person per day, against a planned 4 to 5 seconds. The producers secured additional funding and increased the number of shooting stages from nine to sixteen, allowing more scenes to be filmed simultaneously. Barras simplified the staging and reduced the number of shots from 700 to 400.",
      films: [
        {
          kind: "short",
          title: "My Life as a Courgette (pilot)",
          year: 2010,
          runtimeLabel: "3 min · Stop-motion",
          watchUrl: "https://www.youtube.com/watch?v=HH6LDbX4lIU",
          posterUrl: "/guides/claude-barras-movies/courgette-pilot.jpg",
          posterAspect: "landscape",
          director: "Claude Barras",
          note: "The short test that showed the large-headed puppets could work.",
        },
        {
          title: "My Life as a Courgette",
          awards:
            "Cristal for a Feature Film, Annecy (2016) · César for Best Animated Film (2017) · European Film Award for Best Animated Feature (2016) · Academy Award nomination for Best Animated Feature (2017)",
        },
      ],
    },
    {
      heading: "Savages",
      description:
        "While promoting Courgette, Barras read that the number of wild orangutans had fallen sharply, and he began drawing a baby orangutan. He was also inspired by Bruno Manser, a Swiss activist who had lived with the Penan, a people of the Borneo rainforest.\n\nAn early version of the story included a European boy and his veterinarian father. In 2018 Barras travelled to Borneo and met Penan communities. He then built the finished film around Kéria, a city girl with Penan roots, and her cousin Selaï.\n\nPenan collaborators helped shape how the story could be told. They coached actors who had to speak the Penan language, and Penan families made small backpacks and blowpipes for the puppets. The Penan dialogue is left unsubtitled, so the audience hears it as Kéria does.",
      films: [
        {
          kind: "short",
          title: "Savages (pilot)",
          year: 2019,
          runtimeLabel: "2 min · Stop-motion",
          watchUrl: "https://vimeo.com/323820380",
          posterUrl: "/guides/claude-barras-movies/savages-pilot.jpg",
          posterAspect: "landscape",
          director: "Claude Barras",
          note: "A two-minute test from 2019, made while the feature was still in development.",
        },
        {
          title: "Savages",
          awards:
            "Special Screening, Cannes Film Festival (2024) · Annecy Cristal nomination (2024) · César nomination for Best Animated Film (2025)",
        },
      ],
    },
  ],
};
