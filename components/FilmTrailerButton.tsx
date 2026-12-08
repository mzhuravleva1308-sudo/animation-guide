"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { captureAnalyticsEvent } from "@/lib/analytics";
import { parseMubiFilmSlug } from "@/lib/mubi-trailer-media.mjs";
import {
  pauseTrailerPlayer,
  playTrailerPlayerInHost,
  warmFirstVimeoEmbedOnPage,
  warmFirstYoutubeEmbedOnPage,
  warmTrailerPlayerInHost,
  warmVimeoEmbedConnections,
  warmYoutubeEmbedConnections,
  vimeoWatchUrl,
} from "@/lib/youtube-embed-warmup";
import {
  parseVimeoVideoId,
  parseYoutubeVideoId,
} from "@/lib/youtube-trailer-availability.mjs";
import TrackedExternalLink from "@/components/TrackedExternalLink";
import TrailerLightbox, {
  type TrailerLightboxProvider,
} from "@/components/TrailerLightbox";

type FilmTrailerButtonProps = {
  filmId: string;
  filmTitle: string;
  trailerUrl: string;
  trailerVideoId?: string | null;
  variant?: "overlay" | "inline";
  /**
   * Prefer in-page lightbox for YouTube / Vimeo / Mubi. Falls back to a new
   * tab only when the URL cannot be played in-modal.
   */
  openMode?: "modal" | "external";
  /** Override default button classes (e.g. guide short outline style). */
  className?: string;
  testId?: string;
  analyticsProvider?: string;
};

type Html5Media = {
  mediaUrl: string;
  posterUrl: string | null;
  pageUrl: string;
};

const overlayClassName =
  "pointer-events-auto inline-flex w-max max-w-full cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#1A1B2E] px-3.5 py-1.5 text-sm font-medium leading-none text-white shadow-sm transition hover:bg-[#2f3040]";
const inlineClassName =
  "inline-flex w-max max-w-full cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#1A1B2E] px-3 py-1.5 text-sm font-medium leading-none text-white transition hover:bg-[#2f3040]";

function PlayIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 fill-current"
    >
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function resolveVimeoId(
  trailerUrl: string,
  trailerVideoId?: string | null
): string | null {
  const fromUrl = parseVimeoVideoId(trailerUrl);
  if (fromUrl) return fromUrl;
  const field =
    typeof trailerVideoId === "string" ? trailerVideoId.trim() : "";
  if (!field) return null;
  if (/^\d+$/.test(field)) return field;
  return parseVimeoVideoId(field);
}

async function fetchHtml5TrailerMedia(trailerUrl: string): Promise<Html5Media | null> {
  const response = await fetch(
    `/api/trailer-media?url=${encodeURIComponent(trailerUrl)}`,
    { headers: { Accept: "application/json" } }
  );
  if (!response.ok) return null;
  const data = (await response.json()) as {
    mediaUrl?: string;
    posterUrl?: string | null;
    pageUrl?: string;
  };
  const mediaUrl = typeof data.mediaUrl === "string" ? data.mediaUrl.trim() : "";
  if (!mediaUrl) return null;
  return {
    mediaUrl,
    posterUrl: typeof data.posterUrl === "string" ? data.posterUrl : null,
    pageUrl:
      typeof data.pageUrl === "string" && data.pageUrl
        ? data.pageUrl
        : trailerUrl,
  };
}

