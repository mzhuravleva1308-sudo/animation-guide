"use client";

import { useCallback, useEffect, useState } from "react";
import { captureAnalyticsEvent } from "@/lib/analytics";
import {
  warmFirstYoutubeEmbedOnPage,
  warmYoutubeEmbedConnections,
} from "@/lib/youtube-embed-warmup";
import { parseYoutubeVideoId } from "@/lib/youtube-trailer-availability.mjs";
import TrackedExternalLink from "@/components/TrackedExternalLink";
import TrailerLightbox from "@/components/TrailerLightbox";

type FilmTrailerButtonProps = {
  filmId: string;
  filmTitle: string;
  trailerUrl: string;
  trailerVideoId?: string | null;
  variant?: "overlay" | "inline";
  /** `modal` = in-page YouTube lightbox (Flow guide only for now). */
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
  const className = variant === "overlay" ? overlayClassName : inlineClassName;
  const youtubeWatchUrl = youtubeId
    ? `https://www.youtube.com/watch?v=${youtubeId}`
    : trailerUrl;
  const useModal = openMode === "modal" && Boolean(youtubeId);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!useModal || !youtubeId) return;
    warmFirstYoutubeEmbedOnPage(youtubeId);
  }, [useModal, youtubeId]);

  if (!useModal) {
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
        onPointerEnter={() => warmYoutubeEmbedConnections(youtubeId)}
        onFocus={() => warmYoutubeEmbedConnections(youtubeId)}
        onClick={(event) => {
          event.stopPropagation();
          warmYoutubeEmbedConnections(youtubeId);
          captureAnalyticsEvent("trailer_link_clicked", {
            film_id: filmId,
            film_title: filmTitle,
            provider: "film_card_trailer",
            open_mode: "modal",
            source_path: window.location.pathname,
          });
          setOpen(true);
        }}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <PlayIcon />
        <span>Trailer</span>
      </button>
      {open ? (
        <TrailerLightbox
          title={filmTitle}
          youtubeVideoId={youtubeId!}
          youtubeWatchUrl={youtubeWatchUrl}
          onClose={close}
        />
      ) : null}
    </>
  );
}
