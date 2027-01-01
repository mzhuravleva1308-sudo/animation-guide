import { findTmdbMatchForCandidate } from "./film-discovery-media.mjs";
import { collectTmdbFilmSceneStills } from "./tmdb-film-scene-stills.mjs";
import { normalizeFilmSceneStillUrls } from "./film-scene-stills.mjs";
import { assessFamilyFriendlyFromTmdb } from "./family-friendly-quick-filter.mjs";

/** Fill missing fields only on direct animation imports; never infer an adult audience from a rating. */
export async function fillImportScreeningFields(film, {
  apiKey = process.env.TMDB_API_KEY,
  fetchImpl = fetch,
  resolveMatch = findTmdbMatchForCandidate,
  collectStills = collectTmdbFilmSceneStills,
} = {}) {
  const filters = film.quick_filters ?? [];
  const existing = normalizeFilmSceneStillUrls(film.scene_still_urls, [
    film.image_url, film.external_image_url, film.poster_url,
  ]);
  const needsAge = film.family_min_age === undefined && !filters.includes("for-adults");
  const needsAdult = film.family_min_age === undefined &&
    !filters.includes("family-friendly") && !filters.includes("for-adults");
  if (!apiKey || film.media_type === "live_action" ||
      (existing.length >= 2 && !needsAge && !needsAdult)) return film;

  const details = async (key, id, fields) => {
    const url = new URL(`https://api.themoviedb.org/3/movie/${Number(id)}`);
    url.searchParams.set("api_key", key);
    url.searchParams.set("append_to_response", fields);
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`TMDB movie lookup failed (${response.status})`);
    const data = await response.json();
    return {
      ...data,
      director_names: (data.credits?.crew ?? []).filter((row) => row.job === "Director").map((row) => row.name),
    };
  };
  let match;
  try {
    if (film.tmdb_id) {
      match = await details(apiKey, film.tmdb_id, "release_dates,keywords");
    } else {
      ({ match } = await resolveMatch(film, {
        tmdbApiKey: apiKey,
        fetchImpl: (url) => fetchImpl(url, { signal: AbortSignal.timeout(5000) }),
        fetchDetails: (key, id) => details(key, id, "credits,release_dates,keywords"),
      }));
    }
  } catch {
    console.warn(`[film-screening] TMDB movie lookup unavailable for ${film.title}`);
    return film;
  }
  if (!match?.id) return film;

  const enriched = { ...film };
  const genres = (match.genres ?? []).map((genre) => genre.name);
  const explicitAdultAudience = needsAdult && genres.includes("Animation") &&
    !genres.includes("Family") && match.keywords?.keywords?.some(
      (keyword) => keyword.name?.trim().toLowerCase() === "adult animation"
    );
  if (explicitAdultAudience) {
    enriched.quick_filters = [...filters, "for-adults"];
  } else if (needsAge) {
    const us = match.release_dates?.results?.find((row) => row.iso_3166_1 === "US");
    const ratings = new Set((us?.release_dates ?? [])
      .filter((row) => row.type === 2 || row.type === 3)
      .map((row) => row.certification?.trim().toUpperCase()).filter(Boolean));
    const certification = ratings.size === 1 ? [...ratings][0] : null;
    if (certification && genres.includes("Family")) {
      const family = assessFamilyFriendlyFromTmdb({ genres, usCertification: certification });
      if (family.family_min_age != null) {
        enriched.family_min_age = family.family_min_age;
        enriched.quick_filters = [...new Set([...filters, "family-friendly"])];
      }
    }
  }
  if (existing.length < 2) {
    try {
      const stills = await collectStills(match, { apiKey, existing, fetchImpl });
      if (stills.length > existing.length) enriched.scene_still_urls = stills;
    } catch {
      console.warn(`[film-screening] TMDB scene lookup unavailable for ${film.title}`);
    }
  }
  return enriched;
}
