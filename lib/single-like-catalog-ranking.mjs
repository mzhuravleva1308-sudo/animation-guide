import { LIKED_HIGH_RATING_THRESHOLD } from "./profile-film-scoring.mjs";

/**
 * One liked film in this catalog media — the case Movies like orders can rank
 * immediately, before personal scores finish rebuilding.
 *
 * @param {Array<{ film_id?: string, rating?: number, media_type?: string | null }> | null | undefined} ratings
 * @param {{ scoreMode?: string, sourceMedia?: string, mediaType?: string }} [options]
 * @returns {string | null}
 */
export function findSingleHighLikeFilmId(ratings, options = {}) {
  const scoreMode = options.scoreMode ?? "native";
  const unlockMedia =
    scoreMode === "cross_media"
      ? options.sourceMedia
      : options.mediaType ?? options.sourceMedia;

  const highIds = [];
  for (const item of ratings ?? []) {
    if (!item?.film_id) continue;
    if (Number(item.rating) < LIKED_HIGH_RATING_THRESHOLD) continue;
    if (
      unlockMedia &&
      item.media_type != null &&
      item.media_type !== unlockMedia
    ) {
      continue;
    }
    highIds.push(item.film_id);
  }

  return highIds.length === 1 ? highIds[0] : null;
}

/**
 * Use the precomputed Movies like order while personal scores for this like
 * are still missing. Once scores exist, keep the normal taste ranking.
 *
 * @param {{
 *   mediaType?: string,
 *   scoreMode?: string,
 *   singleLikeFilmId?: string | null,
 *   scoreRows?: unknown[] | null,
 *   scoresUnavailable?: boolean,
 * }} input
 * @returns {boolean}
 */
export function shouldUseSingleLikeCatalogOrder(input) {
  if (input.mediaType !== "animation") {
    return false;
  }
  if (input.scoreMode === "cross_media") {
    return false;
  }
  if (!input.singleLikeFilmId) {
    return false;
  }
  if (input.scoresUnavailable) {
    return true;
  }
  return !Array.isArray(input.scoreRows) || input.scoreRows.length === 0;
}
