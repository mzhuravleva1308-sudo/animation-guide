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

type TrailerProvider = "youtube" | "vimeo" | "html5";

type PreparedTrailerPlayer = {
  key: string;
  provider: TrailerProvider;
  videoId: string;
  iframe?: HTMLIFrameElement;
  video?: HTMLVideoElement;
  host: HTMLElement;
  ready: boolean;
  mediaUrl?: string;
  // YouTube IFrame API player, when available.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ytPlayer?: any;
  // Vimeo Player API instance, when available.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  vimeoPlayer?: any;
};

const preparedPlayers = new Map<string, PreparedTrailerPlayer>();

let youtubeApiPromise: Promise<void> | null = null;
let vimeoApiPromise: Promise<void> | null = null;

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
  options: { autoplay?: boolean; muted?: boolean } = {}
) {
  const params = new URLSearchParams({
    rel: "0",
    playsinline: "1",
    enablejsapi: "1",
  });
  if (typeof window !== "undefined" && window.location?.origin) {
    params.set("origin", window.location.origin);
  }
  if (options.autoplay) {
    params.set("autoplay", "1");
  }
  // Explicit mute flag: mobile browsers often ignore unmuted autoplay without a
  // sticky gesture / Player API play() call.
  if (options.muted === true) {
    params.set("mute", "1");
  } else if (options.muted === false) {
    params.set("mute", "0");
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
  // Always set muted explicitly — omitting it is treated as muted on some mobile WebViews.
  params.set("muted", options.muted ? "1" : "0");
  return `https://player.vimeo.com/video/${encodeURIComponent(
    videoId
  )}?${params.toString()}`;
}

function trailerPlayerKey(provider: TrailerProvider, videoId: string): string {
  return `${provider}:${videoId}`;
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

function loadScript(src: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof document === "undefined") {
      reject(new Error("no document"));
      return;
    }
    const existing = document.getElementById(id) as HTMLScriptElement | null;
    if (existing) {
      if (existing.dataset.loaded === "1") {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error(`Failed to load ${src}`)),
        { once: true }
      );
      return;
    }
    const script = document.createElement("script");
    script.id = id;
    script.src = src;
    script.async = true;
    script.addEventListener(
      "load",
      () => {
        script.dataset.loaded = "1";
        resolve();
      },
      { once: true }
    );
    script.addEventListener(
      "error",
      () => reject(new Error(`Failed to load ${src}`)),
      { once: true }
    );
    document.head.appendChild(script);
  });
}

function ensureYoutubeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  if (w.YT?.Player) return Promise.resolve();
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve, reject) => {
    const prior = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      try {
        if (typeof prior === "function") prior();
      } finally {
        resolve();
      }
    };
    loadScript("https://www.youtube.com/iframe_api", "youtube-iframe-api").catch(
      reject
    );
    // API may already be mid-load from another copy of the script.
    const started = Date.now();
    const poll = window.setInterval(() => {
      if (w.YT?.Player) {
        window.clearInterval(poll);
        resolve();
      } else if (Date.now() - started > 15000) {
        window.clearInterval(poll);
        reject(new Error("YouTube API timeout"));
      }
    }, 50);
  });

  return youtubeApiPromise;
}

function ensureVimeoApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  if (w.Vimeo?.Player) return Promise.resolve();
  if (vimeoApiPromise) return vimeoApiPromise;

  vimeoApiPromise = loadScript(
    "https://player.vimeo.com/api/player.js",
    "vimeo-player-api"
  ).then(() => {
    if (!w.Vimeo?.Player) throw new Error("Vimeo API missing after load");
  });

  return vimeoApiPromise;
}

function buildBareIframe(options: {
  provider: TrailerProvider;
  videoId: string;
  title: string;
  autoplay: boolean;
  muted: boolean;
}): HTMLIFrameElement {
  const { provider, videoId, title, autoplay, muted } = options;
  const iframe = document.createElement("iframe");
  iframe.title = `${title} trailer`;
  iframe.src =
    provider === "vimeo"
      ? vimeoEmbedSrc(videoId, {
          autoplay,
          muted,
          preload: true,
        })
      : youtubeEmbedSrc(videoId, { autoplay, muted });
  iframe.allow =
    provider === "vimeo"
      ? "autoplay; fullscreen; picture-in-picture; encrypted-media"
      : "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.allowFullscreen = true;
  iframe.style.cssText = "width:100%;height:100%;border:0;";
  iframe.dataset.trailerPlayer = trailerPlayerKey(provider, videoId);
  return iframe;
}

