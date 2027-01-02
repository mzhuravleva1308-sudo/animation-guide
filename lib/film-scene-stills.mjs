export const MAX_FILM_SCENE_STILLS = 2;

/** Stable identity across TMDB thumbnail sizes and signed URLs for the same file. */
export function sceneStillSourceKey(url) {
  const parsed = new URL(url);
  const path = parsed.hostname === "image.tmdb.org"
    ? parsed.pathname.replace(/^\/t\/p\/[^/]+\//, "/")
    : parsed.pathname;
  return `${parsed.hostname}${path}`;
}

function isStillUrl(value) {
  if (typeof value !== "string" || !/^https:\/\/[^\s\\]+$/i.test(value)) return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** @param {unknown} value @param {unknown[]} [exclude] @returns {string[]} */
export function normalizeFilmSceneStillUrls(value, exclude = []) {
  const seen = new Set(exclude.filter(isStillUrl).map(sceneStillSourceKey));
  const urls = [];
  for (const raw of Array.isArray(value) ? value : []) {
    const url = typeof raw === "string" ? raw.trim() : "";
    if (!isStillUrl(url)) continue;
    const key = sceneStillSourceKey(url);
    if (seen.has(key)) continue;
    seen.add(key);
    urls.push(url);
    if (urls.length === MAX_FILM_SCENE_STILLS) break;
  }
  return urls;
}

/** @param {string} url */
export function sceneStillPreviewUrl(url) {
  return url.replace(/^https:\/\/image\.tmdb\.org\/t\/p\/[^/]+\//, "https://image.tmdb.org/t/p/w300/");
}
