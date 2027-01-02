import { BEST_ANIMATED_FEATURE_WINNERS_GUIDE } from "../guides/best-animated-feature-winners.mjs";
import { BEST_ANIMATED_MOVIES_2025_GUIDE } from "../guides/best-animated-movies-2025.mjs";
import { BEST_ANIMATED_MOVIES_2026_GUIDE } from "../guides/best-animated-movies-2026.mjs";

/**
 * @typedef {import("../guides/public-guide-links.mjs").PublicGuideLink} PublicGuideLink
 */

/**
 * Festival-themed guide articles listed on /festivals (URLs stay under /guides/).
 * Ordered by `publishedAt` descending.
 *
 * @type {PublicGuideLink[]}
 */
const PUBLIC_FESTIVAL_GUIDE_LINK_DEFS = [
  {
    slug: BEST_ANIMATED_MOVIES_2025_GUIDE.slug,
    href: `/guides/${BEST_ANIMATED_MOVIES_2025_GUIDE.slug}`,
    label: "Best animated movies 2025",
    title: BEST_ANIMATED_MOVIES_2025_GUIDE.h1,
    description:
      BEST_ANIMATED_MOVIES_2025_GUIDE.metaDescription ??
      BEST_ANIMATED_MOVIES_2025_GUIDE.intro[0],
    coverTitle: "Best animated movies 2025",
    coverPosterPath: "/guides/best-animated-movies-2025/cover.jpg",
    seoImage: "/guides/best-animated-movies-2025/seo.jpg",
    publishedAt: "2027-01-02",
    updatedAt: "2027-01-02",
  },
  {
    slug: BEST_ANIMATED_MOVIES_2026_GUIDE.slug,
    href: `/guides/${BEST_ANIMATED_MOVIES_2026_GUIDE.slug}`,
    label: "Best animated movies 2026",
    title: BEST_ANIMATED_MOVIES_2026_GUIDE.h1,
    description:
      BEST_ANIMATED_MOVIES_2026_GUIDE.metaDescription ??
      BEST_ANIMATED_MOVIES_2026_GUIDE.intro[0],
    coverTitle: "Best animated movies 2026",
    coverPosterPath: "/guides/best-animated-movies-2026/cover.jpg",
    seoImage: "/guides/best-animated-movies-2026/seo.jpg",
    publishedAt: "2027-01-02",
    updatedAt: "2027-01-02",
  },
  {
    slug: BEST_ANIMATED_FEATURE_WINNERS_GUIDE.slug,
    href: `/guides/${BEST_ANIMATED_FEATURE_WINNERS_GUIDE.slug}`,
    label: "Best animated feature winners",
    title: BEST_ANIMATED_FEATURE_WINNERS_GUIDE.h1,
    description:
      BEST_ANIMATED_FEATURE_WINNERS_GUIDE.metaDescription ??
      BEST_ANIMATED_FEATURE_WINNERS_GUIDE.intro[0],
    coverTitle: "Festival grand prizes",
    coverPosterPath: "/guides/best-animated-feature-winners/cover.jpg",
    seoImage: "/guides/best-animated-feature-winners/seo.jpg",
    publishedAt: "2027-01-02",
    updatedAt: "2027-01-02",
  },
];

/** @type {PublicGuideLink[]} */
export const PUBLIC_FESTIVAL_GUIDE_LINKS = [...PUBLIC_FESTIVAL_GUIDE_LINK_DEFS].sort(
  (a, b) =>
    a.publishedAt < b.publishedAt ? 1 : a.publishedAt > b.publishedAt ? -1 : 0
);

/**
 * @param {string | null | undefined} slug
 * @returns {PublicGuideLink | null}
 */
export function findPublicFestivalGuideLinkBySlug(slug) {
  const exact = String(slug ?? "").trim();
  if (!exact) {
    return null;
  }
  return PUBLIC_FESTIVAL_GUIDE_LINKS.find((guide) => guide.slug === exact) ?? null;
}