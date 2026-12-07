const YOUTUBE_PRECONNECT_HREFS = [
  "https://www.youtube.com",
  "https://i.ytimg.com",
  "https://www.google.com",
] as const;

const VIMEO_PRECONNECT_HREFS = [
  "https://player.vimeo.com",
  "https://i.vimeocdn.com",
  "https://f.vimeocdn.com",
  "https://vod-progressive.akamaized.net",
] as const;

let youtubeConnectionsWarmed = false;
let vimeoConnectionsWarmed = false;
/** First YouTube / Vimeo trailer on a page each get an eager hidden iframe. */
let firstYoutubeEmbedWarmStarted = false;
let firstVimeoEmbedWarmStarted = false;

const preloadIframes = new Map<string, HTMLIFrameElement>();
const vimeoThumbCache = new Map<string, string>();
const vimeoThumbInflight = new Map<string, Promise<string | null>>();

function appendPreconnect(hrefs: readonly string[]): void {
  if (typeof document === "undefined") return;
  for (const href of hrefs) {
    const existing = document.head.querySelector(
      `link[rel="preconnect"][href="${href}"]`
    );
    if (existing) continue;
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = href;
    link.crossOrigin = "anonymous";
    document.head.appendChild(link);
  }
}

function ensureYoutubePreconnect(): void {
  if (youtubeConnectionsWarmed) return;
  youtubeConnectionsWarmed = true;
  appendPreconnect(YOUTUBE_PRECONNECT_HREFS);
}

function ensureVimeoPreconnect(): void {
  if (vimeoConnectionsWarmed) return;
  vimeoConnectionsWarmed = true;
  appendPreconnect(VIMEO_PRECONNECT_HREFS);
}

