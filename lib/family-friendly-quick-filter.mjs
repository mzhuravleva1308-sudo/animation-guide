/**
 * Family-friendly quick_filters token helpers.
 *
 * Public chip: Family-friendly — shared family viewing (parents + kids),
 * not “preschool-only” and not adult/festival-art that children should skip.
 *
 * Optional `films.family_min_age`: recommended minimum child age (3|5|7|9|12).
 */

import { BEST_FAMILY_ANIMATED_MOVIES_GUIDE } from "./guides/best-family-animated-movies.mjs";

export const FAMILY_FRIENDLY_QUICK_FILTER = "family-friendly";

export const FAMILY_FRIENDLY_FILTER_DESCRIPTION =
  "Films suitable for shared family viewing — parents and kids together.";

/** Closed vocabulary for recommended minimum child age. */
export const FAMILY_MIN_AGES = Object.freeze([3, 5, 7, 9, 12]);

const FAMILY_MIN_AGE_SET = new Set(FAMILY_MIN_AGES);

/**
 * @param {unknown} value
 * @returns {3 | 5 | 7 | 9 | 12 | null}
 */
export function normalizeFamilyMinAge(value) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || !FAMILY_MIN_AGE_SET.has(n)) return null;
  return /** @type {3 | 5 | 7 | 9 | 12} */ (n);
}

/**
 * Parse "Ages 3+" / "3+" style labels into the closed age vocabulary.
 * @param {string | null | undefined} text
 * @returns {3 | 5 | 7 | 9 | 12 | null}
 */
export function parseFamilyMinAgeLabel(text) {
  const raw = String(text ?? "");
  const match = raw.match(/\b(?:ages?\s*)?(\d{1,2})\s*\+/i);
  if (!match) return null;
  const n = Number(match[1]);
  if (n <= 3) return 3;
  if (n <= 5) return 5;
  if (n <= 7) return 7;
  if (n <= 9) return 9;
  return 12;
}

/**
 * Extra clear keeps beyond the family guide (exact `films.title` → min age).
 * Used when kid_safety / TMDB leave a known family title unmarked.
 * @type {Readonly<Record<string, 3 | 5 | 7 | 9 | 12>>}
 */
export const EDITORIAL_FAMILY_MIN_AGES = Object.freeze({
  "A New Dawn": 7,
  "Adama: The World of Wind": 12,
  "Big Fish & Begonia": 9,
  ChaO: 7,
  "Ghost Cat Anzu": 7,
  "Her Blue Sky": 12,
  "Look Back": 12,
  "My Life as a Courgette": 9,
  "Poupelle of Chimney Town": 7,
  "Princess Mononoke": 12,
  "Sirocco and the Kingdom of the Winds": 5,
  "The Girl Who Leapt Through Time": 12,
  "The Triplets of Belleville": 9,
  "Even Mice Belong in Heaven": 7,
  "Okko's Inn": 3,
  "Kensuke's Kingdom": 5,
  "Mary Anning": 5,
  "The Imaginary": 5,
  "Tales from the Magic Garden": 3,
  Zarafa: 5,
});

/**
 * Hard omit from Family-friendly even if TMDB / kid_safety would keep.
 * Exact `films.title`.
 */
export const EDITORIAL_FAMILY_EXCLUDES = Object.freeze(
  new Set([
    "Fantastic Planet",
    "Little from the Fish Shop",
    "Ronal Barbaren",
    "Rotzbub",
    "The Old Man Movie",
    "The Weird Kidz",
  ])
);

/**
 * Editorial family-guide titles (exact catalog `films.title`).
 * @returns {Set<string>}
 */
export function familyGuideTitleSet() {
  return new Set(familyGuideAgeByTitle().keys());
}

/**
 * Combined editorial ages: family guide first, then extra keeps.
 * @returns {Map<string, 3 | 5 | 7 | 9 | 12>}
 */
export function editorialFamilyAgeByTitle() {
  const byTitle = familyGuideAgeByTitle();
  for (const [title, age] of Object.entries(EDITORIAL_FAMILY_MIN_AGES)) {
    if (!byTitle.has(title)) byTitle.set(title, age);
  }
  return byTitle;
}

