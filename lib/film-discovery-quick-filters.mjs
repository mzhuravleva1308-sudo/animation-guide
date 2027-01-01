/**
 * Discovery staging helpers for public catalog quick filters.
 *
 * Manual tokens mirror films.quick_filters / film-import-batch.schema.json:
 *   sci-fi | sarcasm | family-friendly | for-adults | cultures | connection (Light) | distance (Shadow) | landscapes
 * Derived chips (stop-motion from technique, recent from year) are computed
 * at display time — same rules as lib/quick-film-filters.ts.
 */

import { discoveryHasFestival } from "./film-discovery-festival-participation.mjs";
import {
  FOR_ADULTS_LABEL,
  FOR_ADULTS_QUICK_FILTER,
} from "./quick-film-filters.mjs";

export const DISCOVERY_QUICK_FILTER_TOKENS = Object.freeze([
  "sci-fi",
  "sarcasm",
  "family-friendly",
  FOR_ADULTS_QUICK_FILTER,
  "cultures",
  "connection",
  "distance",
  "landscapes",
]);

const TOKEN_SET = new Set(DISCOVERY_QUICK_FILTER_TOKENS);

/** UI labels for admin review (same as public QuickFilters chips). */
export const DISCOVERY_QUICK_FILTER_LABELS = Object.freeze({
  "sci-fi": "Sci-Fi",
  sarcasm: "Sarcasm",
  "family-friendly": "Family-friendly",
  [FOR_ADULTS_QUICK_FILTER]: FOR_ADULTS_LABEL,
  cultures: "Cultures",
  connection: "Light",
  distance: "Shadow",
  landscapes: "Landscapes",
  "stop-motion": "Stop motion",
  recent: "Recent",
  festival: "Festival",
  "award-winners": "Award winners",
});

const STOP_MOTION_TERMS = Object.freeze([
  "stop motion",
  "stop-motion",
  "stopmotion",
  "clay",
  "claymation",
  "plasticine",
  "puppet",
  "puppetry",
  "object animation",
  "object-animation",
]);

/**
 * @param {string | null | undefined} technique
 */
export function isStopMotionTechnique(technique) {
  const value = String(technique ?? "").toLowerCase();
  return STOP_MOTION_TERMS.some((term) => value.includes(term));
}

/**
 * @param {number | null | undefined} year
 * @param {number} [nowYear]
 */
export function isRecentFilmYear(year, nowYear = new Date().getFullYear()) {
  if (typeof year !== "number" || !Number.isFinite(year)) return false;
  return year >= nowYear - 2 && year <= nowYear;
}

/**
 * Normalize manual quick_filters to the closed production vocabulary.
 * connection and distance are mutually exclusive; if both present, drop both
 * (middle / uncertain) rather than guessing.
 *
 * @param {unknown} value
 * @returns {string[]}
 */
export function normalizeDiscoveryQuickFilters(value) {
  const raw = Array.isArray(value) ? value : [];
  /** @type {string[]} */
  const tokens = [];
  const seen = new Set();
  for (const item of raw) {
    const token = String(item ?? "")
      .trim()
      .toLowerCase();
    if (!TOKEN_SET.has(token) || seen.has(token)) continue;
    seen.add(token);
    tokens.push(token);
  }
  if (seen.has("connection") && seen.has("distance")) {
    return tokens.filter((t) => t !== "connection" && t !== "distance");
  }
  return tokens;
}

/**
 * Human-readable labels for stored manual quick_filters tokens.
 * @param {unknown} value
 * @returns {string[]}
 */
export function formatDiscoveryQuickFilterLabels(value) {
  return normalizeDiscoveryQuickFilters(value).map(
    (token) =>
      DISCOVERY_QUICK_FILTER_LABELS[
        /** @type {keyof typeof DISCOVERY_QUICK_FILTER_LABELS} */ (token)
      ] ?? token
  );
}

/**
 * Prompt rules for content curator — match import-batch contract, do not invent
 * new Light/Shadow/Sarcasm criteria.
 */
