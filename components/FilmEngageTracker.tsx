"use client";

import type { PointerEvent, ReactNode } from "react";
import { captureAnalyticsEvent } from "@/lib/analytics";
import {
  resolveFilmClickTarget,
  resolveFilmStillIndex,
} from "@/lib/guides/resolve-film-click-target.mjs";

export type FilmEngageSurface = "guide" | "catalog" | "guide_short";

type FilmEngageTrackerProps = {
  filmId?: string | null;
  filmTitle: string;
  /** Where the card is shown: guide article, home catalog, or guide short row. */
  surface: FilmEngageSurface;
  /** Pathname for breakdowns, e.g. `/` or `/guides/films-like-flow`. */
  sourcePath: string;
  children: ReactNode;
};

/**
 * Captures each pointer interaction on a film/short card with click_target.
 * One event (`film_card_clicked`) across guides, catalog, and shorts.
 */
export default function FilmEngageTracker({
  filmId,
  filmTitle,
  surface,
  sourcePath,
  children,
}: FilmEngageTrackerProps) {
  function handlePointerDownCapture(event: PointerEvent<HTMLDivElement>) {
    const clickTarget = resolveFilmClickTarget(event.target);
    const stillIndex = resolveFilmStillIndex(event.target);
    captureAnalyticsEvent("film_card_clicked", {
      film_id: filmId ?? null,
      film_title: filmTitle,
      surface,
      source_path: sourcePath,
      // Keep guide_path for guide surfaces so existing HogQL filters still work.
      guide_path: surface === "guide" || surface === "guide_short" ? sourcePath : null,
      click_target: clickTarget,
      ...(stillIndex != null ? { still_index: stillIndex } : {}),
    });
  }

  return (
    <div onPointerDownCapture={handlePointerDownCapture}>{children}</div>
  );
}
