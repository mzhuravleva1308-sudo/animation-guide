"use client";

import { useCallback, useEffect, useState } from "react";
import { captureAnalyticsEvent } from "@/lib/analytics";
import {
  prepareTrailerModalIframe,
  warmFirstVimeoEmbedOnPage,
  warmFirstYoutubeEmbedOnPage,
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

  useEffect(() => {
    if (!useModal || !videoId || !provider) return;
    if (provider === "youtube") {
      warmFirstYoutubeEmbedOnPage(videoId);
    } else {
      warmFirstVimeoEmbedOnPage(videoId);
    }
  }, [provider, useModal, videoId]);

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
        onPointerEnter={() => {
          if (provider === "youtube") {
            warmYoutubeEmbedConnections(videoId);
          } else {
            warmVimeoEmbedConnections(videoId);
          }
        }}
        onPointerDown={(event) => {
          event.stopPropagation();
          // Start CDN/player warm before click completes — Vimeo is colder than YT.
          if (provider === "youtube") {
            warmYoutubeEmbedConnections(videoId);
          } else {
            warmVimeoEmbedConnections(videoId);
          }
        }}
        onFocus={() => {
          if (provider === "youtube") {
            warmYoutubeEmbedConnections(videoId);
          } else {
            warmVimeoEmbedConnections(videoId);
          }
        }}
        onClick={(event) => {
          event.stopPropagation();
          if (provider === "youtube") {
            warmYoutubeEmbedConnections(videoId);
          } else {
            warmVimeoEmbedConnections(videoId);
          }
          // Sync with the click gesture so Vimeo unmuted autoplay is allowed.
          prepareTrailerModalIframe({
            provider,
            videoId,
            title: filmTitle,
          });
          captureAnalyticsEvent("trailer_link_clicked", {
            film_id: filmId,
            film_title: filmTitle,
            provider: "film_card_trailer",
            open_mode: "modal",
            trailer_provider: provider,
            source_path: window.location.pathname,
          });
          setOpen(true);
        }}
      >
        <PlayIcon />
        <span>Trailer</span>
      </button>
      {open ? (
        <TrailerLightbox
          title={filmTitle}
          provider={provider}
          videoId={videoId}
          watchUrl={watchUrl}
          onClose={close}
        />
      ) : null}
    </>
  );
}
