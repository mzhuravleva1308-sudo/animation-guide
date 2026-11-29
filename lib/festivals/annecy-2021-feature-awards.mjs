/**
 * Annecy 2021 Feature Films awards — Resonale editorial page.
 * Titles must match hosted `films.title` exactly.
 * Source: https://www.annecyfestival.com/resources/communiques_presse/2021_palmares_en.php
 */

/** @type {import("../guides/resolve-guide-films.mjs").GuidePageContent} */
export const ANNECY_2021_FEATURE_AWARDS = {
  slug: "annecy",
  h1: "Annecy Festival Winners 2021",
  documentTitle: "Annecy Festival Winners 2021 | Feature Films",
  metaDescription:
    "Annecy animation festival feature film winners 2021 — Cristal, Jury, Contrechamp, and distribution awards.",
  intro: [
    "Feature film winners from the Annecy animation festival 2021 — official competition and Contrechamp.",
  ],
  personalNote:
    "These are the feature titles Resonale tracks from Annecy’s major awards. Open any film for mood, technique, and where it sits in the catalog.",
  cta: {
    href: "/festivals/2026",
    label: "All animation festivals in 2026",
  },
  relatedGuides: [
    {
      href: "/festivals/2026",
      label: "Animation Festivals 2026",
    },
    {
      href: "/festivals/2026/annecy",
      label: "Annecy Festival Winners 2026",
    },
  ],
  groups: [
    {
      heading: "Official competition",
      description:
        "The main feature competition — Cristal, Jury Award, Jury Distinction, and distribution.",
      films: [
        {
          title: "Flee",
          note: "Cristal for a Feature Film · Gan Foundation Award for Distribution",
        },
        {
          title: "My Sunny Maad",
          note: "Jury Award",
        },
        {
          title: "The Crossing",
          note: "Jury Distinction",
        },
      ],
    },
    {
      heading: "Contrechamp",
      description:
        "Annecy’s Contrechamp sidebar for edgier and newer feature voices.",
      films: [
        {
          title: "Bob Spit: We Do Not Like People",
          note: "Contrechamp Award",
        },
        {
          title: "Archipelago",
          note: "Contrechamp Jury Distinction",
        },
      ],
    },
  ],
};