function youtubeThumbUrl(videoId: string) {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

export function youtubeEmbedSrc(
  videoId: string,
  options: { autoplay?: boolean } = {}
) {
  const params = new URLSearchParams({
    rel: "0",
    playsinline: "1",
    enablejsapi: "1",
  });
  if (options.autoplay) {
    params.set("autoplay", "1");
  }
  return `https://www.youtube.com/embed/${encodeURIComponent(
    videoId
  )}?${params.toString()}`;
}

export function vimeoEmbedSrc(
  videoId: string,
  options: { autoplay?: boolean; muted?: boolean; preload?: boolean } = {}
) {
  const params = new URLSearchParams({
    title: "0",
    byline: "0",
    portrait: "0",
    playsinline: "1",
    // Load first segments ASAP so click → play feels closer to YouTube.
    preload: options.preload === false ? "metadata" : "auto",
  });
  if (options.autoplay) {
    params.set("autoplay", "1");
  }
  // Default unmuted. Pass muted:true only as a no-gesture fallback.
  if (options.muted) {
    params.set("muted", "1");
  }
  return `https://player.vimeo.com/video/${encodeURIComponent(
    videoId
  )}?${params.toString()}`;
}

type PreparedModalIframe = {
  key: string;
  iframe: HTMLIFrameElement;
};

/** Created synchronously in the click handler so unmuted autoplay keeps user gesture. */
let preparedModalIframe: PreparedModalIframe | null = null;

function trailerModalKey(
  provider: "youtube" | "vimeo",
  videoId: string
): string {
  return `${provider}:${videoId}`;
}

function buildTrailerIframe(options: {
  provider: "youtube" | "vimeo";
  videoId: string;
  title: string;
  muted?: boolean;
}): HTMLIFrameElement {
  const { provider, videoId, title, muted = false } = options;
  const iframe = document.createElement("iframe");
  iframe.title = `${title} trailer`;
  iframe.src =
    provider === "vimeo"
      ? vimeoEmbedSrc(videoId, {
          autoplay: true,
          muted,
          preload: true,
        })
      : youtubeEmbedSrc(videoId, { autoplay: true });
  iframe.allow =
    provider === "vimeo"
      ? "autoplay; fullscreen; picture-in-picture; encrypted-media"
      : "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.allowFullscreen = true;
  iframe.style.cssText = "width:100%;height:100%;border:0;";
  return iframe;
}

/**
 * Must run inside the click handler (same turn as user activation) so Vimeo
 * unmuted autoplay is allowed. Append to the document immediately, then
 * TrailerLightbox moves the same iframe into the modal host.
 */
export function prepareTrailerModalIframe(options: {
  provider: "youtube" | "vimeo";
  videoId: string;
  title: string;
}): void {
  if (typeof document === "undefined") return;
  const { provider, videoId, title } = options;
  const id =
    provider === "vimeo"
      ? normalizeVimeoId(videoId)
      : normalizeYoutubeId(videoId);
  if (!id) return;

  if (preparedModalIframe) {
    preparedModalIframe.iframe.remove();
    preparedModalIframe = null;
  }

  const iframe = buildTrailerIframe({
    provider,
    videoId: id,
    title,
    muted: false,
  });
  // Park in the DOM during the click turn so unmuted autoplay is granted.
  iframe.style.cssText =
    "position:fixed;width:1px;height:1px;left:-100vw;top:0;opacity:0;pointer-events:none;border:0;";
  document.body.appendChild(iframe);

  preparedModalIframe = {
    key: trailerModalKey(provider, id),
    iframe,
  };
}

export function takePreparedTrailerModalIframe(options: {
  provider: "youtube" | "vimeo";
  videoId: string;
}): HTMLIFrameElement | null {
  const { provider, videoId } = options;
  const id =
    provider === "vimeo"
      ? normalizeVimeoId(videoId)
      : normalizeYoutubeId(videoId);
  if (!id || !preparedModalIframe) return null;
  if (preparedModalIframe.key !== trailerModalKey(provider, id)) return null;
  const iframe = preparedModalIframe.iframe;
  preparedModalIframe = null;
  return iframe;
}

export function vimeoWatchUrl(videoId: string) {
  return `https://vimeo.com/${encodeURIComponent(videoId)}`;
}

function normalizeYoutubeId(videoId?: string | null): string | null {
  const id = typeof videoId === "string" ? videoId.trim() : "";
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  return id;
}

function normalizeVimeoId(videoId?: string | null): string | null {
  const id = typeof videoId === "string" ? videoId.trim() : "";
  if (!id || !/^\d+$/.test(id)) return null;
  return id;
}

function preloadImage(href: string): void {
  if (typeof document === "undefined") return;
  if (
    document.head.querySelector(`link[rel="preload"][as="image"][href="${href}"]`)
  ) {
    return;
  }
  const preload = document.createElement("link");
  preload.rel = "preload";
  preload.as = "image";
  preload.href = href;
  document.head.appendChild(preload);
}

/** Resolve + cache a Vimeo poster via public oEmbed (no API key). */
export async function resolveVimeoThumbUrl(
  videoId?: string | null
): Promise<string | null> {
  const id = normalizeVimeoId(videoId);
  if (!id) return null;
  const cached = vimeoThumbCache.get(id);
  if (cached) return cached;

  const inflight = vimeoThumbInflight.get(id);
  if (inflight) return inflight;

  const request = (async () => {
    try {
      const url = new URL("https://vimeo.com/api/oembed.json");
      url.searchParams.set("url", `https://vimeo.com/${id}`);
      url.searchParams.set("width", "1280");
      const res = await fetch(url.toString(), { mode: "cors" });
      if (!res.ok) return null;
      const data = (await res.json()) as { thumbnail_url?: string };
      const thumb =
        typeof data.thumbnail_url === "string" ? data.thumbnail_url.trim() : "";
      if (!thumb) return null;
      vimeoThumbCache.set(id, thumb);
      preloadImage(thumb);
      return thumb;
    } catch {
      return null;
    } finally {
      vimeoThumbInflight.delete(id);
    }
  })();

  vimeoThumbInflight.set(id, request);
  return request;
}

export function getCachedVimeoThumbUrl(videoId?: string | null): string | null {
  const id = normalizeVimeoId(videoId);
  if (!id) return null;
  return vimeoThumbCache.get(id) ?? null;
}

/**
 * Eagerly warm the first trailer on the page: preconnect + load the embed shell
 * (no autoplay). Modal always creates a fresh autoplay iframe — adopting a
 * hidden player goes stale after a few seconds (YouTube pauses offscreen media)
 * and feels slower. Vimeo still benefits from the player JS / CDN warm.
 */
export function warmFirstYoutubeEmbedOnPage(videoId?: string | null): void {
  if (typeof document === "undefined") return;
  ensureYoutubePreconnect();
  if (firstYoutubeEmbedWarmStarted) return;

  const id = normalizeYoutubeId(videoId);
  if (!id) return;

  firstYoutubeEmbedWarmStarted = true;
  window.requestAnimationFrame(() => {
    window.setTimeout(() => {
      warmYoutubeEmbedConnections(id);
    }, 200);
  });
}

export function warmFirstVimeoEmbedOnPage(videoId?: string | null): void {
  if (typeof document === "undefined") return;
  ensureVimeoPreconnect();
  if (firstVimeoEmbedWarmStarted) return;

  const id = normalizeVimeoId(videoId);
  if (!id) return;

  firstVimeoEmbedWarmStarted = true;
  window.requestAnimationFrame(() => {
    window.setTimeout(() => {
      warmVimeoEmbedConnections(id);
    }, 150);
  });
}

/** Tip sockets + thumbnail, and load the embed player shell in a hidden iframe. */
export function warmYoutubeEmbedConnections(videoId?: string | null): void {
  if (typeof document === "undefined") return;
  ensureYoutubePreconnect();

  const id = normalizeYoutubeId(videoId);
  if (!id) return;

  preloadImage(youtubeThumbUrl(id));

  if (preloadIframes.has(`yt:${id}`)) return;

  const iframe = document.createElement("iframe");
  iframe.src = youtubeEmbedSrc(id, { autoplay: false });
  iframe.title = "YouTube trailer preload";
  iframe.tabIndex = -1;
  iframe.setAttribute("aria-hidden", "true");
  iframe.allow =
    "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.style.cssText =
    "position:fixed;width:1px;height:1px;left:-100vw;top:0;opacity:0;pointer-events:none;border:0;";
  document.body.appendChild(iframe);
  preloadIframes.set(`yt:${id}`, iframe);
}

export function warmVimeoEmbedConnections(videoId?: string | null): void {
  if (typeof document === "undefined") return;
  ensureVimeoPreconnect();

  const id = normalizeVimeoId(videoId);
  if (!id) return;

  void resolveVimeoThumbUrl(id);

  if (preloadIframes.has(`vimeo:${id}`)) return;

  // Keep a small but non-1px frame — some players skip media preload when tiny.
  const iframe = document.createElement("iframe");
  iframe.src = vimeoEmbedSrc(id, { autoplay: false, preload: true });
  iframe.title = "Vimeo trailer preload";
  iframe.tabIndex = -1;
  iframe.setAttribute("aria-hidden", "true");
  iframe.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
  iframe.style.cssText =
    "position:fixed;width:320px;height:180px;left:-9999px;top:0;opacity:0;pointer-events:none;border:0;";
  document.body.appendChild(iframe);
  preloadIframes.set(`vimeo:${id}`, iframe);
}

export function discardYoutubePreloadIframe(videoId: string): void {
  const key = `yt:${videoId}`;
  const iframe = preloadIframes.get(key) ?? preloadIframes.get(videoId);
  if (!iframe) return;
  preloadIframes.delete(key);
  preloadIframes.delete(videoId);
  iframe.remove();
}

export { youtubeThumbUrl };
