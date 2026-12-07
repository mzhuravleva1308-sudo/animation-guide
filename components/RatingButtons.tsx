"use client";

import { useEffect, useRef, useState } from "react";
import { PartyPopper, ThumbsDown } from "lucide-react";
import { persistFilmRating } from "@/lib/film-profile-mutations";
import type { AuthRequiredAction } from "@/lib/auth/auth-modal-copy";
import {
  RATING_ONBOARDING_COMPACT_HINT_COPY,
  RATING_ONBOARDING_HINT_COPY,
  type RatingOnboardingHint,
} from "@/lib/rating-onboarding";
import { useToast } from "@/components/ToastProvider";
import { catalogCircleControlClass } from "@/lib/catalog-control-size";

const ratingEndIconClass = "h-3.5 w-3.5 shrink-0 stroke-[1.75]";

const RATING_END_TOOLTIP: Partial<Record<number, string>> = {
  1: "Didn't like it",
  3: "Meh",
  5: "It was okay",
  7: "Liked it",
  10: "Loved it",
};

type RatingChangeOptions = {
  skipOrderUpdate?: boolean;
};

type RatingButtonsProps = {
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
  /**
   * `row` — one line of 1–10 when space allows.
   * `stack` — always two rows of five (compact popovers on narrow screens).
   */
  layout?: "wrap" | "row" | "stack";
};

type RatingOnboardingHintChipProps = {
  hint?: RatingOnboardingHint;
  onDismiss?: () => void;
  /** Compact stills cards point at the thumbs-up control. */
  layout?: "classic" | "compact";
  /** Compact: tap the tip itself to open rating (not only the icon). */
  onActivate?: () => void;
};

function normalizeRating(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) {
    return null;
  }

  return value;
}

export function RatingOnboardingHintChip({
  hint = null,
  onDismiss,
  layout = "classic",
  onActivate,
}: RatingOnboardingHintChipProps) {
  if (hint !== "extended" && hint !== "short") {
    return null;
  }

  const copy =
    layout === "compact"
      ? RATING_ONBOARDING_COMPACT_HINT_COPY[hint]
      : RATING_ONBOARDING_HINT_COPY[hint];
  const isCompact = layout === "compact";

  return (
    <div
      data-testid="rating-onboarding-hint"
      data-guide-click="rating_tip"
      data-hint-variant={hint}
      data-hint-layout={layout}
      role={onActivate ? "button" : undefined}
      tabIndex={onActivate ? 0 : undefined}
      className={
        isCompact
          ? "relative flex w-max max-w-[min(100vw-2rem,14rem)] cursor-pointer items-center gap-0.5 rounded-[10px] border border-hint-panel-border-compact bg-hint-panel-compact py-1 pl-2.5 pr-0.5 shadow-sm"
          : hint === "extended"
            ? "flex w-fit max-w-full items-center gap-1 rounded-[10px] border border-hint-panel-border bg-hint-panel py-1 pl-2.5 pr-0.5"
            : "flex w-fit max-w-full items-center gap-0.5 rounded-[9px] border border-hint-panel-border-subtle bg-hint-panel-subtle py-0.5 pl-2 pr-0.5"
      }
      onClick={(event) => {
        event.stopPropagation();
        onActivate?.();
      }}
      onKeyDown={
        onActivate
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                event.stopPropagation();
                onActivate();
              }
            }
          : undefined
      }
      onPointerDown={(event) => event.stopPropagation()}
    >
      {isCompact ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-l border-t border-hint-panel-border-compact bg-hint-panel-compact"
        />
      ) : null}
      <p className="min-w-0 text-[11px] leading-snug tracking-tight text-pretty text-hint-panel-fg sm:whitespace-nowrap">
        {copy}
      </p>
      <button
        type="button"
        aria-label="Dismiss rating tip"
        data-testid="rating-onboarding-hint-dismiss"
        onClick={(event) => {
          event.stopPropagation();
          onDismiss?.();
        }}
        className={
          isCompact
            ? "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] leading-none text-hint-panel-fg-muted transition hover:bg-hint-panel-hover-compact/70 hover:text-hint-panel-fg"
            : "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] leading-none text-hint-panel-fg-muted transition hover:bg-hint-panel-hover/50 hover:text-hint-panel-fg"
        }
      >
        ×
      </button>
    </div>
  );
}

