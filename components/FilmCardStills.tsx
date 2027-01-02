"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

export type FilmCardStillSource =
  | string
  | {
      src: string;
      /** Higher-res URL for lightbox; thumb `src` stays for the card. */
      fullSrc?: string;
    };

type NormalizedStill = {
  src: string;
  fullSrc: string;
};

type FilmCardStillsProps = {
  title: string;
  stills: FilmCardStillSource[];
  className?: string;
  /** Horizontal 3-up strip (guides) or vertical stack (catalog left column). */
  layout?: "strip" | "stack";
  /** First visible catalog card: eager decode without fetchPriority contention. */
  eagerLoad?: boolean;
};

function normalizeStills(stills: FilmCardStillSource[]): NormalizedStill[] {
  return stills
    .map((still) => {
      if (typeof still === "string") {
        const src = still.trim();
        return src ? { src, fullSrc: src } : null;
      }
      const src = String(still?.src ?? "").trim();
      if (!src) return null;
      const fullSrc = String(still.fullSrc ?? "").trim() || src;
      return { src, fullSrc };
    })
    .filter((still): still is NormalizedStill => Boolean(still));
}

/**
 * Guide/catalog still strip with a simple click-to-enlarge lightbox.
 * Lightbox prefers `fullSrc` and only fetches it when opened.
 */
export default function FilmCardStills({
  title,
  stills,
  className = "",
  layout = "strip",
  eagerLoad = false,
}: FilmCardStillsProps) {
  const titleId = useId();
  const normalized = normalizeStills(stills);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [fullReady, setFullReady] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActiveIndex(null);
        return;
      }
      if (event.key === "ArrowRight") {
        setActiveIndex((current) =>
          current === null ? current : (current + 1) % normalized.length
        );
        return;
      }
      if (event.key === "ArrowLeft") {
        setActiveIndex((current) =>
          current === null
            ? current
            : (current - 1 + normalized.length) % normalized.length
        );
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, normalized.length]);

  // Prefetch the active (and next) full-res still only after lightbox opens.
  useEffect(() => {
    if (activeIndex === null || normalized.length === 0) return;

    const indexes = [
      activeIndex,
      (activeIndex + 1) % normalized.length,
      (activeIndex - 1 + normalized.length) % normalized.length,
    ];

    for (const index of indexes) {
      const still = normalized[index];
      if (!still || still.fullSrc === still.src) continue;
      if (fullReady[still.fullSrc]) continue;
      const image = new window.Image();
      image.decoding = "async";
      image.onload = () => {
        setFullReady((current) =>
          current[still.fullSrc] ? current : { ...current, [still.fullSrc]: true }
        );
      };
      image.src = still.fullSrc;
    }
  }, [activeIndex, fullReady, normalized]);

  if (normalized.length === 0) return null;

  const activeStill =
    activeIndex === null ? null : normalized[activeIndex] ?? null;
  const activeFullReady = Boolean(
    activeStill &&
      (activeStill.fullSrc === activeStill.src ||
        fullReady[activeStill.fullSrc])
  );
  const lightboxSrc = activeStill
    ? activeFullReady
      ? activeStill.fullSrc
      : activeStill.src
    : null;

  return (
    <>
      <div
        data-testid="film-card-stills"
        data-stills-layout={layout}
        className={
          layout === "stack"
            ? `grid grid-cols-1 gap-2 ${className}`
            : `grid gap-1.5 ${
                normalized.length <= 1
                  ? "grid-cols-1"
                  : normalized.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-3"
              } ${className}`
        }
      >
        {normalized.map((still, stillIndex) => (
          <button
            key={`${still.src}-${stillIndex}`}
            type="button"
            data-guide-click="still"
            data-still-index={stillIndex + 1}
            data-testid="film-card-still"
            aria-label={`Enlarge still ${stillIndex + 1} from ${title}`}
            onClick={() => setActiveIndex(stillIndex)}
            onPointerDown={(event) => event.stopPropagation()}
            className="overflow-hidden rounded-md bg-[#ebe6dd] text-left transition hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1B2E]"
          >
            <img
              src={still.src}
              alt={`${title} still ${stillIndex + 1}`}
              width={480}
              height={270}
              loading={eagerLoad ? "eager" : "lazy"}
              decoding="async"
              fetchPriority="auto"
              className="aspect-[16/10] h-full w-full object-cover"
            />
          </button>
        ))}
      </div>

      {mounted && activeStill && lightboxSrc
        ? createPortal(
            <div
              className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-3 sm:p-8"
              data-testid="film-card-still-lightbox"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                  setActiveIndex(null);
                }
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="relative flex max-h-full w-full max-w-5xl items-center justify-center outline-none"
              >
                <p id={titleId} className="sr-only">
                  {title} still {activeIndex === null ? "" : activeIndex + 1}
                </p>
                <button
                  type="button"
                  data-testid="film-card-still-lightbox-close"
                  aria-label="Close still"
                  onClick={() => setActiveIndex(null)}
                  className="absolute top-0 right-0 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70"
                >
                  <span aria-hidden="true" className="text-2xl leading-none">
                    ×
                  </span>
                </button>
                <div className="relative max-h-[calc(100dvh-1.5rem)] max-w-full">
                  <img
                    key={lightboxSrc}
                    src={lightboxSrc}
                    alt={`${title} still ${
                      activeIndex === null ? "" : activeIndex + 1
                    }`}
                    className="max-h-[calc(100dvh-1.5rem)] w-auto max-w-full rounded-lg object-contain shadow-2xl"
                  />
                  {normalized.length > 1 ? (
                    <>
                      <button
                        type="button"
                        aria-label="Previous still"
                        onClick={() =>
                          setActiveIndex((current) =>
                            current === null
                              ? 0
                              : (current - 1 + normalized.length) %
                                normalized.length
                          )
                        }
                        className="absolute top-1/2 left-2 z-10 inline-flex h-9 min-w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 px-3 text-sm font-medium text-black shadow-sm transition hover:bg-white sm:left-3"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        aria-label="Next still"
                        onClick={() =>
                          setActiveIndex((current) =>
                            current === null
                              ? 0
                              : (current + 1) % normalized.length
                          )
                        }
                        className="absolute top-1/2 right-2 z-10 inline-flex h-9 min-w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 px-3 text-sm font-medium text-black shadow-sm transition hover:bg-white sm:right-3"
                      >
                        →
                      </button>
                      <span className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/55 px-2.5 py-1 text-xs text-white/95 backdrop-blur-sm sm:bottom-3 sm:text-sm">
                        {(activeIndex ?? 0) + 1} / {normalized.length}
                      </span>
                    </>
                  ) : null}
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
