import {
  ANIMATION_TECHNIQUE_FILTERS,
  filmMatchesTechniqueFilter,
  isAnimationTechniqueFilter,
  isStopMotionTechnique as techniqueIsStopMotion,
} from "./animation-technique-filters.mjs";
import {
  AWARD_FESTIVAL_FILTERS,
  filmMatchesAwardFestivalFilter,
  isAwardFestivalFilter,
} from "./award-festival-filters.mjs";
import { MEDIA_TYPE } from "./media-type.mjs";

export const QUICK_FILTERS = Object.freeze([
  "recent",
  "award-winners",
  "stop-motion",
  "sci-fi",
  "sarcasm",
  "family-friendly",
  "cultures",
  "connection",
  "distance",
]);

/** Live-action catalog: Landscapes replaces Stop motion in the same slot. */
export const LIVE_ACTION_QUICK_FILTERS = Object.freeze([
  "recent",
  "award-winners",
  "landscapes",
  "sci-fi",
  "sarcasm",
  "family-friendly",
  "cultures",
  "connection",
  "distance",
]);

/**
 * @param {string} [mediaType]
 * @returns {readonly string[]}
 */
export function getQuickFiltersForMedia(mediaType = MEDIA_TYPE.animation) {
  return mediaType === MEDIA_TYPE.liveAction
    ? LIVE_ACTION_QUICK_FILTERS
    : QUICK_FILTERS;
}

const TECHNIQUE_DESCRIPTIONS = Object.fromEntries(
  ANIMATION_TECHNIQUE_FILTERS.map((row) => [row.id, row.description])
);

const FESTIVAL_DESCRIPTIONS = Object.fromEntries(
  AWARD_FESTIVAL_FILTERS.map((row) => [row.id, row.description])
);

export const QUICK_FILTER_DESCRIPTIONS = {
  recent: "Films released in the last three years.",
  "award-winners":
    "Films that won top prizes or jury mentions at major festivals.",
  landscapes: "Films shaped by place, outdoors and the feel of landscape.",
  "sci-fi": "Stories shaped by technology, space and imagined futures.",
  sarcasm: "Darkly funny films with dry irony, cynicism and bite.",
  "family-friendly":
    "Films suitable for shared family viewing — parents and kids together.",
  cultures:
    "Stories deeply rooted in the cultures, traditions, and everyday lives of people around the world.",
  connection: "Films with more warmth, connection and emotional closeness.",
  distance: "Films with more distance, isolation and emotional darkness.",
  "similar-directors":
    "Films by directors close to ones you rated 7 or higher, in meaning, mood, and visual atmosphere.",
  ...TECHNIQUE_DESCRIPTIONS,
  ...FESTIVAL_DESCRIPTIONS,
};

export const isStopMotionTechnique = techniqueIsStopMotion;

export function isAllowedQuickFilter(filter, availableFilters) {
  if (!filter) {
    return true;
  }

  if (availableFilters.includes(filter)) {
    return true;
  }

  if (
    isAnimationTechniqueFilter(filter) &&
    availableFilters.includes("stop-motion")
  ) {
    return true;
  }

  return (
    isAwardFestivalFilter(filter) &&
    availableFilters.includes("award-winners")
  );
}

export function filterFilmsByQuickFilter(
  films,
  activeQuickFilter,
  awardWinningFilmIdSet,
  similarDirectorFilmIdSet = new Set()
) {
  if (activeQuickFilter === "recent") {
    const currentYear = new Date().getFullYear();
    const recentYearFrom = currentYear - 2;

    return films.filter(
      (film) =>
        typeof film.year === "number" &&
        film.year >= recentYearFrom &&
        film.year <= currentYear
    );
  }

  if (activeQuickFilter === "award-winners") {
    return films.filter((film) => awardWinningFilmIdSet.has(film.id));
  }

  if (isAwardFestivalFilter(activeQuickFilter)) {
    return films.filter((film) =>
      filmMatchesAwardFestivalFilter(film, activeQuickFilter)
    );
  }

  if (isAnimationTechniqueFilter(activeQuickFilter)) {
    return films.filter((film) =>
      filmMatchesTechniqueFilter(film, activeQuickFilter)
    );
  }

  if (activeQuickFilter === "landscapes") {
    // Tagging not applied yet — chip is live; matches arrive once films are marked.
    return films.filter((film) => film.quick_filters?.includes("landscapes"));
  }

  if (activeQuickFilter === "sci-fi") {
    return films.filter((film) => film.quick_filters?.includes("sci-fi"));
  }

  if (activeQuickFilter === "sarcasm") {
    return films.filter((film) => film.quick_filters?.includes("sarcasm"));
  }

  if (activeQuickFilter === "family-friendly") {
    return films.filter((film) =>
      film.quick_filters?.includes("family-friendly")
    );
  }

  if (activeQuickFilter === "cultures") {
    return films.filter((film) => film.quick_filters?.includes("cultures"));
  }

  if (activeQuickFilter === "connection") {
    return films.filter((film) => film.quick_filters?.includes("connection"));
  }

  if (activeQuickFilter === "distance") {
    return films.filter((film) => film.quick_filters?.includes("distance"));
  }

  if (activeQuickFilter === "similar-directors") {
    return films.filter((film) => similarDirectorFilmIdSet.has(film.id));
  }

  return films;
}
