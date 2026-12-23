import { GUEST_ONBOARDING_LIKE_RATING } from "./guest-onboarding.mjs";

export const PENDING_ONBOARDING_RATINGS_STORAGE_KEY =
  "animationpre:pending-onboarding-ratings";
export const PENDING_ONBOARDING_RATINGS_APPLIED_ID_STORAGE_KEY =
  "animationpre:pending-onboarding-ratings-applied-id";
export const PENDING_ONBOARDING_RATINGS_COOKIE_NAME =
  "animationpre-pending-onboarding-ratings";

/**
 * @typedef {{ id: string, filmIds: string[], rating: number }} PendingOnboardingRatings
 */

/**
 * @param {string} prefix
 * @returns {string}
 */
export function createPendingOnboardingRatingsId(prefix = "onboarding") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * @param {unknown} value
 * @returns {string[]}
 */
function uniqueFilmIds(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  const seen = new Set();
  /** @type {string[]} */
  const filmIds = [];

  for (const entry of value) {
    if (typeof entry !== "string") {
      continue;
    }
    const filmId = entry.trim();
    if (!filmId || seen.has(filmId)) {
      continue;
    }
    seen.add(filmId);
    filmIds.push(filmId);
  }

  return filmIds;
}

/**
 * @param {unknown} value
 * @returns {PendingOnboardingRatings | null}
 */
export function parsePendingOnboardingRatings(value) {
  if (!value || typeof value !== "object") {
    return null;
  }

  const payload = /** @type {Record<string, unknown>} */ (value);
  if (typeof payload.id !== "string" || payload.id.trim().length === 0) {
    return null;
  }

  const filmIds = uniqueFilmIds(payload.filmIds);
  if (filmIds.length === 0) {
    return null;
  }

  const rating =
    typeof payload.rating === "number" && Number.isFinite(payload.rating)
      ? payload.rating
      : GUEST_ONBOARDING_LIKE_RATING;

  if (rating < 1 || rating > 10) {
    return null;
  }

  return {
    id: payload.id,
    filmIds,
    rating,
  };
}

/**
 * @param {Iterable<string>} filmIds
 * @param {number} [rating]
 * @returns {PendingOnboardingRatings | null}
 */
export function createPendingOnboardingRatings(
  filmIds,
  rating = GUEST_ONBOARDING_LIKE_RATING
) {
  return parsePendingOnboardingRatings({
    id: createPendingOnboardingRatingsId(),
    filmIds: [...filmIds],
    rating,
  });
}

/**
 * @param {Storage | null | undefined} storage
 * @returns {PendingOnboardingRatings | null}
 */
export function readPendingOnboardingRatings(storage) {
  if (!storage) {
    return null;
  }

  const raw = storage.getItem(PENDING_ONBOARDING_RATINGS_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return parsePendingOnboardingRatings(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * @param {Storage | null | undefined} storage
 * @param {PendingOnboardingRatings} pending
 */
export function storePendingOnboardingRatings(storage, pending) {
  if (!storage) {
    return;
  }

  storage.setItem(
    PENDING_ONBOARDING_RATINGS_STORAGE_KEY,
    JSON.stringify(pending)
  );
}

/**
 * @param {Storage | null | undefined} storage
 */
export function clearPendingOnboardingRatings(storage) {
  if (!storage) {
    return;
  }

  storage.removeItem(PENDING_ONBOARDING_RATINGS_STORAGE_KEY);
}

/**
 * @param {Storage | null | undefined} storage
 * @returns {string | null}
 */
export function readAppliedPendingOnboardingRatingsId(storage) {
  if (!storage) {
    return null;
  }

  const value = storage.getItem(
    PENDING_ONBOARDING_RATINGS_APPLIED_ID_STORAGE_KEY
  );
  return value && value.length > 0 ? value : null;
}

/**
 * @param {Storage | null | undefined} storage
 * @param {string} pendingId
 */
export function markPendingOnboardingRatingsApplied(storage, pendingId) {
  if (!storage) {
    return;
  }

  storage.setItem(
    PENDING_ONBOARDING_RATINGS_APPLIED_ID_STORAGE_KEY,
    pendingId
  );
  storage.removeItem(PENDING_ONBOARDING_RATINGS_STORAGE_KEY);
}

/**
 * @param {Storage | null | undefined} storage
 * @param {PendingOnboardingRatings | null | undefined} pending
 * @returns {boolean}
 */
export function shouldApplyPendingOnboardingRatings(storage, pending) {
  if (!pending) {
    return false;
  }

  return readAppliedPendingOnboardingRatingsId(storage) !== pending.id;
}