/**
 * Editorial family-guide title → recommended min age from group heading.
 * @returns {Map<string, 3 | 5 | 7 | 9 | 12>}
 */
export function familyGuideAgeByTitle() {
  /** @type {Map<string, 3 | 5 | 7 | 9 | 12>} */
  const byTitle = new Map();
  for (const group of BEST_FAMILY_ANIMATED_MOVIES_GUIDE.groups ?? []) {
    const fromHeading = parseFamilyMinAgeLabel(group.heading);
    for (const film of group.films ?? []) {
      const title = String(film?.title ?? "").trim();
      if (!title) continue;
      const fromNote = parseFamilyMinAgeLabel(film?.note);
      const age = fromNote ?? fromHeading;
      if (age != null) byTitle.set(title, age);
    }
  }
  return byTitle;
}

/**
 * Map US theatrical certification → recommended min age.
 * @param {string | null | undefined} usCertification
 * @returns {3 | 5 | 7 | 9 | 12 | null}
 */
export function familyMinAgeFromUsCertification(usCertification) {
  const cert = String(usCertification ?? "")
    .trim()
    .toUpperCase();
  if (cert === "G") return 3;
  if (cert === "PG") return 5;
  if (cert === "PG-13") return 12;
  return null;
}

/**
 * Light age guess from free-text kid_safety when the film is a family keep.
 * @param {string | null | undefined} kidSafety
 * @returns {3 | 5 | 7 | 9 | 12 | null}
 */
export function familyMinAgeFromKidSafety(kidSafety) {
  const s = String(kidSafety ?? "").toLowerCase();
  if (!s) return null;

  const fromLabel = parseFamilyMinAgeLabel(s);
  if (fromLabel != null) return fromLabel;

  if (/older kids|teen-friendly|teens?\b/.test(s)) return 12;
  if (/war|holocaust|displacement|self-harm|bullying/.test(s)) return 12;
  if (/scary|spooky|frightening|death themes|grief|danger|threat|intense|anxious|grotesque|illness|suspense/.test(s)) {
    return 7;
  }
  if (/family-accessible/.test(s)) return 7;
  if (/family-friendly|mostly family-friendly|^yes$|^family$/.test(s)) return 5;
  return null;
}

/**
 * Deterministic keep/omit from free-text `films.kid_safety`.
 *
 * @param {string | null | undefined} kidSafety
 * @returns {{
 *   decision: "yes" | "no" | "unknown",
 *   confidence: "high" | "medium" | "low" | "none",
 *   reason: string | null,
 *   family_min_age: 3 | 5 | 7 | 9 | 12 | null,
 * }}
 */
export function assessFamilyFriendlyFromKidSafety(kidSafety) {
  const raw = String(kidSafety ?? "").trim();
  const s = raw.toLowerCase();
  if (!s) {
    return {
      decision: "unknown",
      confidence: "none",
      reason: null,
      family_min_age: null,
    };
  }

  if (s === "yes" || s === "family") {
    return {
      decision: "yes",
      confidence: "high",
      reason: `kid_safety=${raw}`,
      family_min_age: familyMinAgeFromKidSafety(raw) ?? 5,
    };
  }

  if (
    s.startsWith("family-friendly") ||
    s.startsWith("mostly family-friendly") ||
    /\bfamily-friendly\b/.test(s)
  ) {
    return {
      decision: "yes",
      confidence: "high",
      reason: `kid_safety=${raw}`,
      family_min_age: familyMinAgeFromKidSafety(raw) ?? 5,
    };
  }

  if (s.startsWith("family-accessible")) {
    if (/adult reflection/.test(s)) {
      return {
        decision: "no",
        confidence: "medium",
        reason: `kid_safety adult-reflection=${raw}`,
        family_min_age: null,
      };
    }
    return {
      decision: "yes",
      confidence: "medium",
      reason: `kid_safety family-accessible=${raw}`,
      family_min_age: familyMinAgeFromKidSafety(raw) ?? 7,
    };
  }

  if (s === "no") {
    return {
      decision: "no",
      confidence: "high",
      reason: `kid_safety=${raw}`,
      family_min_age: null,
    };
  }

  if (
    /adult only|graphic violence|holocaust|self-harm|sexual content|sexual threat|psychological horror/.test(
      s
    )
  ) {
    return {
      decision: "no",
      confidence: "high",
      reason: `kid_safety hard-no=${raw}`,
      family_min_age: null,
    };
  }

  if (
    /^(adults|adult themes|adult tone|adult-leaning|adult war|adult historical|adult emotional|adult ideas|teens?\s*\/\s*adults|teen\/adult|teens\s*\/\s*adults|very heavy|heavy themes|war themes|political themes|political and|bullying|fantasy violence|dark fairy-tale|abstract unsettling|teen themes)/.test(
      s
    )
  ) {
    return {
      decision: "no",
      confidence: "high",
      reason: `kid_safety adult/heavy=${raw}`,
      family_min_age: null,
    };
  }

  if (
    /\b(adults|adult themes|adult tone|adult-leaning|teen\/adult|teens?\s*\/\s*adults|older kids\s*\/\s*adults)\b/.test(
      s
    ) && !/\bfamily-friendly\b/.test(s)
  ) {
    return {
      decision: "no",
      confidence: "high",
      reason: `kid_safety adult/teen-leaning=${raw}`,
      family_min_age: null,
    };
  }

  return {
    decision: "unknown",
    confidence: "low",
    reason: `kid_safety inconclusive=${raw}`,
    family_min_age: null,
  };
}

