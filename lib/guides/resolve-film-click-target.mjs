/**
 * @typedef {{ "data-guide-click"?: string | null, "data-testid"?: string | null }} FilmClickAncestor
 */

const TEST_ID_TARGETS = {
  "film-watch-availability-button": "watch",
  "film-trailer-link": "trailer",
  "film-card-director-guide-link": "director_guide",
  "film-card-country-guide-link": "country_guide",
  "film-card-guide-link": "catalog_guide",
  "rating-onboarding-hint": "rating_tip",
  "rating-onboarding-hint-dismiss": "rating_tip",
  "film-festival-badges": "festival_badge",
  "film-poster": "poster",
  "film-card-still": "still",
  "film-card-stills": "still",
  "watchlist-button": "watchlist",
  "copyable-film-title": "title_copy",
  "guide-short-trailer-link": "trailer",
  "guide-short-watch-link": "watch",
  "guide-short-poster": "poster",
  "guide-short-film": "card_body",
  "film-card": "card_body",
};

/**
 * Map ancestor attributes on a film/short card to a stable analytics label.
 *
 * @param {FilmClickAncestor[]} ancestors nearest-first
 * @returns {string}
 */
export function resolveFilmClickTargetFromAncestors(ancestors) {
  for (const node of ancestors) {
    const marked = String(node["data-guide-click"] ?? "").trim();
    if (marked) {
      return marked;
    }
  }

  for (const node of ancestors) {
    const testId = String(node["data-testid"] ?? "").trim();
    if (testId && TEST_ID_TARGETS[testId]) {
      return TEST_ID_TARGETS[testId];
    }
  }

  return "unknown";
}

/**
 * @param {EventTarget | null | undefined} target
 * @returns {string}
 */
export function resolveFilmClickTarget(target) {
  if (typeof Element === "undefined" || !(target instanceof Element)) {
    return "unknown";
  }

  /** @type {FilmClickAncestor[]} */
  const ancestors = [];
  let node = /** @type {Element | null} */ (target);
  while (node) {
    ancestors.push({
      "data-guide-click": node.getAttribute("data-guide-click"),
      "data-testid": node.getAttribute("data-testid"),
    });
    const testId = node.getAttribute("data-testid");
    if (testId === "film-card" || testId === "guide-short-film") {
      break;
    }
    node = node.parentElement;
  }

  return resolveFilmClickTargetFromAncestors(ancestors);
}

/**
 * 1-based still index when the click landed on a guide/catalog still.
 *
 * @param {EventTarget | null | undefined} target
 * @returns {number | null}
 */
export function resolveFilmStillIndex(target) {
  if (typeof Element === "undefined" || !(target instanceof Element)) {
    return null;
  }

  let node = /** @type {Element | null} */ (target);
  while (node) {
    const raw = node.getAttribute("data-still-index");
    if (raw) {
      const index = Number(raw);
      return Number.isFinite(index) && index > 0 ? index : null;
    }
    const testId = node.getAttribute("data-testid");
    if (testId === "film-card" || testId === "guide-short-film") {
      break;
    }
    node = node.parentElement;
  }

  return null;
}

/** @deprecated Use resolveFilmClickTargetFromAncestors */
export const resolveGuideFilmClickTargetFromAncestors =
  resolveFilmClickTargetFromAncestors;

/** @deprecated Use resolveFilmClickTarget */
export const resolveGuideFilmClickTarget = resolveFilmClickTarget;
