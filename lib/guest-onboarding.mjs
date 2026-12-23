import { getFilmPosterUrl } from "./film-poster.mjs";
import { MEDIA_TYPE, normalizeMediaType } from "./media-type.mjs";
import { LIKED_HIGH_RATING_THRESHOLD } from "./profile-film-scoring.mjs";

/** Liked onboarding posters are stored as this catalog rating. */
export const GUEST_ONBOARDING_LIKE_RATING = LIKED_HIGH_RATING_THRESHOLD;

/** Poster grid size for the guest taste picker. */
export const GUEST_ONBOARDING_FILM_COUNT = 18;

/** Preview size for the post-like “More like this” step. */
export const GUEST_ONBOARDING_MORE_LIKE_COUNT = 3;

/**
 * Pre-saved neighbors per film. More than the preview size so liked titles
 * can be skipped and three posters still remain.
 */
export const GUEST_ONBOARDING_MORE_LIKE_PRESAVE_COUNT = 12;

/**
 * Default guest-picker titles. Mostly TMDB vote-count order among visible
 * animation films, with Flow placed third and Song of the Sea eighth.
 * Remaining slots fall back to editorial cold-start order.
 */
export const GUEST_ONBOARDING_POPULAR_TITLES = [
  "Spirited Away",
  "Howl's Moving Castle",
  "Flow",
  "Corpse Bride",
  "Coraline",
  "Princess Mononoke",
  "My Neighbor Totoro",
  "Song of the Sea",
  "Grave of the Fireflies",
  "Fantastic Mr. Fox",
  "Isle of Dogs",
  "Chicken Run",
  "Akira",
  "Kiki's Delivery Service",
  "A Silent Voice",
  "Nausicaä of the Valley of the Wind",
  "Ghost in the Shell",
  "Kubo and the Two Strings",
  "Frankenweenie",
  "The Wind Rises",
  "Perfect Blue",
  "Arrietty",
  "Wallace & Gromit: The Curse of the Were-Rabbit",
  "The Nightmare Before Christmas",
  "Paprika",
  "ParaNorman",
  "Loving Vincent",
  "Wolf Children",
  "Whisper of the Heart",
  "Mary and Max",
  "The Girl Who Leapt Through Time",
  "Persepolis",
  "5 Centimeters per Second",
  "The Tale of the Princess Kaguya",
  "A Scanner Darkly",
  "When Marnie Was There",
  "From Up On Poppy Hill",
];

export const GUEST_ONBOARDING_BANNER_COPY = {
  title: "Discover more of what you love",
  subtitle:
    "Rate a few films to find your next favorites.",
};

/**
 * @param {{
 *   id?: string | null,
 *   title?: string | null,
 *   poster_url?: string | null,
 *   image_url?: string | null,
 *   media_type?: string | null,
 *   cold_start_score?: number | null,
 * }} film
 */
function isAnimationCatalogFilm(film) {
  return (
    normalizeMediaType(film?.media_type, MEDIA_TYPE.animation) ===
    MEDIA_TYPE.animation
  );
}

/**
 * @param {{ title?: string | null, id?: string | null }} a
 * @param {{ title?: string | null, id?: string | null }} b
 */
function compareTitleAndId(a, b) {
  const titleCompare = String(a.title ?? "").localeCompare(
    String(b.title ?? ""),
    "en",
    { sensitivity: "base" }
  );
  if (titleCompare !== 0) {
    return titleCompare;
  }
  return String(a.id ?? "").localeCompare(String(b.id ?? ""));
}

const POPULAR_TITLE_RANK = new Map(
  GUEST_ONBOARDING_POPULAR_TITLES.map((title, index) => [title, index])
);

/**
 * @param {string | null | undefined} title
 */
function popularTitleRank(title) {
  const rank = POPULAR_TITLE_RANK.get(String(title ?? ""));
  return rank == null ? Number.POSITIVE_INFINITY : rank;
}

/**
 * Most popular animation titles from the public catalog, posters required.
 *
 * @template {{
 *   id: string,
 *   title?: string | null,
 *   poster_url?: string | null,
 *   image_url?: string | null,
 *   media_type?: string | null,
 *   cold_start_score?: number | null,
 * }} T
 * @param {T[] | null | undefined} films
 * @param {number} [limit]
 * @returns {T[]}
 */
