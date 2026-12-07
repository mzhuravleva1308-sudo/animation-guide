"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Eye } from "lucide-react";
import RatingButtons from "@/components/RatingButtons";
import type { AuthRequiredAction } from "@/lib/auth/auth-modal-copy";
import {
  CATALOG_CONTROL_SIZE_PX,
  catalogCircleControlClass,
} from "@/lib/catalog-control-size";

type RatingChangeOptions = {
  skipOrderUpdate?: boolean;
};

type SeenItButtonProps = {
  filmId: string;
  filmTitle?: string;
  profileId?: string;
  initialRating?: number | null;
  onRatingChange?: (
    filmId: string,
    rating: number | null,
    options?: RatingChangeOptions
  ) => void;
  onAuthRequired?: (action: AuthRequiredAction) => void;
};

const RATING_ROW_GAP_PX = 4;
const PANEL_PADDING_X_PX = 20; // p-2.5 * 2
const PANEL_VIEWPORT_GUTTER_PX = 12;

function ratingOneLineWidthPx() {
  return (
    CATALOG_CONTROL_SIZE_PX * 10 +
    RATING_ROW_GAP_PX * 9 +
    PANEL_PADDING_X_PX
  );
}

function ratingStackWidthPx() {
  return (
    CATALOG_CONTROL_SIZE_PX * 5 +
    RATING_ROW_GAP_PX * 4 +
    PANEL_PADDING_X_PX
  );
}

type PanelPlacement =
  | { mode: "center"; top: number }
  | { mode: "anchor"; top: number; left: number };

export default function SeenItButton({
  filmId,
  filmTitle,
  profileId,
  initialRating = null,
  onRatingChange,
  onAuthRequired,
}: SeenItButtonProps) {
  const [open, setOpen] = useState(false);
  const [stackRating, setStackRating] = useState(false);
  const [placement, setPlacement] = useState<PanelPlacement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const hasSeen = typeof initialRating === "number";
  const iconSize = Math.round(CATALOG_CONTROL_SIZE_PX * (18 / 40));

  useLayoutEffect(() => {
    if (!open) {
      setPlacement(null);
      return;
    }

    function updatePanelLayout() {
      const root = rootRef.current;
      if (!root) return;

      const button = root.getBoundingClientRect();
      const available = window.innerWidth - PANEL_VIEWPORT_GUTTER_PX * 2;
      const oneLineWidth = ratingOneLineWidthPx();
      const fitsOneLine = oneLineWidth <= available;
      setStackRating(!fitsOneLine);

      const panelWidth = fitsOneLine ? oneLineWidth : ratingStackWidthPx();
      const top = button.bottom + 8;
      // Prefer under the eye (right edges aligned). Center only when that
      // would push the sheet past the left viewport gutter.
      const anchoredLeft = button.right - panelWidth;
      if (anchoredLeft < PANEL_VIEWPORT_GUTTER_PX) {
        setPlacement({ mode: "center", top });
      } else {
        setPlacement({ mode: "anchor", top, left: anchoredLeft });
      }
    }

    updatePanelLayout();
    window.addEventListener("resize", updatePanelLayout);
    window.addEventListener("scroll", updatePanelLayout, true);
    return () => {
      window.removeEventListener("resize", updatePanelLayout);
      window.removeEventListener("scroll", updatePanelLayout, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function handleRatingChange(
    nextFilmId: string,
    rating: number | null,
    options?: RatingChangeOptions
  ) {
    onRatingChange?.(nextFilmId, rating, options);
    if (rating != null && !options?.skipOrderUpdate) {
      setOpen(false);
    }
  }

  return (
    <div
      ref={rootRef}
      className="relative"
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        data-guide-click="seen_it"
        data-testid="seen-it-button"
        aria-label={
          hasSeen ? `Seen — rated ${initialRating}/10` : "I've seen it"
        }
        title={hasSeen ? `Rated ${initialRating}/10` : "I've seen it"}
        aria-expanded={open}
        aria-pressed={hasSeen}
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex ${catalogCircleControlClass} shrink-0 items-center justify-center rounded-full border p-0 transition ${
          hasSeen
            ? "border-black bg-black text-white"
            : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
        }`}
      >
        <Eye
          aria-hidden="true"
          width={iconSize}
          height={iconSize}
          strokeWidth={2}
          className="shrink-0"
        />
      </button>

      {open && placement ? (
        <div
          role="dialog"
          aria-label={`Rate ${filmTitle ?? "this film"}`}
          className={
            placement.mode === "center"
              ? "fixed left-1/2 z-40 inline-flex w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-col rounded-xl border border-stone-200 bg-white p-2.5 shadow-lg"
              : "fixed z-40 inline-flex w-max max-w-[calc(100vw-1.5rem)] flex-col rounded-xl border border-stone-200 bg-white p-2.5 shadow-lg"
          }
          style={
            placement.mode === "center"
              ? { top: placement.top }
              : { top: placement.top, left: placement.left }
          }
        >
          <p className="mb-2 w-0 min-w-full text-xs leading-snug text-pretty text-gray-500">
            {hasSeen
              ? "Change your rating"
              : "Seen it? Rate it for your taste profile."}
          </p>
          <RatingButtons
            filmId={filmId}
            filmTitle={filmTitle}
            profileId={profileId}
            initialRating={initialRating}
            onRatingChange={handleRatingChange}
            onAuthRequired={onAuthRequired}
            layout={stackRating ? "stack" : "row"}
          />
        </div>
      ) : null}
    </div>
  );
}
