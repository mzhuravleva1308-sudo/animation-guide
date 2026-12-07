"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lockBodyScroll } from "@/lib/modal-body-scroll-lock";
import {
  getCachedVimeoThumbUrl,
  resolveVimeoThumbUrl,
  takePreparedTrailerModalIframe,
  vimeoEmbedSrc,
  youtubeEmbedSrc,
  youtubeThumbUrl,
} from "@/lib/youtube-embed-warmup";

export type TrailerLightboxProvider = "youtube" | "vimeo";

type TrailerLightboxProps = {
  title: string;
  provider: TrailerLightboxProvider;
  videoId: string;
  watchUrl: string;
  onClose: () => void;
};

export default function TrailerLightbox({
  title,
  provider,
  videoId,
  watchUrl,
  onClose,
}: TrailerLightboxProps) {
  const titleId = useId();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [playerReady, setPlayerReady] = useState(false);
  const [vimeoThumb, setVimeoThumb] = useState<string | null>(() =>
    provider === "vimeo" ? getCachedVimeoThumbUrl(videoId) : null
  );
  const openLabel =
    provider === "vimeo" ? "Open on Vimeo" : "Open on YouTube";
  const openTestId =
    provider === "vimeo"
      ? "trailer-lightbox-open-vimeo"
      : "trailer-lightbox-open-youtube";
  const posterSrc =
    provider === "youtube"
      ? youtubeThumbUrl(videoId)
      : vimeoThumb;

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
    if (provider !== "vimeo") return;
    let cancelled = false;
    void resolveVimeoThumbUrl(videoId).then((thumb) => {
      if (!cancelled && thumb) setVimeoThumb(thumb);
    });
    return () => {
      cancelled = true;
    };
  }, [provider, videoId]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    // Prefer iframe prepared in the click handler (keeps unmuted autoplay gesture).
    // Otherwise create a fresh one — Vimeo stays unmuted; browser may require a
    // second tap inside the player if autoplay without gesture is blocked.
    const prepared = takePreparedTrailerModalIframe({ provider, videoId });
    const iframe =
      prepared ??
      (() => {
        const fresh = document.createElement("iframe");
        fresh.title = `${title} trailer`;
        fresh.src =
          provider === "vimeo"
            ? vimeoEmbedSrc(videoId, {
                autoplay: true,
                muted: false,
                preload: true,
              })
            : youtubeEmbedSrc(videoId, { autoplay: true });
        fresh.allow =
          provider === "vimeo"
            ? "autoplay; fullscreen; picture-in-picture; encrypted-media"
            : "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        fresh.allowFullscreen = true;
        return fresh;
      })();

    iframe.style.cssText = "width:100%;height:100%;border:0;";
    if (prepared) {
      // Prepared iframe may already have fired load while parked offscreen.
      iframe.addEventListener("load", () => setPlayerReady(true), { once: true });
      setPlayerReady(true);
    } else {
      iframe.addEventListener("load", () => setPlayerReady(true), { once: true });
    }
    host.appendChild(iframe);

    return () => {
      iframe.remove();
    };
  }, [provider, title, videoId]);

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
              href={watchUrl}
              target="_blank"
              rel="noreferrer"
              data-testid={openTestId}
              className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/25"
            >
              {openLabel}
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
              {posterSrc ? (
                <img
                  src={posterSrc}
                  alt=""
                  className="h-full w-full object-cover opacity-80"
                />
              ) : (
                <div className="h-full w-full bg-black" />
              )}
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
