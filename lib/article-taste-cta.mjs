import { hasLikedHighFilmRating } from "./rating-onboarding.mjs";

export const ARTICLE_TASTE_CTA_COPY = {
  headingLines: [
    "Finding great animation is one thing.",
    "Finding what you'll love is another.",
  ],
  body: "Rate a few films you've watched, and Resonale will help you find your next favorites.",
  ctaLabel: "Discover more of what you love",
};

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
