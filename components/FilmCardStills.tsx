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
              className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 sm:p-8"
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
                className="relative flex max-h-full w-full max-w-5xl flex-col items-center outline-none"
              >
                <p id={titleId} className="sr-only">
                  {title} still {activeIndex === null ? "" : activeIndex + 1}
                </p>
                <button
                  type="button"
                  data-testid="film-card-still-lightbox-close"
                  aria-label="Close still"
                  onClick={() => setActiveIndex(null)}
                  className="absolute top-0 right-0 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70"
                >
                  <span aria-hidden="true" className="text-2xl leading-none">
                    ×
                  </span>
                </button>
                <img
                  src={activeSrc}
                  alt={`${title} still ${
                    activeIndex === null ? "" : activeIndex + 1
                  }`}
                  className="max-h-[min(85dvh,900px)] w-auto max-w-full rounded-lg object-contain shadow-2xl"
                />
                {stills.length > 1 ? (
                  <div className="mt-4 flex items-center gap-3">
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
                      className="inline-flex h-9 min-w-9 items-center justify-center rounded-full bg-white/90 px-3 text-sm font-medium text-black transition hover:bg-white"
                    >
                      ←
                    </button>
                    <span className="text-sm text-white/90">
                      {(activeIndex ?? 0) + 1} / {stills.length}
                    </span>
                    <button
                      type="button"
                      aria-label="Next still"
                      onClick={() =>
                        setActiveIndex((current) =>
                          current === null ? 0 : (current + 1) % stills.length
                        )
                      }
                      className="inline-flex h-9 min-w-9 items-center justify-center rounded-full bg-white/90 px-3 text-sm font-medium text-black transition hover:bg-white"
                    >
                      →
                    </button>
                  </div>
                ) : null}
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
