/**
 * Catalog status for the signed-in viewer's personal ranking.
 *
 * @typedef {"updating" | "updated"} PersonalRankingStatus
 */

export const PERSONAL_RANKING_UPDATED_VISIBLE_MS = 30_000;

const UPDATED_STORAGE_PREFIX = "animationpre:ranking-updated:";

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
 * Stable key for the current rating set. A new rating starts a new generation
 * so the updated banner can appear again after the next recalculation.
 *
 * @param {Record<string, number | null | undefined> | null | undefined} filmRatings
 * @param {Record<string, number> | null | undefined} ratingUpdatedAtMs
 * @returns {string}
 */
export function buildPersonalRankingGeneration(
  filmRatings,
  ratingUpdatedAtMs
) {
  if (!filmRatings || typeof filmRatings !== "object") {
    return "";
  }

  return Object.keys(filmRatings)
    .filter((filmId) => typeof filmRatings[filmId] === "number")
    .sort()
    .map((filmId) => {
      const rating = filmRatings[filmId];
      const updatedAt = Number(ratingUpdatedAtMs?.[filmId] ?? 0);
      return `${filmId}:${rating}:${Number.isFinite(updatedAt) ? updatedAt : 0}`;
    })
    .join("|");
}

/**
 * @param {string | null | undefined} profileId
 * @param {string | null | undefined} generation
 * @returns {string | null}
 */
export function personalRankingUpdatedStorageKey(profileId, generation) {
  if (!profileId || !generation) {
    return null;
  }
  return `${UPDATED_STORAGE_PREFIX}${profileId}:${generation}`;
}

/**
 * @param {{ getItem?: (key: string) => string | null } | null | undefined} storage
 * @param {string | null | undefined} key
 * @returns {{ seenAt: number | null, dismissed: boolean }}
 */
export function readPersonalRankingUpdatedRecord(storage, key) {
  if (!storage || !key || typeof storage.getItem !== "function") {
    return { seenAt: null, dismissed: false };
  }

  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return { seenAt: null, dismissed: false };
    }
    const parsed = JSON.parse(raw);
    const seenAt = Number(parsed?.seenAt);
    return {
      seenAt: Number.isFinite(seenAt) && seenAt > 0 ? seenAt : null,
      dismissed: parsed?.dismissed === true,
    };
  } catch {
    return { seenAt: null, dismissed: false };
  }
}

/**
 * @param {{ setItem?: (key: string, value: string) => void } | null | undefined} storage
 * @param {string | null | undefined} key
 * @param {{ seenAt?: number | null, dismissed?: boolean }} record
 */
export function writePersonalRankingUpdatedRecord(storage, key, record) {
  if (!storage || !key || typeof storage.setItem !== "function") {
    return;
  }

  try {
    storage.setItem(
      key,
      JSON.stringify({
        seenAt:
          Number.isFinite(Number(record?.seenAt)) && Number(record.seenAt) > 0
            ? Number(record.seenAt)
            : null,
        dismissed: record?.dismissed === true,
      })
    );
  } catch {
    // Private mode or quota — hide still works for this page view.
  }
}

/**
 * Remaining visible time after the banner was first seen. 0 means hide now.
 *
 * @param {{ seenAt?: number | null, dismissed?: boolean } | null | undefined} record
 * @param {number} [now]
 * @returns {number}
 */
export function remainingPersonalRankingUpdatedMs(record, now = Date.now()) {
  if (record?.dismissed) {
    return 0;
  }
  const seenAt = Number(record?.seenAt);
  if (!Number.isFinite(seenAt) || seenAt <= 0) {
    return PERSONAL_RANKING_UPDATED_VISIBLE_MS;
  }
  return Math.max(0, PERSONAL_RANKING_UPDATED_VISIBLE_MS - (now - seenAt));
}

const SCORES_RATING_CLOCK_SKEW_MS = 5_000;

/**
 * @param {Record<string, number | null | undefined> | null | undefined} filmRatings
 * @param {Record<string, number> | null | undefined} ratingUpdatedAtMs
 * @returns {number}
 */
export function latestPersonalRatingUpdatedAtMs(
  filmRatings,
  ratingUpdatedAtMs
) {
  let latest = 0;
  if (!filmRatings || typeof filmRatings !== "object") {
    return latest;
  }

  for (const filmId of Object.keys(filmRatings)) {
    if (typeof filmRatings[filmId] !== "number") {
      continue;
    }
    const updatedAt = Number(ratingUpdatedAtMs?.[filmId] ?? 0);
    if (Number.isFinite(updatedAt) && updatedAt > latest) {
      latest = updatedAt;
    }
  }

  return latest;
}

/**
 * True when stored scores were written after the viewer's current ratings.
 *
 * @param {{
 *   scoresLastComputedAt?: string | null,
 *   filmRatings?: Record<string, number | null | undefined> | null,
 *   ratingUpdatedAtMs?: Record<string, number> | null,
 * }} input
 * @returns {boolean}
 */
export function scoresCoverCurrentRatings(input) {
  const scoresMs = Date.parse(String(input.scoresLastComputedAt ?? ""));
  if (!Number.isFinite(scoresMs)) {
    return false;
  }

  const latestRatingMs = latestPersonalRatingUpdatedAtMs(
    input.filmRatings,
    input.ratingUpdatedAtMs
  );
  if (!latestRatingMs) {
    return true;
  }

  return scoresMs >= latestRatingMs - SCORES_RATING_CLOCK_SKEW_MS;
}

/**
 * @param {{
 *   signedIn?: boolean,
 *   ratingsReady?: boolean,
 *   filmRatings?: Record<string, number | null | undefined> | null,
 *   ratingUpdatedAtMs?: Record<string, number> | null,
 *   scoresLastComputedAt?: string | null,
 *   scoreRefreshPending?: boolean,
 *   scoreRebuildPending?: boolean,
 *   singleLikeRankingReady?: boolean,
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

  if (input.singleLikeRankingReady) {
    return input.scoreRefreshPending ? "updating" : "updated";
  }

  if (input.scoreRefreshPending) {
    return "updating";
  }

  if (scoresCoverCurrentRatings(input)) {
    return "updated";
  }

  if (input.scoreRebuildPending) {
    return "updating";
  }

  const scoresMs = Date.parse(String(input.scoresLastComputedAt ?? ""));
  if (!Number.isFinite(scoresMs)) {
    return "updating";
  }

  return "updating";
}
