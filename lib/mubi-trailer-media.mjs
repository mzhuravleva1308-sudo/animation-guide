/**
 * Resolve a Mubi film trailer page URL to a direct MP4 + poster via Mubi's public API.
 */

const MUBI_API_FILM = "https://api.mubi.com/v3/films";

/**
 * @param {unknown} input
 * @returns {string | null} film slug
 */
export function parseMubiFilmSlug(input) {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./i, "").toLowerCase();
  if (host !== "mubi.com" && !host.endsWith(".mubi.com")) return null;

  const parts = url.pathname.split("/").filter(Boolean);
  const filmsIdx = parts.findIndex((part) => part.toLowerCase() === "films");
  if (filmsIdx < 0 || filmsIdx + 1 >= parts.length) return null;
  const slug = parts[filmsIdx + 1];
  return slug && /^[a-z0-9-]+$/i.test(slug) ? slug.toLowerCase() : null;
}

/**
 * @param {string} slug
 * @param {{ fetchImpl?: typeof fetch }} [options]
 * @returns {Promise<{
 *   slug: string,
 *   pageUrl: string,
 *   mediaUrl: string,
 *   posterUrl: string | null,
 * } | null>}
 */
export async function resolveMubiTrailerMedia(slug, options = {}) {
  const normalized = String(slug ?? "")
    .trim()
    .toLowerCase();
  if (!normalized || !/^[a-z0-9-]+$/.test(normalized)) return null;

  const fetchImpl = options.fetchImpl ?? fetch;
  const response = await fetchImpl(`${MUBI_API_FILM}/${encodeURIComponent(normalized)}`, {
    headers: {
      Accept: "application/json",
      Client: "web",
      "Client-Country": "US",
      "Client-Language": "en",
      "User-Agent": "ResonaleTrailerResolver/1.0",
    },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) return null;

  const data = await response.json();
  const mediaUrl =
    typeof data?.trailer_url === "string" ? data.trailer_url.trim() : "";
  if (!mediaUrl || !/^https:\/\//i.test(mediaUrl)) return null;

  const stills = data?.stills && typeof data.stills === "object" ? data.stills : null;
  const posterUrl =
    (typeof stills?.retina === "string" && stills.retina) ||
    (typeof stills?.standard === "string" && stills.standard) ||
    (typeof data?.still_url === "string" && data.still_url) ||
    null;

  return {
    slug: normalized,
    pageUrl: `https://mubi.com/films/${normalized}/trailer`,
    mediaUrl,
    posterUrl,
  };
}

/**
 * @param {unknown} trailerUrl
 * @param {{ fetchImpl?: typeof fetch }} [options]
 */
export async function resolveMubiTrailerMediaFromUrl(trailerUrl, options = {}) {
  const slug = parseMubiFilmSlug(trailerUrl);
  if (!slug) return null;
  return resolveMubiTrailerMedia(slug, options);
}
