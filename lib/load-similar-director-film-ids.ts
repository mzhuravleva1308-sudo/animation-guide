import {
  canAccessSimilarDirectors,
} from "@/lib/similar-directors-access.mjs";
import { selectSimilarDirectorFilmIds } from "@/lib/similar-directors.mjs";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { MEDIA_TYPE } from "@/lib/media-type";

type RatingRow = {
  film_id?: string | null;
  rating?: number | null;
};

/**
 * Film ids for the Similar directors catalog filter.
 * Empty when the viewer is gated out, unrated, or matching fails.
 */
export async function loadSimilarDirectorFilmIds({
  email,
  mediaType,
  ratings,
}: {
  email?: string | null;
  mediaType?: string | null;
  ratings?: RatingRow[] | null;
}): Promise<string[]> {
  if (
    mediaType !== MEDIA_TYPE.animation ||
    !canAccessSimilarDirectors(email)
  ) {
    return [];
  }

  try {
    const admin = getAdminSupabase();
    const { data, error } = await admin
      .from("films")
      .select("id, director, moods, aesthetic_tags")
      .eq("catalog_visible", true)
      .eq("media_type", MEDIA_TYPE.animation);

    if (error) {
      throw error;
    }

    return selectSimilarDirectorFilmIds({
      films: data ?? [],
      ratings: (ratings ?? []).map((row) => ({
        film_id: row.film_id ?? undefined,
        rating: row.rating,
      })),
    });
  } catch (error) {
    console.error("[similar-directors] load failed", error);
    return [];
  }
}
