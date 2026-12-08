"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lockBodyScroll } from "@/lib/modal-body-scroll-lock";
import {
  getCachedVimeoThumbUrl,
  pauseTrailerPlayer,
  resolveVimeoThumbUrl,
  youtubeThumbUrl,
} from "@/lib/youtube-embed-warmup";

export type TrailerLightboxProvider = "youtube" | "vimeo" | "html5";

type TrailerLightboxProps = {
  title: string;
  provider: TrailerLightboxProvider;
  videoId: string;
  watchUrl: string;
  open: boolean;
  onClose: () => void;
  /** Direct MP4/poster for html5 (e.g. Mubi CDN). */
  posterUrl?: string | null;
  /** Fires when the player host node is available for warm/play (same node across opens). */
  onHostReady?: (host: HTMLDivElement) => void;
};

function openOnLabel(provider: TrailerLightboxProvider) {
  if (provider === "vimeo") return "Open on Vimeo";
  if (provider === "html5") return "Open on Mubi";
  return "Open on YouTube";
}

function openOnTestId(provider: TrailerLightboxProvider) {
  if (provider === "vimeo") return "trailer-lightbox-open-vimeo";
  if (provider === "html5") return "trailer-lightbox-open-mubi";
  return "trailer-lightbox-open-youtube";
}

export default function TrailerLightbox({
  title,
  provider,
  videoId,
  watchUrl,
  open,
  onClose,
  posterUrl = null,
  onHostReady,
}: TrailerLightboxProps) {
  const titleId = useId();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [vimeoThumb, setVimeoThumb] = useState<string | null>(() =>
    provider === "vimeo" ? getCachedVimeoThumbUrl(videoId) : null
  );
  const openLabel = openOnLabel(provider);
  const openTestId = openOnTestId(provider);
  const posterSrc =
    provider === "youtube"
      ? youtubeThumbUrl(videoId)
      : provider === "vimeo"
        ? vimeoThumb
        : posterUrl;

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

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
    if (open) return;
    pauseTrailerPlayer({ provider, videoId, title });
  }, [open, provider, title, videoId]);

  const setHostNode = (node: HTMLDivElement | null) => {
    hostRef.current = node;
    if (node) onHostReady?.(node);
  };

  if (typeof document === "undefined") {
    return null;
  }

  // Keep the shell mounted while closed so the player iframe can warm inside
  // the final host (moving iframes reloads them and drops iOS user gestures).
  return createPortal(
    <div
      className={
        open
          ? "fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 sm:p-8"
          : "pointer-events-none fixed inset-0 z-[-1] flex items-center justify-center p-4 opacity-0 sm:p-8"
      }
      data-testid="trailer-lightbox"
      data-open={open ? "true" : "false"}
      aria-hidden={open ? undefined : true}
      onMouseDown={
        open
          ? (event) => {
              if (event.target === event.currentTarget) {
                onClose();
              }
            }
          : undefined
      }
    >
      <div
        role="dialog"
        aria-modal={open ? true : undefined}
        aria-labelledby={titleId}
        className="relative w-full max-w-4xl outline-none"
      >
        <div
          className={`mb-3 flex items-center justify-between gap-3 ${
            open ? "" : "invisible"
          }`}
        >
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
              tabIndex={open ? 0 : -1}
              className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/25"
            >
              {openLabel}
            </a>
            <button
              type="button"
              data-testid="trailer-lightbox-close"
              aria-label="Close trailer"
              tabIndex={open ? 0 : -1}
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
          {open && posterSrc && provider !== "html5" ? (
            <img
              src={posterSrc}
              alt=""
              className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover opacity-40"
            />
          ) : null}
          <div
            ref={setHostNode}
            data-testid="trailer-lightbox-player-host"
            className="relative z-[1] h-full w-full"
          />
        </div>
      </div>
    </div>,
    document.body
  );
}