/**
 * Prepare a player inside `host` before the tap finishes loading media.
 * Never move the iframe after attach — relocating reloads it and drops iOS gestures.
 */
function buildHtml5Video(options: {
  mediaUrl: string;
  title: string;
  posterUrl?: string | null;
}): HTMLVideoElement {
  const video = document.createElement("video");
  video.controls = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.src = options.mediaUrl;
  if (options.posterUrl) video.poster = options.posterUrl;
  video.setAttribute("title", `${options.title} — Trailer`);
  video.style.cssText = "width:100%;height:100%;border:0;background:#000;object-fit:contain;";
  video.dataset.trailerPlayer = trailerPlayerKey("html5", options.mediaUrl);
  return video;
}

function normalizeTrailerId(
  provider: TrailerProvider,
  videoId: string
): string | null {
  if (provider === "html5") {
    const id = String(videoId ?? "").trim();
    return id || null;
  }
  if (provider === "vimeo") return normalizeVimeoId(videoId);
  return normalizeYoutubeId(videoId);
}

function hostContainsPlayer(
  host: HTMLElement,
  prepared: PreparedTrailerPlayer
): boolean {
  if (prepared.video) return host.contains(prepared.video);
  if (prepared.iframe) return host.contains(prepared.iframe);
  return false;
}

export function warmTrailerPlayerInHost(options: {
  provider: TrailerProvider;
  videoId: string;
  title: string;
  host: HTMLElement;
  mediaUrl?: string | null;
  posterUrl?: string | null;
}): void {
  if (typeof document === "undefined") return;
  const { provider, title, host } = options;
  const id = normalizeTrailerId(provider, options.videoId);
  if (!id) return;

  const key = trailerPlayerKey(provider, id);
  const existing = preparedPlayers.get(key);
  if (existing) {
    const node = existing.video ?? existing.iframe;
    if (existing.host !== host && node && !host.contains(node)) {
      // Already living in another host — leave it (avoid reload).
      return;
    }
    if (node && !host.contains(node)) {
      host.appendChild(node);
      existing.host = host;
    }
    return;
  }

  // Clear stale children from a previous video in this host.
  while (host.firstChild) host.removeChild(host.firstChild);

  if (provider === "html5") {
    const mediaUrl = String(options.mediaUrl ?? "").trim();
    if (!mediaUrl) return;
    const video = buildHtml5Video({
      mediaUrl,
      title,
      posterUrl: options.posterUrl,
    });
    video.id = `trailer-player-html5-${id.replace(/[^a-z0-9_-]+/gi, "").slice(0, 48)}`;
    host.appendChild(video);
    preparedPlayers.set(key, {
      key,
      provider,
      videoId: id,
      video,
      host,
      ready: true,
      mediaUrl,
    });
    return;
  }

  if (provider === "youtube") ensureYoutubePreconnect();
  else ensureVimeoPreconnect();

  const iframe = buildBareIframe({
    provider,
    videoId: id,
    title,
    autoplay: false,
    muted: false,
  });
  iframe.id = `trailer-player-${provider}-${id}`;
  host.appendChild(iframe);

  const prepared: PreparedTrailerPlayer = {
    key,
    provider,
    videoId: id,
    iframe,
    host,
    ready: false,
  };
  preparedPlayers.set(key, prepared);

  if (provider === "youtube") {
    void ensureYoutubeApi()
      .then(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const YT = (window as any).YT;
        if (!YT?.Player || !preparedPlayers.has(key)) return;
        prepared.ytPlayer = new YT.Player(iframe, {
          events: {
            onReady: () => {
              const current = preparedPlayers.get(key);
              if (current) current.ready = true;
            },
          },
        });
      })
      .catch(() => {
        // Fallback path uses autoplay URL params on click.
        const current = preparedPlayers.get(key);
        if (current) current.ready = true;
      });
    return;
  }

  void ensureVimeoApi()
    .then(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const Vimeo = (window as any).Vimeo;
      if (!Vimeo?.Player || !preparedPlayers.has(key)) return;
      const player = new Vimeo.Player(iframe);
      prepared.vimeoPlayer = player;
      void player
        .ready()
        .then(() => {
          const current = preparedPlayers.get(key);
          if (current) current.ready = true;
        })
        .catch(() => {
          const current = preparedPlayers.get(key);
          if (current) current.ready = true;
        });
    })
    .catch(() => {
      const current = preparedPlayers.get(key);
      if (current) current.ready = true;
    });
}

