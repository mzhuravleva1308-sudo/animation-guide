import { GUEST_ONBOARDING_LIKE_RATING } from "./guest-onboarding.mjs";

export const GUEST_ONBOARDING_SCORE_MAX_FILMS = 40;

const PENDING_ID_PATTERN = /^onboarding-\d+-[a-z0-9]+$/i;
const FILM_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * @param {unknown} value
 * @returns {string | null}
 */
export function parseGuestOnboardingScoreJobId(value) {
  if (typeof value !== "string") {
    return null;
  }

  const id = value.trim();
  return PENDING_ID_PATTERN.test(id) ? id : null;
}

/**
 * @param {unknown} value
 * @returns {string[]}
 */
export function uniqueGuestOnboardingFilmIds(value) {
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
    const filmIdKey = filmId.toLowerCase();
    if (!FILM_ID_PATTERN.test(filmIdKey) || seen.has(filmIdKey)) {
      continue;
    }
    seen.add(filmIdKey);
    filmIds.push(filmId);
  }

  return filmIds;
}

/**
 * @param {Iterable<string>} filmIds
 * @returns {string}
 */
export function guestOnboardingFilmIdsKey(filmIds) {
  return [...filmIds]
    .map((filmId) => String(filmId).trim().toLowerCase())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
    .join(",");
}

/**
 * @param {unknown} value
 * @returns {{ id: string, filmIds: string[], rating: number, filmIdsKey: string } | null}
 */
export function parseGuestOnboardingScoreRequest(value) {
  if (!value || typeof value !== "object") {
    return null;
  }

  const payload = /** @type {Record<string, unknown>} */ (value);
  const id = parseGuestOnboardingScoreJobId(payload.id);
  if (!id) {
    return null;
  }

  const filmIds = uniqueGuestOnboardingFilmIds(payload.filmIds);
  if (filmIds.length === 0 || filmIds.length > GUEST_ONBOARDING_SCORE_MAX_FILMS) {
    return null;
  }

  const rating =
    typeof payload.rating === "number" && Number.isInteger(payload.rating)
      ? payload.rating
      : GUEST_ONBOARDING_LIKE_RATING;

  if (rating < 1 || rating > 10) {
    return null;
  }

  return {
    id,
    filmIds,
    rating,
    filmIdsKey: guestOnboardingFilmIdsKey(filmIds),
  };
}

/**
 * @param {Iterable<string> | null | undefined} left
 * @param {Iterable<string> | null | undefined} right
 * @returns {boolean}
 */
export function guestOnboardingFilmIdsMatch(left, right) {
  return guestOnboardingFilmIdsKey(left ?? []) === guestOnboardingFilmIdsKey(right ?? []);
}