export function buildQuickFiltersPromptSection() {
  return `
CATALOG quick_filters (manual tokens only — same as public Sci-Fi / Sarcasm / Family-friendly / For adults / Cultures / Light / Shadow):
Allowed tokens ONLY: "sci-fi", "sarcasm", "family-friendly", "${FOR_ADULTS_QUICK_FILTER}", "cultures", "connection", "distance".
- "sci-fi": stories shaped by technology, space, imagined futures (same meaning as the public Sci-Fi chip).
- "sarcasm": Darkly funny films with dry irony, cynicism and bite. Require a clear sarcastic / caustic / black-humor-with-edge tone. Do NOT use for merely absurd, chaotic, quirky, or dark comedies without that bite.
- "family-friendly" (public chip: Family-friendly): suitable for shared family viewing — parents and kids watching together. Mild peril, spooky fairy-tale moments, or gentle grief are OK when the overall tone stays family. Omit adult-only, graphic violence, sexual content, Holocaust-primary, self-harm-primary, or primarily adult festival / arthouse films that children should skip. Not the same as “preschool-only” — older-kids family classics still qualify.
- "${FOR_ADULTS_QUICK_FILTER}" (public chip: ${FOR_ADULTS_LABEL}): animated films made primarily for adult audiences. This is not a content rating or the inverse of family-friendly. Use only with clear evidence of the intended audience; a dark tone, mature content, an age rating, or a missing family tag does not establish this on its own. Omit when unsure or when the film primarily targets teens or families.
- "cultures" (public chip: Cultures): only clear keeps — films whose main value is learning how people in a specific culture live, think, relate, and see the world. Not stories that merely happen outside Europe. Culture-learning test: after watching, name the concrete cultural texture the viewer gained.
  Required axes (omit "cultures" unless ALL are clearly yes — no borderline / "maybe"):
  1) Cultural authenticity (MANDATORY): everyday life, relationships, traditions, values, and social norms feel plausible and lived-in. Not caricature, tourist postcard, outsider costume, or production country alone. Researched outsider gaze can pass only when local culture remains the subject (not a substitute for Western clichés).
  2) Cultural specificity: the film is about that culture's world, not décor / exotic backdrop / interchangeable setting.
  3) Cultural immersion + cognitive value: strong payoff for understanding cultural life (family, social norms, city/village texture, faith, gender roles, community). Prefer autobiographical or deeply rooted social texture.
  Hard omit (even if authentic history): war chronology, soldier/reporter memory, refugee odyssey as the main point, historical tragedy/repression with thin everyday culture, abstract universal allegory, fictional "Europe-like" worlds that only borrow a local language/studio, authorial retellings that package another culture as folklore spectacle without clear culture-learning keep.
  Folklore/myth path (rare, clear keeps only): epic/myth that teaches a culture's traditional literary worldview from inside the tradition (e.g. Shahnameh). Not French/Western children's folklore adaptations of "Africa" or similar.
  When assigning "cultures", put a concrete culture binding in copy_notes, e.g. "Côte d'Ivoire — 1970s Abidjan / Yopougon everyday urban life" (never just "Africa" or "Asia").
- "connection": Light chip — more warmth, connection, emotional closeness.
- "distance": Shadow chip — more distance, isolation, emotional darkness.
Rules:
- connection and distance are mutually exclusive. If the film is in the middle, omit BOTH.
- sci-fi, sarcasm, family-friendly, ${FOR_ADULTS_QUICK_FILTER}, and cultures may stand alone or combine with connection OR distance.
- Do NOT invent other tokens. Do NOT store stop-motion / recent / festival / award-winners here (those are derived: stop-motion from technique, recent from year, festival from Resonale major festival claims/awards, award-winners from festival_recognitions).
- Prefer [] over guessing. If the keep is not clearly 🟢-level on authenticity and culture-learning value, omit "cultures".
`.trim();
}

/**
 * Admin preview pills: derived + proposed manual tokens.
 *
 * @param {{
 *   year?: number | null,
 *   technique?: string | null,
 *   quick_filters?: string[] | null,
 *   has_festival?: boolean | null,
 *   festival_claims?: unknown,
 *   festival_recognitions?: unknown,
 * }} film
 * @returns {{ id: string, label: string, source: "derived" | "proposed" }[]}
 */
export function buildDiscoveryCatalogFilterPills(film) {
  /** @type {{ id: string, label: string, source: "derived" | "proposed" }[]} */
  const pills = [];
  if (isRecentFilmYear(film.year)) {
    pills.push({
      id: "recent",
      label: DISCOVERY_QUICK_FILTER_LABELS.recent,
      source: "derived",
    });
  }
  if (isStopMotionTechnique(film.technique)) {
    pills.push({
      id: "stop-motion",
      label: DISCOVERY_QUICK_FILTER_LABELS["stop-motion"],
      source: "derived",
    });
  }
  // Festival filter: Resonale major festivals only.
  if (discoveryHasFestival(film)) {
    pills.push({
      id: "festival",
      label: DISCOVERY_QUICK_FILTER_LABELS.festival,
      source: "derived",
    });
  }
  // Award winners: staging AI uses "winner"; catalog chip uses verified major awards
  // (grand_prize / winner / jury_prize / honourable mention).
  if (
    Array.isArray(film.festival_recognitions) &&
    film.festival_recognitions.some((row) => {
      if (!row || typeof row !== "object") return false;
      const type = String(row.recognition_type ?? "").toLowerCase();
      const result = String(row.award_result ?? "").toLowerCase();
      if (type && type !== "award") return false;
      return (
        result === "winner" ||
        result === "grand_prize" ||
        result === "jury_prize" ||
        result === "mention"
      );
    })
  ) {
    pills.push({
      id: "award-winners",
      label: DISCOVERY_QUICK_FILTER_LABELS["award-winners"],
      source: "derived",
    });
  }
  for (const token of normalizeDiscoveryQuickFilters(film.quick_filters)) {
    pills.push({
      id: token,
      label:
        DISCOVERY_QUICK_FILTER_LABELS[
          /** @type {keyof typeof DISCOVERY_QUICK_FILTER_LABELS} */ (token)
        ] ?? token,
      source: "proposed",
    });
  }
  return pills;
}