/**
 * Must run inside the user-gesture turn (after flushSync mounts the host).
 * Returns true when a play command was issued.
 */
export function playTrailerPlayerInHost(options: {
  provider: TrailerProvider;
  videoId: string;
  title: string;
  host: HTMLElement;
  mediaUrl?: string | null;
  posterUrl?: string | null;
}): boolean {
  if (typeof document === "undefined") return false;
  const { provider, title, host } = options;
  const id = normalizeTrailerId(provider, options.videoId);
  if (!id) return false;

  const key = trailerPlayerKey(provider, id);
  let prepared = preparedPlayers.get(key);

  if (provider === "html5") {
    const mediaUrl = String(options.mediaUrl ?? prepared?.mediaUrl ?? "").trim();
    if (!mediaUrl) return false;
    if (!prepared || !hostContainsPlayer(host, prepared) || !prepared.video) {
      while (host.firstChild) host.removeChild(host.firstChild);
      const video = buildHtml5Video({
        mediaUrl,
        title,
        posterUrl: options.posterUrl,
      });
      host.appendChild(video);
      prepared = {
        key,
        provider,
        videoId: id,
        video,
        host,
        ready: true,
        mediaUrl,
      };
      preparedPlayers.set(key, prepared);
    }
    const video = prepared.video;
    if (!video) return false;
    try {
      video.muted = false;
      video.currentTime = 0;
      void video.play();
      return true;
    } catch {
      return false;
    }
  }

  if (!prepared || !prepared.iframe || !host.contains(prepared.iframe)) {
    // Cold path: create autoplay unmuted iframe once, in the final host.
    while (host.firstChild) host.removeChild(host.firstChild);
    const iframe = buildBareIframe({
      provider,
      videoId: id,
      title,
      autoplay: true,
      muted: false,
    });
    host.appendChild(iframe);
    prepared = {
      key,
      provider,
      videoId: id,
      iframe,
      host,
      ready: false,
    };
    preparedPlayers.set(key, prepared);

    if (provider === "youtube") {
      void ensureYoutubeApi()
        .then(() => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const YT = (window as any).YT;
          if (!YT?.Player || !preparedPlayers.has(key)) return;
          prepared!.ytPlayer = new YT.Player(iframe, {
            events: {
              onReady: (event: { target: { unMute: () => void; playVideo: () => void } }) => {
                const current = preparedPlayers.get(key);
                if (current) current.ready = true;
                try {
                  event.target.unMute();
                  event.target.playVideo();
                } catch {
                  /* ignore */
                }
              },
            },
          });
        })
        .catch(() => {});
    } else {
      void ensureVimeoApi()
        .then(() => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const Vimeo = (window as any).Vimeo;
          if (!Vimeo?.Player || !preparedPlayers.has(key)) return;
          const player = new Vimeo.Player(iframe);
          prepared!.vimeoPlayer = player;
          void player.setMuted(false);
          void player.setVolume(1);
          void player.play();
          prepared!.ready = true;
        })
        .catch(() => {});
    }
    return true;
  }

  // Prepared path (best for iOS): API play inside the gesture turn.
  if (provider === "youtube" && prepared.ytPlayer?.playVideo) {
    try {
      prepared.ytPlayer.unMute?.();
      prepared.ytPlayer.setVolume?.(100);
      prepared.ytPlayer.seekTo?.(0, true);
      prepared.ytPlayer.playVideo();
      return true;
    } catch {
      /* fall through */
    }
  }

  if (provider === "vimeo" && prepared.vimeoPlayer) {
    try {
      void prepared.vimeoPlayer.setMuted(false);
      void prepared.vimeoPlayer.setVolume(1);
      void prepared.vimeoPlayer.play();
      return true;
    } catch {
      /* fall through */
    }
  }

  // Iframe present but Player API not ready yet: replace with an autoplay
  // unmuted embed in this same gesture turn (do not poke src on a bound player).
  try {
    prepared.ytPlayer?.destroy?.();
    void prepared.vimeoPlayer?.unload?.();
  } catch {
    /* ignore */
  }
  prepared.iframe?.remove();
  preparedPlayers.delete(key);

  while (host.firstChild) host.removeChild(host.firstChild);
  const iframe = buildBareIframe({
    provider,
    videoId: id,
    title,
    autoplay: true,
    muted: false,
  });
  host.appendChild(iframe);
  preparedPlayers.set(key, {
    key,
    provider,
    videoId: id,
    iframe,
    host,
    ready: false,
  });
  return true;
}