export default function FilmTrailerButton({
  filmId,
  filmTitle,
  trailerUrl,
  trailerVideoId = null,
  variant = "inline",
  openMode = "modal",
  className: classNameOverride,
  testId = "film-trailer-link",
  analyticsProvider = "film_card_trailer",
}: FilmTrailerButtonProps) {
  const [open, setOpen] = useState(false);
  const [shellMounted, setShellMounted] = useState(false);
  const [html5Media, setHtml5Media] = useState<Html5Media | null>(null);
  const [html5Failed, setHtml5Failed] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const html5PromiseRef = useRef<Promise<Html5Media | null> | null>(null);
  const fromField =
    typeof trailerVideoId === "string" ? trailerVideoId.trim() : "";
  const youtubeId =
    (fromField && parseYoutubeVideoId(fromField)) ||
    parseYoutubeVideoId(trailerUrl);
  const vimeoId = youtubeId
    ? null
    : resolveVimeoId(trailerUrl, trailerVideoId);
  const mubiSlug =
    youtubeId || vimeoId ? null : parseMubiFilmSlug(trailerUrl);

  const provider: TrailerLightboxProvider | null = youtubeId
    ? "youtube"
    : vimeoId
      ? "vimeo"
      : mubiSlug && !html5Failed
        ? "html5"
        : null;
  const videoId = youtubeId || vimeoId || (mubiSlug ? `mubi:${mubiSlug}` : null);
  const className =
    classNameOverride ??
    (variant === "overlay" ? overlayClassName : inlineClassName);
  const watchUrl = youtubeId
    ? `https://www.youtube.com/watch?v=${youtubeId}`
    : vimeoId
      ? vimeoWatchUrl(vimeoId)
      : html5Media?.pageUrl || trailerUrl;
  const useModal =
    openMode === "modal" &&
    ((provider === "youtube" || provider === "vimeo"
      ? Boolean(videoId)
      : false) ||
      (provider === "html5" && Boolean(mubiSlug)));

  const close = useCallback(() => {
    if (provider && videoId) {
      pauseTrailerPlayer({ provider, videoId, title: filmTitle });
    }
    setOpen(false);
  }, [filmTitle, provider, videoId]);

  const ensureHtml5Media = useCallback(async () => {
    if (!mubiSlug || html5Failed) return null;
    if (html5Media) return html5Media;
    if (!html5PromiseRef.current) {
      html5PromiseRef.current = fetchHtml5TrailerMedia(trailerUrl)
        .then((media) => {
          if (!media) {
            setHtml5Failed(true);
            return null;
          }
          setHtml5Media(media);
          return media;
        })
        .catch(() => {
          setHtml5Failed(true);
          return null;
        })
        .finally(() => {
          html5PromiseRef.current = null;
        });
    }
    return html5PromiseRef.current;
  }, [html5Failed, html5Media, mubiSlug, trailerUrl]);

  const warmIntoHost = useCallback(
    (media?: Html5Media | null) => {
      if (!provider || !videoId || !hostRef.current) return;
      if (provider === "html5") {
        const resolved = media ?? html5Media;
        if (!resolved) return;
        warmTrailerPlayerInHost({
          provider,
          videoId,
          title: filmTitle,
          host: hostRef.current,
          mediaUrl: resolved.mediaUrl,
          posterUrl: resolved.posterUrl,
        });
        return;
      }
      warmTrailerPlayerInHost({
        provider,
        videoId,
        title: filmTitle,
        host: hostRef.current,
      });
    },
    [filmTitle, html5Media, provider, videoId]
  );

  const ensureShellAndWarm = useCallback(() => {
    if (!provider || !videoId) return;
    if (provider === "youtube") {
      warmYoutubeEmbedConnections(videoId);
    } else if (provider === "vimeo") {
      warmVimeoEmbedConnections(videoId);
    } else {
      void ensureHtml5Media().then((media) => {
        if (!media) return;
        if (!shellMounted) setShellMounted(true);
        warmIntoHost(media);
      });
      return;
    }
    if (!shellMounted) {
      flushSync(() => setShellMounted(true));
    }
    warmIntoHost();
  }, [
    ensureHtml5Media,
    provider,
    shellMounted,
    videoId,
    warmIntoHost,
  ]);

  useEffect(() => {
    if (!useModal || !mubiSlug || html5Media || html5Failed) return;
    void ensureHtml5Media();
  }, [ensureHtml5Media, html5Failed, html5Media, mubiSlug, useModal]);

  useEffect(() => {
    if (!useModal || !videoId || !provider) return;
    // Page-level: warm API/preconnect once — do not mount a player per card.
    if (provider === "youtube") {
      warmFirstYoutubeEmbedOnPage(videoId);
    } else if (provider === "vimeo") {
      warmFirstVimeoEmbedOnPage(videoId);
    }
  }, [provider, useModal, videoId]);

  // After the lightbox shell mounts (on hover/focus/click only), warm its host.
  useEffect(() => {
    if (!shellMounted) return;
    warmIntoHost();
  }, [shellMounted, warmIntoHost]);

  if (!useModal || !provider || !videoId || (provider === "html5" && html5Failed)) {
    return (
      <TrackedExternalLink
        href={trailerUrl}
        target="_blank"
        rel="noreferrer"
        data-testid={testId}
        data-guide-click="trailer"
        eventName="trailer_link_clicked"
        eventProperties={{
          film_id: filmId,
          film_title: filmTitle,
          provider: analyticsProvider,
          open_mode: "external",
        }}
        className={className}
      >
        <PlayIcon />
        <span>Trailer</span>
      </TrackedExternalLink>
    );
  }

  return (
    <>
      <button
        type="button"
        data-testid={testId}
        data-guide-click="trailer"
        className={className}
        onPointerEnter={ensureShellAndWarm}
        onPointerDown={(event) => {
          event.stopPropagation();
          ensureShellAndWarm();
        }}
        onFocus={ensureShellAndWarm}
        onClick={(event) => {
          event.stopPropagation();
          const playWithMedia = (media?: Html5Media | null) => {
            if (!shellMounted) {
              flushSync(() => setShellMounted(true));
            }
            flushSync(() => setOpen(true));
            const host = hostRef.current;
            if (host) {
              playTrailerPlayerInHost({
                provider,
                videoId,
                title: filmTitle,
                host,
                mediaUrl: media?.mediaUrl ?? html5Media?.mediaUrl,
                posterUrl: media?.posterUrl ?? html5Media?.posterUrl,
              });
            }
            captureAnalyticsEvent("trailer_link_clicked", {
              film_id: filmId,
              film_title: filmTitle,
              provider: analyticsProvider,
              open_mode: "modal",
              trailer_provider: provider,
              source_path: window.location.pathname,
            });
          };

          if (provider === "html5" && !html5Media) {
            void ensureHtml5Media().then((media) => {
              if (!media) {
                window.open(trailerUrl, "_blank", "noopener,noreferrer");
                return;
              }
              playWithMedia(media);
            });
            return;
          }

          playWithMedia(html5Media);
        }}
      >
        <PlayIcon />
        <span>Trailer</span>
      </button>
      {shellMounted ? (
        <TrailerLightbox
          title={filmTitle}
          provider={provider}
          videoId={videoId}
          watchUrl={watchUrl}
          open={open}
          onClose={close}
          posterUrl={html5Media?.posterUrl ?? null}
          onHostReady={(host) => {
            hostRef.current = host;
            warmIntoHost();
          }}
        />
      ) : null}
    </>
  );
}
