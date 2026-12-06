"use client";

import type { ReactNode } from "react";
import FilmEngageTracker from "@/components/FilmEngageTracker";

type GuideFilmEngageTrackerProps = {
  filmId: string;
  filmTitle: string;
  guidePath: string;
  children: ReactNode;
};

/**
 * @deprecated Prefer FilmEngageTracker with surface="guide".
 * Kept as a thin wrapper for existing guide call sites.
 */
export default function GuideFilmEngageTracker({
  filmId,
  filmTitle,
  guidePath,
  children,
}: GuideFilmEngageTrackerProps) {
  return (
    <FilmEngageTracker
      filmId={filmId}
      filmTitle={filmTitle}
      surface="guide"
      sourcePath={guidePath}
    >
      {children}
    </FilmEngageTracker>
  );
}