export default function RatingButtons({
  filmId,
  filmTitle,
  profileId,
  initialRating = null,
  onRatingChange,
  onAuthRequired,
  layout = "wrap",
}: RatingButtonsProps) {
  const normalizedInitialRating = normalizeRating(initialRating);
  const [rating, setRating] = useState<number | null>(normalizedInitialRating);
  const ratingRef = useRef<number | null>(normalizedInitialRating);
  const saveRequestIdRef = useRef(0);
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    const nextRating = normalizeRating(initialRating);
    setRating(nextRating);
    ratingRef.current = nextRating;
  }, [filmId, initialRating]);

  useEffect(() => {
    ratingRef.current = rating;
  }, [rating]);

  async function saveRating(value: number) {
    const previousRating = ratingRef.current;
    const nextRating = previousRating === value ? null : value;

    if (!profileId) {
      if (!onAuthRequired) {
        console.error("Rating save skipped: missing profileId");
        return;
      }

      // Do not optimistically write the rating into catalog state for guests.
      // That removed/resized the card under the auth modal and left the layout
      // stretched after close. The modal still receives the pending rating.
      onAuthRequired({
        type: "rating",
        filmId,
        filmTitle,
        rating: nextRating,
      });
      return;
    }

    const requestId = ++saveRequestIdRef.current;

    setIsSaving(true);
    setRating(nextRating);
    ratingRef.current = nextRating;
    onRatingChange?.(filmId, nextRating);

    if (nextRating === null) {
      showToast(
        "Rating removed",
        "and no longer affects your taste profile."
      );
    } else {
      showToast(
        "Saved to Watched",
        "and added to your taste profile."
      );
    }

    let error: { message: string } | null = null;

    try {
      ({ error } = await persistFilmRating({
        filmId,
        rating: nextRating,
      }));
    } catch (cause) {
      error = {
        message: cause instanceof Error ? cause.message : "Network error",
      };
    }

    if (requestId !== saveRequestIdRef.current) {
      return;
    }

    if (error) {
      console.error("Rating save error", error);
      setRating(previousRating);
      ratingRef.current = previousRating;
      onRatingChange?.(filmId, previousRating, { skipOrderUpdate: true });
      setIsSaving(false);
      showToast(
        "Couldn’t save your changes.",
        "Please try again.",
        "error"
      );
      return;
    }

    setIsSaving(false);
  }

  return (
    <div
      data-guide-click="rating"
      className={
        layout === "row" || layout === "stack"
          ? "relative z-10 min-w-0"
          : "relative z-10 min-w-0 flex-1"
      }
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {rating != null && layout === "wrap" ? (
        <p className="mb-3 text-sm text-gray-500">My rating: {rating}/10</p>
      ) : null}

      <div
        className={
          layout === "stack"
            ? "flex w-max max-w-full flex-col items-center gap-1"
            : layout === "row"
              ? "flex w-max max-w-full flex-wrap justify-center gap-1"
              : "flex min-w-0 flex-wrap gap-1.5"
        }
      >
        {[
          [1, 2, 3, 4, 5],
          [6, 7, 8, 9, 10],
        ].map((group) => (
          <div
            key={group[0]}
            className={
              layout === "row" || layout === "stack"
                ? "flex flex-nowrap gap-1"
                : "flex gap-1.5"
            }
          >
            {group.map((value) => {
              const tip = RATING_END_TOOLTIP[value];
              const button = (
                <button
                  type="button"
                  aria-label={`Rate ${value} out of 10`}
                  aria-pressed={rating === value}
                  disabled={isSaving}
                  onClick={() => saveRating(value)}
                  className={`inline-flex ${catalogCircleControlClass} shrink-0 items-center justify-center rounded-full border p-0 text-sm leading-none touch-manipulation ${
                    rating === value
                      ? "border-black bg-black text-white"
                      : "border-gray-300 bg-white text-gray-500 hover:bg-gray-50"
                  }`}
                >
                  {value === 1 ? (
                    <ThumbsDown
                      aria-hidden="true"
                      className={ratingEndIconClass}
                    />
                  ) : value === 10 ? (
                    <PartyPopper
                      aria-hidden="true"
                      className={ratingEndIconClass}
                    />
                  ) : (
                    value
                  )}
                </button>
              );

              if (!tip) {
                return <span key={value}>{button}</span>;
              }

              return (
                <span
                  key={value}
                  className="group/rating-tip relative inline-flex"
                >
                  {button}
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute bottom-[calc(100%+0.35rem)] left-1/2 z-30 -translate-x-1/2 rounded-md bg-[#1A1B2E] px-2 py-1 text-[11px] font-normal whitespace-nowrap text-white opacity-0 group-hover/rating-tip:opacity-100 group-focus-within/rating-tip:opacity-100"
                  >
                    {tip}
                  </span>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
