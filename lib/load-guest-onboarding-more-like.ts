import "server-only";

import neighborsManifest from "@/lib/guest-onboarding-more-like.json";
import { GUEST_ONBOARDING_MORE_LIKE_PRESAVE_COUNT } from "@/lib/guest-onboarding";
import { MEDIA_TYPE } from "@/lib/media-type";
import { normalizeFilms } from "@/lib/normalize-film";
import {
  applyPublicCatalogMediaTypeFilter,
  applyPublicCatalogVisibilityFilter,
} from "@/lib/public-catalog-films.mjs";
import { getAdminSupabase } from "@/lib/supabase/admin";
import type { Film } from "@/types/film";

const FILM_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MORE_LIKE_FILM_SELECT = [
  "id",
  "title",
  "poster_url",
  "image_url",
  "catalog_visible",
  "media_type",
].join(", ");

export function isGuestOnboardingFilmId(value: string | null | undefined) {
  return typeof value === "string" && FILM_ID_RE.test(value.trim());
}

function neighborIdsForFilm(filmId: string): string[] {
  const neighbors = (
    neighborsManifest as {
      neighbors?: Record<string, string[] | null | undefined>;
    }
  ).neighbors?.[filmId];
  if (!Array.isArray(neighbors) || neighbors.length === 0) {
    return [];
  }

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const neighborId of neighbors) {
    const id = typeof neighborId === "string" ? neighborId.trim() : "";
    if (!id || seen.has(id) || id === filmId) {
      continue;
    }
    seen.add(id);
    unique.push(id);
    if (unique.length >= GUEST_ONBOARDING_MORE_LIKE_PRESAVE_COUNT) {
      break;
    }
  }
  return unique;
}

/** Visible neighbor films for one onboarding like. Never returns the full map. */
export async function loadGuestOnboardingMoreLikeFilms(
  filmId: string
): Promise<Film[]> {
  const anchorId = filmId.trim();
  if (!isGuestOnboardingFilmId(anchorId)) {
    return [];
  }

  const neighborIds = neighborIdsForFilm(anchorId);
  if (neighborIds.length === 0) {
    return [];
  }

  const { data, error } = await applyPublicCatalogMediaTypeFilter(
    applyPublicCatalogVisibilityFilter(
      getAdminSupabase()
        .from("films")
        .select(MORE_LIKE_FILM_SELECT)
        .in("id", neighborIds)
    ),
    MEDIA_TYPE.animation
  );

  if (error) {
    throw error;
  }

  const filmsById = new Map(
    normalizeFilms((data as Film[] | null) ?? []).map((film) => [film.id, film])
  );

  return neighborIds
    .map((id) => filmsById.get(id))
    .filter((film): film is Film => Boolean(film));
}
