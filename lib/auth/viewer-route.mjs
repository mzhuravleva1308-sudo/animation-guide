import { isSupabaseAuthTokenCookie } from "../supabase/cookie-options.mjs";

export const VIEWER_ROUTE_PREFIX = "/signed-in";

const PUBLIC_PATHS_WITHOUT_VIEWER_CHROME = new Set([
  "/privacy",
  "/contact",
  "/lab/hero",
  "/festivals/2026",
]);

/**
 * Public pages whose cached HTML currently paints guest account chrome.
 * Signed-in refreshes must not reuse that HTML.
 *
 * @param {string} pathname
 */
export function isPersonalizedPublicPath(pathname) {
  if (PUBLIC_PATHS_WITHOUT_VIEWER_CHROME.has(pathname)) {
    return false;
  }
  if (pathname === "/" || pathname === "/guides" || pathname === "/festivals") {
    return true;
  }
  return pathname.startsWith("/guides/") || pathname.startsWith("/festivals/");
}

/**
 * @param {string} pathname
 */
export function viewerPathForPublicPath(pathname) {
  return pathname === "/"
    ? VIEWER_ROUTE_PREFIX
    : `${VIEWER_ROUTE_PREFIX}${pathname}`;
}

/**
 * @param {string} pathname
 */
export function publicPathFromViewerPath(pathname) {
  if (pathname === VIEWER_ROUTE_PREFIX) {
    return "/";
  }
  if (pathname.startsWith(`${VIEWER_ROUTE_PREFIX}/`)) {
    return pathname.slice(VIEWER_ROUTE_PREFIX.length);
  }
  return null;
}

/**
 * @param {{ name: string; value?: string }[]} cookies
 */
export function requestHasSupabaseAuthCookie(cookies) {
  return cookies.some(
    (cookie) =>
      isSupabaseAuthTokenCookie(cookie.name) && Boolean(cookie.value)
  );
}
