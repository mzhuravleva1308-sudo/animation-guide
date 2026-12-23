import {
  canAccessSimilarDirectors,
} from "@/lib/similar-directors-access.mjs";
import { selectSimilarDirectorMatches } from "@/lib/similar-directors.mjs";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { MEDIA_TYPE } from "@/lib/media-type";

type RatingRow = {
  film_id?: string | null;
  rating?: number | null;
};

export type SimilarDirectorMatch = {
  filmId: string;
  similarDirectorName: string;
  likedDirectorName: string;
  likedFilmId: string;
  likedFilmTitle: string;
};

export type SimilarDirectorMatchResult = {
  filmIds: string[];
  matchesByFilmId: Record<string, SimilarDirectorMatch>;
};

const EMPTY_MATCHES: SimilarDirectorMatchResult = {
  filmIds: [],
  matchesByFilmId: {},
};

/**
 * Similar-director catalog matches, with the liked film each title refers to.
 * Empty when the viewer is gated out, unrated, or matching fails.
 */
export async function loadSimilarDirectorMatches({
  email,
  mediaType,
  ratings,
}: {
  email?: string | null;
  mediaType?: string | null;
  ratings?: RatingRow[] | null;
}): Promise<SimilarDirectorMatchResult> {
  if (
    mediaType !== MEDIA_TYPE.animation ||
    !canAccessSimilarDirectors(email)
  ) {
    return EMPTY_MATCHES;
  }

  try {
    const admin = getAdminSupabase();
    const { data, error } = await admin
      .from("films")
      .select("id, title, director, moods, aesthetic_tags")
      .eq("catalog_visible", true)
      .eq("media_type", MEDIA_TYPE.animation);

    if (error) {
      throw error;
    }

    const matches = selectSimilarDirectorMatches({
      films: data ?? [],
      ratings: (ratings ?? []).map((row) => ({
        film_id: row.film_id ?? undefined,
        rating: row.rating,
      })),
    }) as SimilarDirectorMatch[];

    const matchesByFilmId: Record<string, SimilarDirectorMatch> = {};
    for (const match of matches) {
      matchesByFilmId[match.filmId] = match;
    }

    return {
      filmIds: matches.map((match) => match.filmId),
      matchesByFilmId,
    };
  } catch (error) {
    console.error("[similar-directors] load failed", error);
    return EMPTY_MATCHES;
  }
}

/**
 * Film ids for the Similar directors catalog filter.
 * Empty when the viewer is gated out, unrated, or matching fails.
 */
export async function loadSimilarDirectorFilmIds(input: {
  email?: string | null;
  mediaType?: string | null;
  ratings?: RatingRow[] | null;
}): Promise<string[]> {
  const result = await loadSimilarDirectorMatches(input);
  return result.filmIds;
}
