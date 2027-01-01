import sharp from "sharp";
import {
  MAX_FILM_SCENE_STILLS,
  normalizeFilmSceneStillUrls,
} from "./film-scene-stills.mjs";

// Mean RGB distance on a 48x27 grid, calibrated on the pending discovery queue:
// poster copies measured up to 35 and clean scenes from 40; repeated shots up to 29
// and different scenes from 33 (dark films sit close together).
const POSTER_COPY_DISTANCE = 38;
const DUPLICATE_SCENE_DISTANCE = 32;

const filePathPattern = /^\/[a-z0-9_-]+\.(?:jpe?g|png|webp)$/i;
const tmdbImage = (size, path) => `https://image.tmdb.org/t/p/${size}${path}`;

async function fetchGrid(path, fetchImpl, positions, size = "w300") {
  const response = await fetchImpl(tmdbImage(size, path), {
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return [];
  const image = sharp(Buffer.from(await response.arrayBuffer())).toColourspace("srgb");
  return Promise.all(positions.map((position) =>
    image.clone().resize(48, 27, { fit: "cover", position }).removeAlpha().raw().toBuffer()
  ));
}

function distance(a, b) {
  let total = 0;
  for (let i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i]);
  return total / a.length;
}

/**
 * Clean, distinct TMDB scenes only: no localized key art, poster copies or trailer grabs.
 * The match must already be verified. Press URLs supplied by an editor take priority.
 */
export async function collectTmdbFilmSceneStills(movie, {
  apiKey,
  existing = [],
  fetchImpl = fetch,
} = {}) {
  const posterPath = filePathPattern.test(movie?.poster_path) ? movie.poster_path : null;
  const poster = posterPath ? tmdbImage("original", posterPath) : null;
  const selected = normalizeFilmSceneStillUrls(existing, [poster]);
  if (selected.length >= MAX_FILM_SCENE_STILLS || !movie?.id || !apiKey) return selected;

  const url = new URL(`https://api.themoviedb.org/3/movie/${Number(movie.id)}/images`);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("include_image_language", "null");
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`TMDB scene lookup failed (${response.status})`);
  const { backdrops = [] } = await response.json();
  const candidates = backdrops
    .filter((still) => !still.iso_639_1 && still.width >= 640 &&
      still.aspect_ratio >= 1.5 && filePathPattern.test(still.file_path))
    .sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0) || b.width - a.width)
    .slice(0, 10);
  if (!candidates.length) return selected;

  const comparePaths = selected.flatMap((src) => {
    const url = new URL(src);
    const path = url.pathname.replace(/^\/t\/p\/[^/]+\//, "/");
    return url.hostname === "image.tmdb.org" && filePathPattern.test(path) ? [path] : [];
  });
  // Only fetch TMDB assets server-side. External press stills are reviewed in the admin.
  const [posterGrids, ...existingGrids] = await Promise.all([
    posterPath ? fetchGrid(posterPath, fetchImpl, ["north", "centre", "south"], "w500") : [],
    ...comparePaths.map((path) => fetchGrid(path, fetchImpl, ["centre"]).catch(() => [])),
  ]);
  if (posterPath && !posterGrids.length) return selected;
  const pickedGrids = existingGrids.flat();
  for (let offset = 0; offset < candidates.length; offset += 3) {
    const batch = await Promise.all(candidates.slice(offset, offset + 3).map(async (still) => {
      const src = tmdbImage("w1280", still.file_path);
      if (normalizeFilmSceneStillUrls([...selected, src], [poster]).length === selected.length) {
        return null;
      }
      const [grid] = await fetchGrid(still.file_path, fetchImpl, ["centre"]).catch(() => []);
      return grid ? { src, grid } : null;
    }));
    for (const candidate of batch) {
      if (!candidate ||
          posterGrids.some((grid) => distance(grid, candidate.grid) < POSTER_COPY_DISTANCE) ||
          pickedGrids.some((grid) => distance(grid, candidate.grid) < DUPLICATE_SCENE_DISTANCE)) continue;
      selected.push(candidate.src);
      pickedGrids.push(candidate.grid);
      if (selected.length === MAX_FILM_SCENE_STILLS) return selected;
    }
  }
  return selected;
}