export function pickGuestOnboardingFilms(
  films,
  limit = GUEST_ONBOARDING_FILM_COUNT
) {
  const cappedLimit =
    Number.isFinite(limit) && limit > 0
      ? Math.floor(limit)
      : GUEST_ONBOARDING_FILM_COUNT;

  return [...(films ?? [])]
    .filter((film) => {
      if (!film?.id || !isAnimationCatalogFilm(film)) {
        return false;
      }
      return Boolean(getFilmPosterUrl(film));
    })
    .sort((a, b) => {
      const rankA = popularTitleRank(a.title);
      const rankB = popularTitleRank(b.title);
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      const scoreA = a.cold_start_score ?? Number.NEGATIVE_INFINITY;
      const scoreB = b.cold_start_score ?? Number.NEGATIVE_INFINITY;
      if (scoreB !== scoreA) {
        return scoreB - scoreA;
      }
      return compareTitleAndId(a, b);
    })
    .slice(0, cappedLimit);
}

/**
 * Any liked film can seed More like this. Prefer the most recently liked id.
 *
 * @param {Iterable<string> | null | undefined} likedFilmIds
 * @returns {string | null}
 */
export function pickGuestOnboardingMoreLikeAnchorId(likedFilmIds) {
  const ids = [...(likedFilmIds ?? [])].filter(
    (filmId) => typeof filmId === "string" && filmId.trim().length > 0
  );
  return ids.at(-1) ?? null;
}

/**
 * First More-like catalog films, skipping titles the guest already liked.
 *
 * @template {{
 *   id: string,
 *   poster_url?: string | null,
 *   image_url?: string | null,
 * }} T
 * @param {T[] | null | undefined} films
 * @param {Iterable<string> | null | undefined} likedFilmIds
 * @param {number} [limit]
 * @returns {T[]}
 */
export function pickGuestOnboardingMoreLikeFilms(
  films,
  likedFilmIds,
  limit = GUEST_ONBOARDING_MORE_LIKE_COUNT
) {
  const liked = new Set(
    [...(likedFilmIds ?? [])].filter(
      (filmId) => typeof filmId === "string" && filmId.trim().length > 0
    )
  );
  const cappedLimit =
    Number.isFinite(limit) && limit > 0
      ? Math.floor(limit)
      : GUEST_ONBOARDING_MORE_LIKE_COUNT;

  return (films ?? [])
    .filter((film) => {
      if (!film?.id || liked.has(film.id)) {
        return false;
      }
      return Boolean(getFilmPosterUrl(film));
    })
    .slice(0, cappedLimit);
}

/**
 * Resolve the pre-saved More-like neighbors for one liked film.
 *
 * @template {{
 *   id: string,
 *   poster_url?: string | null,
 *   image_url?: string | null,
 * }} T
 * @param {T[] | null | undefined} catalogFilms
 * @param {string | null | undefined} anchorFilmId
 * @param {Iterable<string> | null | undefined} likedFilmIds
 * @param {Record<string, string[] | null | undefined> | null | undefined} neighborsByFilmId
 * @param {number} [limit]
 * @returns {T[]}
 */
export function pickGuestOnboardingPresavedMoreLikeFilms(
  catalogFilms,
  anchorFilmId,
  likedFilmIds,
  neighborsByFilmId,
  limit = GUEST_ONBOARDING_MORE_LIKE_COUNT
) {
  const anchorId =
    typeof anchorFilmId === "string" ? anchorFilmId.trim() : "";
  if (!anchorId) {
    return [];
  }

  const neighborIds = neighborsByFilmId?.[anchorId];
  if (!Array.isArray(neighborIds) || neighborIds.length === 0) {
    return [];
  }

  const filmsById = new Map(
    (catalogFilms ?? [])
      .filter((film) => film?.id)
      .map((film) => [film.id, film])
  );
  const orderedNeighbors = neighborIds
    .map((filmId) => filmsById.get(filmId))
    .filter(Boolean);

  return pickGuestOnboardingMoreLikeFilms(
    orderedNeighbors,
    likedFilmIds,
    limit
  );
}
