/**
 * Animation ranking uses mood + material + storytelling for every viewer.
 * Kept as a function so older allowlist call sites stay valid.
 */

export const ANIMATION_THREE_AXIS_ALLOWLIST_EMAILS = Object.freeze([]);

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
export function canAccessAnimationThreeAxis(_email) {
  return true;
}
