/**
 * Normalize and resolve production_countries + primary_country for catalog films.
 *
 * Research priority for primary_country (high → low reliability):
 * 1. Officially stated majority co-production country
 * 2. Main share of financing
 * 3. Lead producing company
 * 4. Country of creative initiative for the project
 * 5. Director’s country and core team (weakest signal)
 *
 * Do NOT use as deciding signals on their own:
 * - TMDB / list order of countries or companies
 * - Mere presence of a company or fund (not majority financing)
 * - Count of companies from a country
 *
 * If still ambiguous after these criteria → primary_country = null.
 * Automated import/backfill only auto-sets primary when there is exactly one
 * country (or an explicit primary that belongs to the list).
 */

import {
  normalizeCountryName,
  splitCountries,
} from "./catalog-analytics.mjs";

/**
 * Canonical research brief for filling primary_country on co-productions.
 * @type {string}
 */
export const PRIMARY_COUNTRY_RESEARCH_BRIEF = [
  "Determine primary_country for a co-production using this priority only:",
  "1. Officially stated majority co-production (highest reliability).",
  "2. Main share of financing (high) — only with evidence of relative financial contributions.",
  "3. Lead producing company — only when the company's leading production role is established, not mere participation.",
  "4. Country of creative initiative for the project (medium).",
  "5. Director’s country and core team (weakest; never high confidence from nationality alone).",
  "",
  "Evidence and confidence requirements:",
  "- Never infer majority production status from the order of countries or companies in a list.",
  "- The presence of a production company or funding institution does not establish majority financing.",
  "- Use majority_co_production only when a reliable source explicitly identifies a majority production country or provides comparative production shares.",
  "- Use financing only when there is evidence of the relative financial contributions.",
  "- Use lead_producer only when the company's leading production role is established, not merely its participation.",
  "- Director nationality alone is insufficient for high confidence.",
  "- Every high-confidence result must include a direct supporting quotation and a valid source URL.",
  "- If the evidence is indirect, assign medium confidence.",
  "- If reliable sources conflict, set primary_country null, confidence none, research_status conflict (manual review).",
  "- If no country can be reliably established, return null with research_status inconclusive.",
  "- Never fabricate percentages, quotations, URLs, or production roles.",
  "- Distinguish research errors (research_status error) from genuinely inconclusive research.",
  "- primary_country must be one of production_countries, or null.",
].join("\n");

/**
 * @param {string | string[] | null | undefined} value
 * @returns {string[]}
 */
export function normalizeProductionCountries(value) {
  return splitCountries(value);
}

/**
 * @param {string[]} productionCountries
 * @param {string | null | undefined} [explicitPrimary]
 * @returns {string | null}
 */
export function resolvePrimaryCountry(productionCountries, explicitPrimary) {
  const list = Array.isArray(productionCountries)
    ? productionCountries.filter(Boolean)
    : [];
  if (list.length === 0) {
    return null;
  }

  const explicit =
    normalizeCountryName(explicitPrimary) ??
    (String(explicitPrimary ?? "").trim() || null);
  if (explicit && list.some((country) => country === explicit)) {
    return explicit;
  }

  if (list.length === 1) {
    return list[0];
  }

  // Ambiguous co-production without an editorial primary → leave unset.
  return null;
}

/**
 * Build catalog write fields from import countries (+ optional primary).
 *
 * @param {{
 *   countries?: string[] | null,
 *   primary_country?: string | null,
 * }} film
 * @returns {{
 *   production_countries: string[],
 *   primary_country: string | null,
 *   country: string | null,
 * }}
 */
export function buildFilmCountryWriteFields(film) {
  const production_countries = normalizeProductionCountries(
    film?.countries ?? film?.production_countries ?? []
  );
  const primary_country = resolvePrimaryCountry(
    production_countries,
    film?.primary_country
  );
  const country =
    production_countries.length > 0 ? production_countries.join(", ") : null;

  return { production_countries, primary_country, country };
}

/**
 * Prefer stored production_countries; fall back to legacy country string.
 *
 * @param {{
 *   production_countries?: string[] | null,
 *   country?: string | null,
 * } | null | undefined} film
 * @returns {string[]}
 */
export function listFilmProductionCountries(film) {
  if (Array.isArray(film?.production_countries) && film.production_countries.length > 0) {
    return normalizeProductionCountries(film.production_countries);
  }
  return normalizeProductionCountries(film?.country);
}

/**
 * Prefer stored primary_country; single-country lists imply that country.
 *
 * @param {{
 *   primary_country?: string | null,
 *   production_countries?: string[] | null,
 *   country?: string | null,
 * } | null | undefined} film
 * @returns {string | null}
 */
export function getFilmPrimaryCountry(film) {
  const stored =
    normalizeCountryName(film?.primary_country) ??
    (String(film?.primary_country ?? "").trim() || null);
  const productionCountries = listFilmProductionCountries(film);
  if (stored && productionCountries.includes(stored)) {
    return stored;
  }
  if (productionCountries.length === 1) {
    return productionCountries[0];
  }
  return stored && productionCountries.length === 0 ? stored : null;
}

/**
 * @param {string | null | undefined} message
 */
export function isMissingProductionCountriesColumnError(message) {
  const text = String(message ?? "");
  return (
    /production_countries|primary_country/i.test(text) &&
    /(does not exist|could not find|schema cache|column)/i.test(text)
  );
}
