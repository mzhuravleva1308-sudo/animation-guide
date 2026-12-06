/**
 * 2D animated movies across production techniques (not a “best of” listicle).
 * Film list uniqueness checked against published guides + competing 2D roundups
 * before shipping (see guides-unique-films).
 *
 * @type {import("./resolve-guide-films.mjs").GuidePageContent}
 */
export const TWO_D_ANIMATED_MOVIES_GUIDE = {
  slug: "2d-animated-movies",
  h1: "2D Animated Movies: Different Techniques Inside the Flat Image",
  documentTitle: "2D Animated Movies: Different Techniques",
  metaDescription:
    "2D animated movies across different techniques — traditional hand-drawn, digital 2D, graphic-novel line, cut-out and silhouette, rotoscope, painted frames, and collage — with film examples.",
  intro: [
    "2D animated movies are often talked about as if they were one look: flat characters, drawn on a plane. In practice, “2D” only says the image is flat. How that flat world is made can change everything — the tremor of a pencil, the snap of cut paper, the smear of oil paint, or a line traced from live-action film.",
    "This guide walks through different techniques used inside 2D animation. The films are examples that make each method easier to see, not a ranked list of the “best” 2D movies. If a certain kind of line, cut, or surface keeps pulling you in, that is a useful clue for what to watch next.",
  ],
  personalNote:
    "If you know you love 2D animated movies but keep getting the same studio titles, I know the feeling. That’s why I built Resonale: to gather independent and festival animation where the craft of the flat image is part of the experience.",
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
      href: "/guides/beautiful-animated-films",
      label: "Beautiful animated films",
    },
    {
      href: "/guides/indie-animated-movies-beyond-studios",
      label: "Indie animated movies beyond the studios",
    },
    {
      href: "/guides/best-animated-movies-for-adults",
      label: "Best animated movies for adults",
    },
    {
      href: "/guides/strange-festival-animated-movies",
      label: "Strange festival animated movies",
    },
    {
      href: "/guides/films-like-spirited-away",
      label: "9 Movies Like Spirited Away",
    },
    {
      href: "/guides/tomm-moore-movies",
      label: "Tomm Moore movies",
    },
  ],
  groups: [
    {
      heading: "Traditional hand-drawn 2D",
      description:
        "Traditional hand-drawn 2D starts on paper (or historically on cels): each pose is drawn, then photographed or scanned in sequence. The movement lives in the changing line — pressure, tremor, and the slightly unstable edge of a figure. Even when colour is finished digitally, the film still counts as hand-drawn if the motion was created by redrawing frame after frame rather than by rigging separate parts.",
      films: [
        { title: "The Tragedy of Man" },
        { title: "When the Wind Blows" },
        { title: "Little Nicholas: Happy as Can Be" },
      ],
    },
    {
      heading: "Digital 2D",
      description:
        "Digital 2D is built directly on a computer. Artists may draw with a tablet, move separate character parts, or colour and composite entirely in software. The result can still look handmade — soft edges, graphic shapes, visible brush — but the production line never begins as paper drawings shot under a camera. Visually it can sit next to traditional 2D; the difference is mostly in how the animation is assembled.",
      films: [
        { title: "Dilili in Paris" },
        { title: "Mutafukaz" },
      ],
    },
    {
      heading: "Graphic-novel line and limited animation",
      description:
        "Some 2D films keep the economy of a comic or illustrated book: strong outlines, flat blacks, held poses, and movement that arrives in clear beats rather than fluid squash-and-stretch. Limited animation is not a flaw here — it is a design choice. The stillness between drawings can feel like turning a page, which suits memoir, testimony, and stories that want the clarity of ink on paper.",
      films: [
        { title: "Virus Tropical" },
        { title: "Aurora's Sunrise" },
      ],
    },
    {
      heading: "Cut-out and silhouette",
      description:
        "Cut-out 2D moves flat pieces of paper, card, or digital shapes instead of redrawing the whole figure each time. Silhouette animation is a close cousin: dark jointed figures against a lit ground, like shadow theatre. Pioneers such as Lotte Reiniger worked with paper figures on glass; later filmmakers keep the same graphic, layered reading of space even when the “paper” is vector art on a screen.",
      films: [
        { title: "The Adventures of Prince Achmed" },
        { title: "Seder-Masochism" },
      ],
    },
    {
      heading: "Rotoscoping",
      description:
        "Rotoscoping starts with filmed performance. Animators then draw or paint over the footage frame by frame, so the final characters keep the weight and timing of real bodies even when the surface is highly stylized. The technique dates back to Max Fleischer in the 1910s. In 2D features it can feel uncanny, documentary-like, or deliberately minimal — always tied to something that was once photographed.",
      films: [
        { title: "On-Gaku: Our Sound" },
        { title: "Tehran Taboo" },
      ],
    },
    {
      heading: "Painted frames",
      description:
        "Painted 2D treats each frame as a painting — oil, acrylic, or a digital surface that behaves like pigment. Sometimes actors are filmed first and then painted over; sometimes the paint itself is the only image. Either way, brushwork, thickness, and colour mixing stay visible. The film does not hide the material of painting; it animates that material through time.",
      films: [{ title: "Loving Vincent" }, { title: "Junkyard" }],
    },
    {
      heading: "Collage and layered 2D",
      description:
        "Collage and layered 2D assemble different flat materials in one image: drawings, cut paper, photographs, patterns, or found textures. Mixed-media 2D can also shift techniques from scene to scene while staying on a plane. The pleasure is often in the seams — seeing how separate pieces share the same flat space, and how those layers can hold memory, myth, or a deliberately handmade world.",
      films: [{ title: "Cryptozoo" }, { title: "Consuming Spirits" }],
    },
  ],
};
