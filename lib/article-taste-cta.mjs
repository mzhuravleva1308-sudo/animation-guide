import { hasLikedHighFilmRating } from "./rating-onboarding.mjs";

export const ARTICLE_TASTE_CTA_COPY = {
  headingLines: [
    "Finding great animation is one thing.",
    "Finding what you'll love is another.",
  ],
  body: "Rate a few films you've watched, and Resonale will help you find your next favorites.",
  ctaLabel: "Discover more of what you love",
};

/** Mid-article onboarding entry for list guides. */
export const ARTICLE_TASTE_INLINE_CTA_COPY = {
  heading: "Like this list? Let's make it more personal.",
  body: "Rate a few films to discover animation picked for you.",
  ctaLabel: "Discover more of what you love",
};

/** Mid-article onboarding entry for author / director filmographies. */
export const ARTICLE_TASTE_AUTHOR_INLINE_CTA_COPY = {
  heading: "Love this director? There's more to discover.",
  body: "Rate a few films to discover filmmakers and stories that match your taste.",
  ctaLabel: "Discover more of what you love",
};

/**
 * Author / director filmographies. Portraits and career timelines mark those
 * guides; Naoko Yamada uses a timeline without a portrait.
 *
 * @param {{
 *   portrait?: unknown,
 *   careerTimeline?: unknown,
 * } | null | undefined} guide
 */
export function isAuthorGuidePage(guide) {
  return Boolean(guide?.portrait || guide?.careerTimeline);
}

/**
 * @param {{
 *   portrait?: unknown,
 *   careerTimeline?: unknown,
 * } | null | undefined} guide
 */
export function articleTasteInlineCtaCopy(guide) {
  return isAuthorGuidePage(guide)
    ? ARTICLE_TASTE_AUTHOR_INLINE_CTA_COPY
    : ARTICLE_TASTE_INLINE_CTA_COPY;
}

/**
 * 0-based group index after which a mid-article taste CTA should render.
 * Short guides keep the entry after the first group. Longer guides place it
 * near the middle without splitting a film group.
 *
 * @param {number | null | undefined} groupCount
 * @returns {number | null}
 */
export function articleTasteCtaAfterGroupIndex(groupCount) {
  const count = Number(groupCount);
  if (!Number.isFinite(count) || count < 1) {
    return null;
  }
  if (count <= 3) {
    return 0;
  }
  return Math.floor(count / 2) - 1;
}

/**
 * Mid-guide placement. Multi-section guides insert after a group break.
 * Single-list guides such as French and Spanish insert after the middle film.
 *
 * @param {Array<{ items?: unknown[] }> | null | undefined} groups
 * @returns {{ groupIndex: number, itemIndex: number | null } | null}
 */
export function articleTasteCtaPlacement(groups) {
  const list = Array.isArray(groups) ? groups : [];
  if (list.length < 1) {
    return null;
  }

  if (list.length === 1) {
    const items = Array.isArray(list[0]?.items) ? list[0].items : [];
    if (items.length < 1) {
      return { groupIndex: 0, itemIndex: null };
    }
    return {
      groupIndex: 0,
      itemIndex: Math.max(0, Math.ceil(items.length / 2) - 1),
    };
  }

  const groupIndex = articleTasteCtaAfterGroupIndex(list.length);
  if (groupIndex == null) {
    return null;
  }
  return { groupIndex, itemIndex: null };
}

/**
 * Article taste CTA: guests, and signed-in viewers with no 7+ rating yet.
 *
 * @param {{
 *   auth?: { email?: string | null } | null,
 *   filmRatings?: Record<string, number | null> | null,
 *   ratingsReady?: boolean,
 * }} [options]
 */
export function shouldShowArticleTasteCta({
  auth = null,
  filmRatings = null,
  ratingsReady = true,
} = {}) {
  if (auth && !ratingsReady) {
    return false;
  }

  if (!auth) {
    return true;
  }

  return !hasLikedHighFilmRating(filmRatings);
}
