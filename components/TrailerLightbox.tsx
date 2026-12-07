"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lockBodyScroll } from "@/lib/modal-body-scroll-lock";
import {
  youtubeEmbedSrc,
  youtubeThumbUrl,
} from "@/lib/youtube-embed-warmup";

type TrailerLightboxProps = {
  title: string;
  youtubeVideoId: string;
  youtubeWatchUrl: string;
  onClose: () => void;
};

export default function TrailerLightbox({
  title,
  youtubeVideoId,
  youtubeWatchUrl,
  onClose,
}: TrailerLightboxProps) {
  const titleId = useId();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [playerReady, setPlayerReady] = useState(false);

  useEffect(() => {
    const unlock = lockBodyScroll(window.scrollY);

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    // Always a fresh autoplay iframe. Reusing a hidden warm player goes stale
    // after a few seconds (YouTube pauses offscreen media) and feels slower.
    const iframe = document.createElement("iframe");
    iframe.title = `${title} trailer`;
    iframe.src = youtubeEmbedSrc(youtubeVideoId, { autoplay: true });
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.style.cssText = "width:100%;height:100%;border:0;";
    iframe.addEventListener("load", () => setPlayerReady(true), { once: true });
    host.appendChild(iframe);

    return () => {
      iframe.remove();
    };
  }, [title, youtubeVideoId]);

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 sm:p-8"
      data-testid="trailer-lightbox"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-4xl outline-none"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <p
            id={titleId}
            className="min-w-0 truncate text-sm font-medium text-white/90"
          >
            {title} — Trailer
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={youtubeWatchUrl}
              target="_blank"
              rel="noreferrer"
              data-testid="trailer-lightbox-open-youtube"
              className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/25"
            >
              Open on YouTube
            </a>
            <button
              type="button"
              data-testid="trailer-lightbox-close"
              aria-label="Close trailer"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <span aria-hidden="true" className="text-xl leading-none">
                ×
              </span>
            </button>
          </div>
        </div>
        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-2xl">
          {!playerReady ? (
            <div className="absolute inset-0 z-10">
              <img
                src={youtubeThumbUrl(youtubeVideoId)}
                alt=""
                className="h-full w-full object-cover opacity-80"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45">
                <span
                  aria-hidden="true"
                  className="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white"
                />
                <span className="text-sm text-white/90">Loading trailer…</span>
              </div>
            </div>
          ) : null}
          <div ref={hostRef} className="h-full w-full" />
        </div>
      </div>
    </div>,
    document.body
  );
}
