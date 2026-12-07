/**
 * @param {string} slug
 * @param {number} [count]
 * @returns {string[]}
 */
function adultsStills(slug, count = 3) {
  return Array.from(
    { length: count },
    (_, index) =>
      `/guides/best-animated-movies-for-adults/stills/${slug}-${index + 1}.jpg`
  );
}

/** @type {import("./resolve-guide-films.mjs").GuidePageContent} */
export const BEST_ANIMATED_MOVIES_FOR_ADULTS_GUIDE = {
  slug: "best-animated-movies-for-adults",
  h1: "10 Best Animated Movies for Adults",
  documentTitle: "10 Best Animated Movies for Adults — Award-Winning Films",
  metaDescription:
    "10 best animated movies for adults: from adult lives and dark fantasies to history, war, and human stories — award-winning festival animation.",
  intro: [
    "Animation can tell stories that go far beyond childhood — from war and political conflict to love, loneliness, ambition, and the stranger sides of adult life.",
    "These ten animated movies for adults stand out for their storytelling, distinctive visual styles, and international recognition. From Annecy winners and European Film Award recipients to inventive independent films, each offers something different — whether you're in the mood for a gripping thriller, a thoughtful drama, or something wonderfully unexpected.",
  ],
  personalNote:
    "If adult animation still feels hard to search for between children’s playlists, I know the feeling. That’s why I built Resonale: to collect independent and festival films that treat animation as a grown-up medium — and make it easier to decide what to watch next.",
  hideFilmCardFestivalBadges: true,
  cta: {
    href: "/",
    label: "Explore more animation in Resonale",
  },
  relatedGuides: [
    {
      href: "/guides/indie-animated-movies-beyond-studios",
      label: "Indie animated movies beyond the studios",
    },
    {
      href: "/guides/strange-festival-animated-movies",
      label: "Strange festival animated movies",
    },
    {
      href: "/guides/animation-styles",
      label: "Animation styles",
    },
    {
      href: "/guides/adam-elliot-movies",
      label: "Adam Elliot movies",
    },
    {
      href: "/guides/beautiful-animated-films",
      label: "Beautiful animated films",
    },
  ],
  groups: [
    {
      heading: "Adult Lives, Dreams & Obsessions",
      description:
        "From complicated relationships and loneliness to ambition and unexpected adventures, these films explore the desires, fears, and choices that shape adult life.",
      films: [
        {
          title: "My Love Affair with Marriage",
          note: "Signe Baumane spent around seven years making My Love Affair with Marriage, an independent project that she helped finance through crowdfunding. Working with a small international team, she combined hand-drawn animation with miniature sets built and photographed by hand. The film is a good example of how personal and visually inventive independent animation can be.",
          awards:
            "Annecy Jury Distinction (2022) · European Film Award nominee for European Animated Feature Film (2022)",
          stills: adultsStills("my-love-affair-with-marriage"),
        },
        {
          title: "Blind Willow, Sleeping Woman",
          note: "For his first animated feature, Pierre Földes combined six separate Haruki Murakami stories into one interconnected film. He also developed an unusual animation technique: filming real actors first, then using their performances as references for the hand-drawn characters. The result brings a natural, human quality to Murakami’s strange fictional world.",
          awards:
            "Annecy Jury Distinction (2022) · Anima Brussels Award for Best Animated Feature (2023)",
          stills: adultsStills("blind-willow-sleeping-woman"),
        },
        {
          title: "The Summit of the Gods",
          note: "Adapted from Jiro Taniguchi’s manga, based on a novel by Baku Yumemakura, The Summit of the Gods brings a Japanese story to French animation. Director Patrick Imbert and his team studied mountaineering techniques and equipment to make the climbing scenes believable. The film is unusual for its attention to the practical details of climbing, rather than treating the mountains as just a backdrop for adventure.",
          awards: "César for Best Animated Film (2022)",
          stills: adultsStills("the-summit-of-the-gods"),
        },
        {
          title: "Night Is Short, Walk On Girl",
          note: "Based on Tomihiko Morimi’s novel, the film reunited director Masaaki Yuasa with the creative team behind The Tatami Galaxy. While the original book unfolds across four seasons, Yuasa compressed the story into a single night, giving the film its unusual pace and sense of endless possibility.",
          awards:
            "Ottawa Best Animated Feature (2017) · Japan Academy Prize for Animation of the Year (2018)",
          stills: adultsStills("night-is-short-walk-on-girl"),
        },
      ],
    },
    {
      heading: "Dark Fantasies & Future Worlds",
      description:
        "From science fiction and dark fairy tales to violent satire, these films use imaginary worlds to explore technology, power, and human cruelty.",
      films: [
        {
          title: "Mars Express",
          note: "For his first feature, Jérémie Périn drew inspiration from classic detective films like Chinatown and The Long Goodbye, combining film noir with Japanese science fiction. Together with screenwriter Laurent Sarfati, he built a future where robots are part of everyday life, rather than just a technological spectacle.",
          awards:
            "Cannes Cinéma de la Plage (2023) · César nominee for Best Animated Film (2024)",
          stills: adultsStills("mars-express"),
        },
        {
          title: "The Girl Without Hands",
          note: "Sébastien Laudenbach created most of The Girl Without Hands on his own, spending several years animating the Brothers Grimm fairy tale. Rather than following a detailed storyboard, he improvised as he drew, using loose brushstrokes and leaving parts of the images unfinished. This unusual approach gives the film a raw, expressive quality rarely seen in feature animation.",
          awards:
            "Annecy Jury Distinction (2016) · César nominee for Best Animated Film (2017)",
          stills: adultsStills("the-girl-without-hands"),
        },
        {
          title: "Unicorn Wars",
          note: "Unicorn Wars grew out of Alberto Vázquez’s 2013 short film Unicorn Blood. For the feature, he combined two very different influences: the innocent animal worlds of Bambi and the brutality of war films like Apocalypse Now and Platoon. The contrast between adorable characters and extreme violence is deliberate, exposing the absurdity of war and the beliefs used to justify it.",
          awards: "Goya Award for Best Animated Film (2023)",
          stills: adultsStills("unicorn-wars"),
        },
      ],
    },
    {
      heading: "History, War & Human Stories",
      description:
        "These films bring real events and personal histories into animation, exploring what people experienced and the difficult choices they faced.",
      films: [
        {
          title: "Buñuel in the Labyrinth of the Turtles",
          note: "Based on Fermín Solís’s graphic novel, Salvador Simó’s film looks at a young Luis Buñuel before he became a celebrated director. Simó researched the making of Buñuel’s 1933 documentary Las Hurdes, using animation to reconstruct events and explore the filmmaker’s complicated relationship with his subjects.",
          awards:
            "European Film Award for European Animated Feature Film (2019) · Goya Award for Best Animated Film (2020)",
          stills: adultsStills("bunuel-in-the-labyrinth-of-the-turtles"),
        },
        {
          title: "Another Day of Life",
          note: "Directors Raúl de la Fuente and Damian Nenow spent nearly ten years bringing Ryszard Kapuściński’s account of the Angolan Civil War to the screen. De la Fuente travelled to Angola to interview people who had witnessed the events, while animation allowed the filmmakers to reconstruct moments that were never captured on camera.",
          awards:
            "European Film Award for European Animated Feature Film (2018)",
          stills: adultsStills("another-day-of-life"),
        },
        {
          title: "Funan",
          note: "Director Denis Do based Funan on his mother’s experiences under the Khmer Rouge in Cambodia. Growing up in France, he heard fragments of her story and later travelled to Cambodia to research his family’s past. Rather than attempting to tell the entire history of the regime, Do focused on one family's experience, bringing a personal perspective to a devastating period in Cambodian history.",
          awards: "Annecy Cristal for a Feature Film (2018)",
          stills: adultsStills("funan"),
        },
      ],
    },
  ],
};
