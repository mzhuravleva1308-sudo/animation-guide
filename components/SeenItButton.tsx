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

const MOBILE_CENTER_MQ = "(max-width: 899px)";
const RATING_ROW_GAP_PX = 4;
const PANEL_PADDING_X_PX = 20; // p-2.5 * 2
const PANEL_VIEWPORT_GUTTER_PX = 24; // 1.5rem

function ratingOneLineWidthPx() {
  return (
    CATALOG_CONTROL_SIZE_PX * 10 +
    RATING_ROW_GAP_PX * 9 +
    PANEL_PADDING_X_PX
  );
}

export default function SeenItButton({
  filmId,
  filmTitle,
  profileId,
  initialRating = null,
  onRatingChange,
  onAuthRequired,
}: SeenItButtonProps) {
  const [open, setOpen] = useState(false);
  const [centerOnMobile, setCenterOnMobile] = useState(false);
  const [stackRating, setStackRating] = useState(false);
  const [panelTop, setPanelTop] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const hasSeen = typeof initialRating === "number";
  const iconSize = Math.round(CATALOG_CONTROL_SIZE_PX * (18 / 40));

  useEffect(() => {
    const media = window.matchMedia(MOBILE_CENTER_MQ);
    function syncCenter() {
      setCenterOnMobile(media.matches);
    }
    syncCenter();
    media.addEventListener("change", syncCenter);
    return () => media.removeEventListener("change", syncCenter);
  }, []);

  useLayoutEffect(() => {
    if (!open) return;

    function updatePanelLayout() {
      const root = rootRef.current;
      const available = window.innerWidth - PANEL_VIEWPORT_GUTTER_PX;
      const fitsOneLine = ratingOneLineWidthPx() <= available;
      setStackRating(!fitsOneLine);

      if (root && window.matchMedia(MOBILE_CENTER_MQ).matches) {
        setPanelTop(root.getBoundingClientRect().bottom + 8);
      }
    }

    updatePanelLayout();
    window.addEventListener("resize", updatePanelLayout);
    window.addEventListener("scroll", updatePanelLayout, true);
    return () => {
      window.removeEventListener("resize", updatePanelLayout);
      window.removeEventListener("scroll", updatePanelLayout, true);
    };
  }, [open, centerOnMobile]);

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

      {open ? (
        <div
          role="dialog"
          aria-label={`Rate ${filmTitle ?? "this film"}`}
          className={
            centerOnMobile
              ? "fixed left-1/2 z-40 inline-flex w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-col rounded-xl border border-stone-200 bg-white p-2.5 shadow-lg"
              : "absolute right-0 top-[calc(100%+0.4rem)] z-40 inline-flex w-max max-w-[calc(100vw-1.5rem)] flex-col rounded-xl border border-stone-200 bg-white p-2.5 shadow-lg"
          }
          style={open && centerOnMobile ? { top: panelTop } : undefined}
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
