/**
 * Early-access gate for the Similar directors catalog filter.
 */

export const SIMILAR_DIRECTORS_ALLOWLIST_EMAILS = Object.freeze([
  "mzhuravleva1308@gmail.com",
]);

export const SIMILAR_DIRECTORS_FILTER = "similar-directors";

/**
 * @param {unknown} email
 */
export function normalizeAllowlistEmail(email) {
  return String(email ?? "")
    .trim()
    .toLowerCase();
}

/**
 * @param {unknown} email
 */
export function canAccessSimilarDirectors(email) {
  const normalized = normalizeAllowlistEmail(email);
  if (!normalized) return false;
  return SIMILAR_DIRECTORS_ALLOWLIST_EMAILS.includes(normalized);
}
