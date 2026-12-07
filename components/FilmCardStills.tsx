"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

type FilmCardStillsProps = {
  title: string;
  stills: string[];
  className?: string;
};

/**
 * Guide/catalog still strip with a simple click-to-enlarge lightbox.
 */
export default function FilmCardStills({
  title,
  stills,
  className = "",
}: FilmCardStillsProps) {
  const titleId = useId();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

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
          current === null ? current : (current + 1) % stills.length
        );
        return;
      }
      if (event.key === "ArrowLeft") {
        setActiveIndex((current) =>
          current === null
            ? current
            : (current - 1 + stills.length) % stills.length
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
  }, [activeIndex, stills.length]);

  if (stills.length === 0) return null;

  const activeSrc = activeIndex === null ? null : stills[activeIndex];

  return (
    <>
      <div
        data-testid="film-card-stills"
        className={`grid grid-cols-3 gap-1.5 ${className}`}
      >
        {stills.map((src, stillIndex) => (
          <button
            key={`${src}-${stillIndex}`}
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
              src={src}
              alt={`${title} still ${stillIndex + 1}`}
              width={480}
              height={270}
              loading="lazy"
              decoding="async"
              className="aspect-[16/10] h-full w-full object-cover"
            />
          </button>
        ))}
      </div>

      {mounted && activeSrc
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
                    src={activeSrc}
                    alt={`${title} still ${
                      activeIndex === null ? "" : activeIndex + 1
                    }`}
                    className="max-h-[calc(100dvh-1.5rem)] w-auto max-w-full rounded-lg object-contain shadow-2xl"
                  />
                  {stills.length > 1 ? (
                    <>
                      <button
                        type="button"
                        aria-label="Previous still"
                        onClick={() =>
                          setActiveIndex((current) =>
                            current === null
                              ? 0
                              : (current - 1 + stills.length) % stills.length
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
                              : (current + 1) % stills.length
                          )
                        }
                        className="absolute top-1/2 right-2 z-10 inline-flex h-9 min-w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 px-3 text-sm font-medium text-black shadow-sm transition hover:bg-white sm:right-3"
                      >
                        →
                      </button>
                      <span className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/55 px-2.5 py-1 text-xs text-white/95 backdrop-blur-sm sm:bottom-3 sm:text-sm">
                        {(activeIndex ?? 0) + 1} / {stills.length}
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