/**
 * TMDB signals → keep/omit/unknown (+ age from US cert when possible).
 *
 * @param {{
 *   genres?: string[] | null,
 *   usCertification?: string | null,
 * }} input
 */
export function assessFamilyFriendlyFromTmdb(input) {
  const genres = (input.genres ?? []).map((g) => String(g).toLowerCase());
  const hasFamily = genres.includes("family");
  const cert = String(input.usCertification ?? "")
    .trim()
    .toUpperCase();
  const ageFromCert = familyMinAgeFromUsCertification(cert);

  if (cert === "NC-17" || cert === "R") {
    return {
      decision: /** @type {"no"} */ ("no"),
      confidence: /** @type {"high"} */ ("high"),
      reason: `tmdb US cert ${cert}`,
      family_min_age: null,
    };
  }

  if (
    (cert === "G" || cert === "PG") &&
    (hasFamily || genres.includes("animation"))
  ) {
    return {
      decision: /** @type {"yes"} */ ("yes"),
      confidence: /** @type {"high"} */ ("high"),
      reason: `tmdb US ${cert}${hasFamily ? " + Family genre" : ""}`,
      family_min_age: ageFromCert,
    };
  }

  if (hasFamily && (cert === "PG-13" || !cert)) {
    return {
      decision: /** @type {"yes"} */ ("yes"),
      confidence: /** @type {"medium"} */ ("medium"),
      reason: `tmdb Family genre${cert ? ` + ${cert}` : ""}`,
      family_min_age: ageFromCert ?? (cert === "PG-13" ? 12 : 5),
    };
  }

  if (cert === "PG-13" && !hasFamily) {
    return {
      decision: /** @type {"unknown"} */ ("unknown"),
      confidence: /** @type {"low"} */ ("low"),
      reason: "tmdb PG-13 without Family genre",
      family_min_age: null,
    };
  }

  return {
    decision: /** @type {"unknown"} */ ("unknown"),
    confidence: /** @type {"none"} */ ("none"),
    reason: null,
    family_min_age: null,
  };
}

/**
 * Merge a family-friendly decision into existing quick_filters.
 *
 * @param {unknown} existing
 * @param {boolean} include
 * @returns {string[]}
 */
export function withFamilyFriendlyQuickFilter(existing, include) {
  const raw = Array.isArray(existing) ? existing : [];
  /** @type {string[]} */
  const next = [];
  const seen = new Set();
  for (const item of raw) {
    const token = String(item ?? "")
      .trim()
      .toLowerCase();
    if (!token || seen.has(token)) continue;
    if (token === FAMILY_FRIENDLY_QUICK_FILTER) continue;
    seen.add(token);
    next.push(token);
  }
  if (include) {
    next.push(FAMILY_FRIENDLY_QUICK_FILTER);
  }
  return next;
}
