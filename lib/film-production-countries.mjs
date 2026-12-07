/**
 * Normalize and resolve production_countries + primary_country for catalog films.
 *
 * primary_country rules (editorial / research):
 * 1. Main producer / majority financing country
 * 2. Else where the project was creatively led
 * 3. Else director’s country with the core team
 * 4. Else null — never invent for ambiguous co-productions
 *
 * Automated import/backfill only auto-sets primary when there is exactly one
 * country (or an explicit primary that belongs to the list).
 */

import {
  normalizeCountryName,
  splitCountries,
} from "./catalog-analytics.mjs";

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
