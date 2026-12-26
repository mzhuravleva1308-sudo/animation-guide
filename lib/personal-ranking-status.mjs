/**
 * Catalog status for the signed-in viewer's personal ranking.
 *
 * @typedef {"updating" | "updated"} PersonalRankingStatus
 */

/**
 * @param {Record<string, number | null | undefined> | null | undefined} filmRatings
 * @returns {boolean}
 */
export function hasPersonalFilmRatings(filmRatings) {
  if (!filmRatings || typeof filmRatings !== "object") {
    return false;
  }

  return Object.values(filmRatings).some((rating) => typeof rating === "number");
}

/**
 * @param {{
 *   signedIn?: boolean,
 *   ratingsReady?: boolean,
 *   filmRatings?: Record<string, number | null | undefined> | null,
 *   scoresLastComputedAt?: string | null,
 *   scoreRefreshPending?: boolean,
 *   scoreRebuildPending?: boolean,
 * }} input
 * @returns {PersonalRankingStatus | null}
 */
export function resolvePersonalRankingStatus(input) {
  if (!input.signedIn || input.ratingsReady === false) {
    return null;
  }

  if (!hasPersonalFilmRatings(input.filmRatings)) {
    return null;
  }

  if (input.scoreRefreshPending || input.scoreRebuildPending) {
    return "updating";
  }

  const scoresMs = Date.parse(String(input.scoresLastComputedAt ?? ""));
  if (!Number.isFinite(scoresMs)) {
    return "updating";
  }

  return "updated";
}
