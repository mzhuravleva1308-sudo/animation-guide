"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { captureAnalyticsEvent } from "@/lib/analytics";
import {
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
  /** `modal` = in-page YouTube/Vimeo lightbox. */
  openMode?: "modal" | "external";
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

export default function FilmTrailerButton({
  filmId,
  filmTitle,
  trailerUrl,
  trailerVideoId = null,
  variant = "inline",
  openMode = "external",
}: FilmTrailerButtonProps) {
  const [open, setOpen] = useState(false);
  const [shellMounted, setShellMounted] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const fromField =
    typeof trailerVideoId === "string" ? trailerVideoId.trim() : "";
  const youtubeId =
    (fromField && parseYoutubeVideoId(fromField)) ||
    parseYoutubeVideoId(trailerUrl);
  const vimeoId = youtubeId
    ? null
    : resolveVimeoId(trailerUrl, trailerVideoId);
  const provider: TrailerLightboxProvider | null = youtubeId
    ? "youtube"
    : vimeoId
      ? "vimeo"
      : null;
  const videoId = youtubeId || vimeoId;
  const className = variant === "overlay" ? overlayClassName : inlineClassName;
  const watchUrl = youtubeId
    ? `https://www.youtube.com/watch?v=${youtubeId}`
    : vimeoId
      ? vimeoWatchUrl(vimeoId)
      : trailerUrl;
  const useModal = openMode === "modal" && Boolean(provider && videoId);

  const close = useCallback(() => setOpen(false), []);

  const warmIntoHost = useCallback(() => {
    if (!provider || !videoId || !hostRef.current) return;
    warmTrailerPlayerInHost({
      provider,
      videoId,
      title: filmTitle,
      host: hostRef.current,
    });
  }, [filmTitle, provider, videoId]);

  const ensureShellAndWarm = useCallback(() => {
    if (!provider || !videoId) return;
    if (provider === "youtube") {
      warmYoutubeEmbedConnections(videoId);
    } else {
      warmVimeoEmbedConnections(videoId);
    }
    if (!shellMounted) {
      flushSync(() => setShellMounted(true));
    }
    warmIntoHost();
  }, [provider, shellMounted, videoId, warmIntoHost]);

  useEffect(() => {
    if (!useModal || !videoId || !provider) return;
    if (provider === "youtube") {
      warmFirstYoutubeEmbedOnPage(videoId);
    } else {
      warmFirstVimeoEmbedOnPage(videoId);
    }
  }, [provider, useModal, videoId]);

  // Mount the player host early (idle) so iOS can play unmuted on the first tap.
  // Creating the iframe only inside click loses the gesture across the cross-origin load.
  useEffect(() => {
    if (!useModal || shellMounted) return;
    const win = window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        opts?: { timeout: number }
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | null = null;
    let timeoutId: number | null = null;
    const mount = () => setShellMounted(true);
    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(mount, { timeout: 1200 });
    } else {
      timeoutId = window.setTimeout(mount, 400);
    }
    return () => {
      if (idleId != null) win.cancelIdleCallback?.(idleId);
      if (timeoutId != null) window.clearTimeout(timeoutId);
    };
  }, [shellMounted, useModal]);

  // After the lightbox shell mounts, warm into its host (desktop hover / iOS prep).
  useEffect(() => {
    if (!shellMounted) return;
    warmIntoHost();
  }, [shellMounted, warmIntoHost]);

  if (!useModal || !provider || !videoId) {
    return (
      <TrackedExternalLink
        href={trailerUrl}
        target="_blank"
        rel="noreferrer"
        data-testid="film-trailer-link"
        data-guide-click="trailer"
        eventName="trailer_link_clicked"
        eventProperties={{
          film_id: filmId,
          film_title: filmTitle,
          provider: "film_card_trailer",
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
        data-testid="film-trailer-link"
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
          // Mount shell + open lightbox in this gesture turn, then play in-host.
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
            });
          }
          captureAnalyticsEvent("trailer_link_clicked", {
            film_id: filmId,
            film_title: filmTitle,
            provider: "film_card_trailer",
            open_mode: "modal",
            trailer_provider: provider,
            source_path: window.location.pathname,
          });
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
          onHostReady={(host) => {
            hostRef.current = host;
            warmTrailerPlayerInHost({
              provider,
              videoId,
              title: filmTitle,
              host,
            });
          }}
        />
      ) : null}
    </>
  );
}
