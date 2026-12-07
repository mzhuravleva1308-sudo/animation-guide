"use client";

import { useEffect, useRef, useState } from "react";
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

export default function SeenItButton({
  filmId,
  filmTitle,
  profileId,
  initialRating = null,
  onRatingChange,
  onAuthRequired,
}: SeenItButtonProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const hasSeen = typeof initialRating === "number";
  const iconSize = Math.round(CATALOG_CONTROL_SIZE_PX * (18 / 40));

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
          className="absolute right-0 top-[calc(100%+0.4rem)] z-40 w-max max-w-[calc(100vw-1.5rem)] rounded-xl border border-stone-200 bg-white p-2.5 shadow-lg"
        >
          <p className="mb-2 text-xs leading-snug text-gray-500">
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
            layout="row"
          />
        </div>
      ) : null}
    </div>
  );
}
