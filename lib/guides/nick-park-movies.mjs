/** @type {import("./resolve-guide-films.mjs").GuidePageContent} */
export const NICK_PARK_MOVIES_GUIDE = {
  slug: "nick-park-movies",
  h1: "Nick Park Movies",
  documentTitle: "Nick Park Movies: Wallace & Gromit, Chicken Run and the Clay Shorts",
  metaDescription:
    "A guide to Nick Park movies: the Wallace & Gromit shorts, Creature Comforts, Chicken Run, The Curse of the Were-Rabbit, Early Man, and Vengeance Most Fowl.",
  intro: [
    "Nick Park is a British animation director who helped bring clay animation to a worldwide cinema audience without losing its handmade charm or distinctly British humour.",
    "He grew up in Preston, in northern England. His father was a photographer who enjoyed making things in his garden shed. As a teenager, Park dreamed of making animated films like Disney. But the materials were so expensive that he could only afford to make about four and a half seconds of hand-drawn animation. Plasticine was much cheaper.",
    "While studying animation, Park began making a film about an eccentric inventor and his dog. The founders of Aardman saw part of the unfinished film and invited him to join their studio in Bristol. With their help, he completed A Grand Day Out (1989), the first Wallace & Gromit film.",
  ],
  portrait: {
    src: "/guides/nick-park-movies/nick-park.jpg",
    alt: "Nick Park",
    credit: "Bryan Ledgard / Wikimedia Commons (CC BY 2.0)",
    creditHref:
      "https://commons.wikimedia.org/wiki/File:Nick_Park,_BBC_Radio_2_Folk_Awards_2007.jpg",
  },
  careerTimeline: {
    layout: "generic",
    featuredShort: {
      title: "A Grand Day Out",
      imageSrc: "/guides/nick-park-movies/timeline/grand-day-out-face.png",
      imageObjectPosition: "center 18%",
    },
    masthead: {
      eyebrow: "Nick Park",
      titleLines: ["Clay Shorts", "and Features"],
      dek: "Wallace & Gromit, Creature Comforts, then the Aardman features.",
    },
    ticks: [1989, 1993, 1995, 2000, 2005, 2008, 2018, 2024],
    features: [
      {
        year: 2000,
        title: "Chicken Run",
        xOffset: -220,
        countries: "United Kingdom, United States, France",
        image: "/guides/nick-park-movies/timeline/chicken-run.png",
      },
      {
        year: 2005,
        title: "The Curse of the Were-Rabbit",
        articleTitle: "Wallace & Gromit: The Curse of the Were-Rabbit",
        xOffset: -90,
        baseOffset: 52,
        countries: "United Kingdom, United States",
        image: "/guides/nick-park-movies/timeline/were-rabbit.png",
      },
      {
        year: 2018,
        title: "Early Man",
        xOffset: -180,
        countries: "United Kingdom, France",
        image: "/guides/nick-park-movies/timeline/early-man.png",
      },
      {
        year: 2024,
        title: "Vengeance Most Fowl",
        articleTitle: "Wallace & Gromit: Vengeance Most Fowl",
        baseOffset: 52,
        countries: "United Kingdom",
        image: "/guides/nick-park-movies/timeline/vengeance.png",
      },
    ],
    other: [
      {
        year: 1989,
        title: "Creature Comforts",
        articleTitle: "Creature Comforts",
        icon: "sparkle",
        type: "Short film",
      },
      {
        year: 1989,
        title: "A Grand Day Out",
        articleTitle: "A Grand Day Out",
        icon: "sparkle",
        type: "Short film",
      },
      {
        year: 1993,
        title: "The Wrong Trousers",
        articleTitle: "The Wrong Trousers",
        xOffset: 24,
        icon: "sparkle",
        type: "Short film",
      },
      {
        year: 1995,
        title: "A Close Shave",
        articleTitle: "A Close Shave",
        icon: "sparkle",
        type: "Short film",
      },
      {
        year: 2008,
        title: "A Matter of Loaf and Death",
        articleTitle: "A Matter of Loaf and Death",
        icon: "sparkle",
        type: "Short film",
      },
    ],
  },
  personalNote:
    "If you want more clay comedy with handmade timing, Resonale collects more stop-motion films beyond the studio names.",
  cta: {
    href: "/",
    label: "Explore more animation in Resonale",
  },
  relatedGuides: [
    {
      href: "/guides/clay-animation-movies",
      label: "Clay animation movies",
    },
    {
      href: "/guides/best-stop-motion-movies",
      label: "Best stop motion movies",
    },
    {
      href: "/guides/funny-animated-movies",
      label: "Funny animated movies",
    },
    {
      href: "/guides/adam-elliot-movies",
      label: "Adam Elliot movies",
    },
  ],
  groups: [
    {
      heading: "Wallace & Gromit and Creature Comforts",
      description:
        "Park originally wrote enough material for a four-hour film. Aardman encouraged him to shorten it, but even the 23-minute version took seven years to complete.",
      films: [
        {
          kind: "short",
          title: "A Grand Day Out",
          year: 1989,
          runtimeLabel: "23 min · Stop-motion",
          watchUrl: "https://www.youtube.com/watch?v=FyaW2wwmLQg",
          posterUrl: "/guides/nick-park-movies/timeline/grand-day-out.png",
          posterAspect: "landscape",
          country: "United Kingdom",
          director: "Nick Park",
          note: "Wallace builds a rocket in his basement and flies to the moon for cheese. After the film, Park realised the rocket’s wallpaper and furniture reminded him of a caravan his father had made. Gromit began as a cat. When a moving mouth proved hard, Park found that the eyebrows could do the work.",
          awards:
            "Academy Award nomination for Best Animated Short Film (1991)",
        },
        {
          kind: "prose",
          text: "While still working on his first Wallace & Gromit film, Park took on a very different project at Aardman. Instead of writing dialogue for his characters, he would build a film around real conversations.",
        },
        {
          kind: "short",
          title: "Creature Comforts",
          year: 1989,
          runtimeLabel: "5 min · Stop-motion",
          watchUrl: "https://www.youtube.com/watch?v=-F4OVFUiM7k",
          posterUrl: "/guides/nick-park-movies/creature-comforts.jpg",
          posterObjectPosition: "center top",
          posterAspect: "landscape",
          country: "United Kingdom",
          director: "Nick Park",
          note: "Clay zoo animals talk about their homes, using unscripted interviews. Park first tried recording visitors at Bristol Zoo, then asked people in houses, flats, and old people’s homes about where they lived.",
          awards: "Academy Award for Best Animated Short Film (1991)",
        },
        {
          kind: "prose",
          text: "Park began developing his next film with three separate ideas: mechanical trousers, a group of penguins and a toy train. To keep production costs down, he reduced the number of penguins to one. Aardman co-founder Peter Lord suggested making it the villain.",
        },
        {
          kind: "short",
          title: "The Wrong Trousers",
          year: 1993,
          runtimeLabel: "29 min · Stop-motion",
          watchUrl: "https://www.youtube.com/watch?v=DB2BFDJAgLY",
          posterUrl: "/guides/nick-park-movies/wrong-trousers.jpg",
          posterObjectPosition: "center top",
          posterAspect: "landscape",
          country: "United Kingdom",
          director: "Nick Park",
          note: "Wallace gives Gromit a pair of mechanical trousers. A penguin lodger has other plans. For the train chase, the team built a long living-room wall and fixed the camera to the toy train.",
          awards: "Academy Award for Best Animated Short Film (1994)",
        },
        {
          kind: "prose",
          text: "After the success of The Wrong Trousers, the BBC wanted another Wallace & Gromit film ready for Christmas 1995. This time, Park had a much tighter schedule and a larger animation team. He began spending more time directing other animators and less time animating the characters himself.",
        },
        {
          kind: "short",
          title: "A Close Shave",
          year: 1995,
          runtimeLabel: "30 min · Stop-motion",
          watchUrl: "https://www.youtube.com/watch?v=b9N8qXzx9wE",
          posterUrl: "/guides/nick-park-movies/close-shave.jpg",
          posterObjectPosition: "center top",
          posterAspect: "landscape",
          country: "United Kingdom",
          director: "Nick Park",
          note: "Wallace falls for a wool-shop owner while sheep go missing. The film introduced Shaun, a lamb whose name is a joke on being shorn. Five animators shot it in ten months.",
          awards: "Academy Award for Best Animated Short Film (1996)",
        },
        {
          kind: "prose",
          text: "Park’s early films inspired a new generation of stop-motion animators. In 2014, when Animafest Zagreb asked 45 animation filmmakers to select the greatest puppet films of all time, every list included at least one of Park’s films. The Wrong Trousers came first. It is also Park’s personal favourite among his Wallace & Gromit films.",
        },
      ],
    },
    {
      heading: "Chicken Run",
      description:
        "After A Close Shave, Park felt he still needed more experience before making a feature film. But when DreamWorks approached Aardman, he already had a sketch of a chicken trying to dig its way out of a coop with a spoon. Together with Peter Lord, he developed the idea into a prison escape film inspired by The Great Escape.\n\nThe two met Steven Spielberg at a chicken restaurant in Los Angeles. By coincidence, The Great Escape was Spielberg’s favourite film, and he kept 300 chickens on his farm.\n\nPark himself had grown up around chickens. His sister kept them as pets, and at 17 he worked in a chicken-processing factory, where he saw live birds hanging upside down from a conveyor belt. Almost two decades later, chickens became the main characters of Aardman’s first feature film.",
      films: [
        {
          title: "Chicken Run",
        },
      ],
    },
    {
      heading: "Wallace & Gromit: The Curse of the Were-Rabbit",
      description:
        "Before making Chicken Run, Park had been reluctant to turn Wallace & Gromit into a feature film. He believed that some stories worked precisely because they were short and did not want to risk losing what made his characters so appealing.\n\nThe idea for the film began with a rejected children’s book proposal about rabbits stealing vegetables. Park later combined it with his love of classic horror films, imagining a village where people locked up their vegetables rather than their children when a monster appeared.\n\nAlthough hundreds of people worked on the film, Park wanted it to look as though it had been made by two people in a shed in Bristol. He deliberately avoided making the animation too polished.\n\nThe Curse of the Were-Rabbit became the first stop-motion film to win the Academy Award for Best Animated Feature, earning Park his fourth Oscar.",
      films: [
        {
          title: "Wallace & Gromit: The Curse of the Were-Rabbit",
          awards: "Academy Award for Best Animated Feature (2006)",
        },
      ],
    },
    {
      heading: "A Matter of Loaf and Death",
      description:
        "After spending almost ten years making two feature films, Park returned to the half-hour format. He wanted to make films more quickly and work without the pressure of Hollywood productions.",
      films: [
        {
          kind: "short",
          title: "A Matter of Loaf and Death",
          year: 2008,
          runtimeLabel: "29 min · Stop-motion",
          watchUrl: "https://www.youtube.com/watch?v=NvhJDDUedZM",
          posterUrl: "/guides/nick-park-movies/loaf-and-death.jpg",
          posterAspect: "landscape",
          country: "United Kingdom",
          director: "Nick Park",
          note: "Wallace and Gromit run a bakery. A serial attacker of bakers is on the loose. The original title was Trouble at t’Mill, and it was changed so more viewers could follow the joke.",
          awards:
            "Academy Award nomination for Best Animated Short Film (2010)",
        },
      ],
    },
    {
      heading: "Early Man",
      description:
        "Early Man began with a sketch of a caveman hitting a rock with a club. Park was amused by the idea of prehistoric people inventing football, especially since England claims to have invented the modern game but rarely wins major tournaments.\n\nDespite not being a football fan himself, Park wanted to explore how sport can bring people together. The original working title was Early Man United, a play on the name of Manchester United.",
      films: [
        {
          title: "Early Man",
        },
      ],
    },
    {
      heading: "Wallace & Gromit: Vengeance Most Fowl",
      description:
        "Park had been developing the idea of a robotic garden gnome since 2005, long before the recent AI boom. Wallace invents it to make Gromit’s life easier, without realising that gardening is something Gromit actually enjoys. Park was interested in how technology can take away experiences we value while trying to help us.\n\nThe story lacked a convincing villain until Park decided to bring back the penguin from The Wrong Trousers (1993). His return turned a planned half-hour special into a feature film.",
      films: [
        {
          title: "Wallace & Gromit: Vengeance Most Fowl",
          awards: "Academy Award nomination for Best Animated Feature (2025)",
        },
      ],
    },
  ],
};