function postMessagePause(iframe: HTMLIFrameElement | undefined, provider: TrailerProvider) {
  if (!iframe?.contentWindow) return;
  try {
    if (provider === "youtube") {
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: "command", func: "pauseVideo", args: [] }),
        "*"
      );
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: "command", func: "mute", args: [] }),
        "*"
      );
      return;
    }
    if (provider === "vimeo") {
      iframe.contentWindow.postMessage(JSON.stringify({ method: "pause" }), "*");
      iframe.contentWindow.postMessage(
        JSON.stringify({ method: "setVolume", value: 0 }),
        "*"
      );
    }
  } catch {
    /* ignore */
  }
}

/**
 * Stop audible playback immediately. Falls back to resetting the embed when the
 * Player API never bound (common after the autoplay-iframe cold path).
 */
export function pauseTrailerPlayer(options: {
  provider: TrailerProvider;
  videoId: string;
  title?: string;
}): void {
  const id = normalizeTrailerId(options.provider, options.videoId);
  if (!id) return;
  const key = trailerPlayerKey(options.provider, id);
  const prepared = preparedPlayers.get(key);
  if (!prepared) return;

  try {
    prepared.ytPlayer?.pauseVideo?.();
    prepared.ytPlayer?.mute?.();
    void prepared.vimeoPlayer?.pause?.();
    void prepared.vimeoPlayer?.setVolume?.(0);
    if (prepared.video) {
      prepared.video.pause();
      prepared.video.currentTime = 0;
    }
  } catch {
    /* ignore */
  }

  postMessagePause(prepared.iframe, options.provider);

  // Always drop autoplay on close. The Player API may be missing after the
  // autoplay-iframe cold path, and pauseVideo alone is not reliable enough.
  if (
    (options.provider === "youtube" || options.provider === "vimeo") &&
    prepared.iframe
  ) {
    const title = options.title?.trim() || "Trailer";
    try {
      prepared.ytPlayer?.destroy?.();
      void prepared.vimeoPlayer?.unload?.();
    } catch {
      /* ignore */
    }
    prepared.ytPlayer = undefined;
    prepared.vimeoPlayer = undefined;
    prepared.ready = false;
    try {
      prepared.iframe.src = buildBareIframe({
        provider: options.provider,
        videoId: id,
        title,
        autoplay: false,
        muted: true,
      }).src;
    } catch {
      /* ignore */
    }
  }
}

export function destroyTrailerPlayer(options: {
  provider: TrailerProvider;
  videoId: string;
}): void {
  const id = normalizeTrailerId(options.provider, options.videoId);
  if (!id) return;
  const key = trailerPlayerKey(options.provider, id);
  const prepared = preparedPlayers.get(key);
  if (!prepared) return;
  try {
    prepared.ytPlayer?.destroy?.();
    void prepared.vimeoPlayer?.unload?.();
    prepared.video?.pause?.();
  } catch {
    /* ignore */
  }
  prepared.iframe?.remove();
  prepared.video?.remove();
  preparedPlayers.delete(key);
}

export function vimeoWatchUrl(videoId: string) {
  return `https://vimeo.com/${encodeURIComponent(videoId)}`;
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
 * (no autoplay). Modal playback uses a host-bound prepared player.
 */
export function warmFirstYoutubeEmbedOnPage(videoId?: string | null): void {
  if (typeof document === "undefined") return;
  ensureYoutubePreconnect();
  if (firstYoutubeEmbedWarmStarted) return;

  const id = normalizeYoutubeId(videoId);
  if (!id) return;

  firstYoutubeEmbedWarmStarted = true;
  void ensureYoutubeApi().catch(() => {});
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
  void ensureVimeoApi().catch(() => {});
  void resolveVimeoThumbUrl(id);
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
  void ensureYoutubeApi().catch(() => {});

  const id = normalizeYoutubeId(videoId);
  if (!id) return;

  preloadImage(youtubeThumbUrl(id));

  if (preloadIframes.has(`yt:${id}`)) return;

  const iframe = document.createElement("iframe");
  iframe.src = youtubeEmbedSrc(id, { autoplay: false, muted: false });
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
  void ensureVimeoApi().catch(() => {});

  const id = normalizeVimeoId(videoId);
  if (!id) return;

  void resolveVimeoThumbUrl(id);

  if (preloadIframes.has(`vimeo:${id}`)) return;

  // Keep a small but non-1px frame — some players skip media preload when tiny.
  const iframe = document.createElement("iframe");
  iframe.src = vimeoEmbedSrc(id, { autoplay: false, muted: false, preload: true });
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
