const PRECONNECT_HREFS = [
  "https://www.youtube.com",
  "https://i.ytimg.com",
  "https://www.google.com",
] as const;

let connectionsWarmed = false;
/** Only the first trailer on a page gets an eager hidden iframe (cold YouTube cache). */
let firstPageEmbedWarmStarted = false;

const preloadIframes = new Map<string, HTMLIFrameElement>();

function ensurePreconnect(): void {
  if (connectionsWarmed || typeof document === "undefined") return;
  connectionsWarmed = true;

  for (const href of PRECONNECT_HREFS) {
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

function normalizeYoutubeId(videoId?: string | null): string | null {
  const id = typeof videoId === "string" ? videoId.trim() : "";
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  return id;
}

/**
 * Eagerly warm the first trailer on the page: preconnect + load the embed shell
 * (no autoplay). Modal always creates a fresh autoplay iframe — adopting a
 * hidden player goes stale after a few seconds and makes open *slower*.
 */
export function warmFirstYoutubeEmbedOnPage(videoId?: string | null): void {
  if (typeof document === "undefined") return;
  ensurePreconnect();
  if (firstPageEmbedWarmStarted) return;

  const id = normalizeYoutubeId(videoId);
  if (!id) return;

  firstPageEmbedWarmStarted = true;
  window.requestAnimationFrame(() => {
    window.setTimeout(() => {
      warmYoutubeEmbedConnections(id);
    }, 200);
  });
}

/** Tip sockets + thumbnail, and load the embed player shell in a hidden iframe. */
export function warmYoutubeEmbedConnections(videoId?: string | null): void {
  if (typeof document === "undefined") return;
  ensurePreconnect();

  const id = normalizeYoutubeId(videoId);
  if (!id) return;

  const thumb = youtubeThumbUrl(id);
  if (
    !document.head.querySelector(
      `link[rel="preload"][as="image"][href="${thumb}"]`
    )
  ) {
    const preload = document.createElement("link");
    preload.rel = "preload";
    preload.as = "image";
    preload.href = thumb;
    document.head.appendChild(preload);
  }

  if (preloadIframes.has(id)) return;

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
  preloadIframes.set(id, iframe);
}

export function discardYoutubePreloadIframe(videoId: string): void {
  const iframe = preloadIframes.get(videoId);
  if (!iframe) return;
  preloadIframes.delete(videoId);
  iframe.remove();
}

export { youtubeThumbUrl };
