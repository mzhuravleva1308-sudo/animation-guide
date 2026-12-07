/**
 * Sort the animation catalog by embedding proximity to one anchor film
 * (mood × aesthetic × storytelling, equal thirds, no similarity floor).
 */

import { cosineSimilarity, parseEmbedding } from "./per-like-catalog-ranking.mjs";

async function loadEmbeddingMap(supabase, tableName, filmIds) {
  const map = new Map();
  if (!filmIds.length) {
    return map;
  }

  for (let i = 0; i < filmIds.length; i += 200) {
    const chunk = filmIds.slice(i, i + 200);
    const { data, error } = await supabase
      .from(tableName)
      .select("film_id, embedding")
      .in("film_id", chunk);
    if (error) {
      throw error;
    }
    for (const row of data ?? []) {
      const embedding = parseEmbedding(row.embedding);
      if (embedding) {
        map.set(row.film_id, embedding);
      }
    }
  }

  return map;
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} supabase
 * @param {string[]} filmIds
 */
export async function loadAnimationAxisEmbeddings(supabase, filmIds) {
  const uniqueIds = [...new Set((filmIds ?? []).filter(Boolean))];
  const [moodByFilmId, aestheticByFilmId, storytellingByFilmId] =
    await Promise.all([
      loadEmbeddingMap(supabase, "film_mood_embeddings", uniqueIds),
      loadEmbeddingMap(supabase, "film_aesthetic_embeddings", uniqueIds),
      loadEmbeddingMap(supabase, "film_storytelling_embeddings", uniqueIds),
    ]);

  return { moodByFilmId, aestheticByFilmId, storytellingByFilmId };
}

/**
 * Mean of three axis cosines vs the anchor. Missing embeddings score 0 on that axis.
 *
 * @param {{
 *   moodByFilmId: Map<string, number[]>,
 *   aestheticByFilmId: Map<string, number[]>,
 *   storytellingByFilmId: Map<string, number[]>,
 * }} embeddings
 * @param {string} anchorId
 * @returns {(candidate: { id: string }) => number}
 */
export function scoreAgainstAnimationAnchor(embeddings, anchorId) {
  const {
    moodByFilmId,
    aestheticByFilmId,
    storytellingByFilmId,
  } = embeddings;

  return (candidate) => {
    const mood = cosineSimilarity(
      moodByFilmId.get(candidate.id),
      moodByFilmId.get(anchorId)
    );
    const aesthetic = cosineSimilarity(
      aestheticByFilmId.get(candidate.id),
      aestheticByFilmId.get(anchorId)
    );
    const storytelling = cosineSimilarity(
      storytellingByFilmId.get(candidate.id),
      storytellingByFilmId.get(anchorId)
    );
    return (mood + aesthetic + storytelling) / 3;
  };
}

/**
 * @param {Array<{ id: string, title?: string | null }>} films
 * @param {string | null | undefined} rawLike
 * @returns {{ id: string, title: string } | null}
 */
export function resolveLikeAnchorFilm(films, rawLike) {
  const query = typeof rawLike === "string" ? rawLike.trim() : "";
  if (!query || !films?.length) {
    return null;
  }

  const byId = films.find((film) => film.id === query);
  if (byId) {
    return { id: byId.id, title: byId.title ?? "" };
  }

  const byExactTitle = films.find((film) => film.title === query);
  if (byExactTitle) {
    return { id: byExactTitle.id, title: byExactTitle.title ?? "" };
  }

  const lowered = query.toLowerCase();
  const byInsensitiveTitle = films.find(
    (film) => String(film.title ?? "").toLowerCase() === lowered
  );
  if (byInsensitiveTitle) {
    return {
      id: byInsensitiveTitle.id,
      title: byInsensitiveTitle.title ?? "",
    };
  }

  return null;
}

/**
 * Pin the anchor first; sort the rest by proximity score descending.
 *
 * @template {{ id: string, title?: string | null }} T
 * @param {{
 *   films: T[],
 *   anchorId: string,
 *   score: (film: T) => number,
 * }} args
 * @returns {T[]}
 */
export function sortFilmsByLikeAnchor({ films, anchorId, score }) {
  const list = Array.isArray(films) ? films : [];
  const anchor = list.find((film) => film.id === anchorId) ?? null;
  const rest = list.filter((film) => film.id !== anchorId);

  rest.sort((a, b) => {
    const scoreA = score(a);
    const scoreB = score(b);
    if (scoreB !== scoreA) {
      return scoreB - scoreA;
    }
    return (
      String(a.title ?? "").localeCompare(String(b.title ?? "")) ||
      String(a.id).localeCompare(String(b.id))
    );
  });

  return anchor ? [anchor, ...rest] : rest;
}

/**
 * Load embeddings and reorder the catalog around one animation anchor.
 *
 * @param {{
 *   supabase: import("@supabase/supabase-js").SupabaseClient,
 *   films: Array<{ id: string, title?: string | null }>,
 *   like: string | null | undefined,
 * }} args
 * @returns {Promise<{
 *   films: Array<{ id: string, title?: string | null }>,
 *   likeAnchor: { id: string, title: string },
 * } | null>}
 */
export async function buildAnimationLikeAnchorRanking({
  supabase,
  films,
  like,
}) {
  const likeAnchor = resolveLikeAnchorFilm(films, like);
  if (!likeAnchor || !films?.length) {
    return null;
  }

  try {
    const embeddings = await loadAnimationAxisEmbeddings(
      supabase,
      films.map((film) => film.id)
    );
    const score = scoreAgainstAnimationAnchor(embeddings, likeAnchor.id);
    return {
      films: sortFilmsByLikeAnchor({
        films,
        anchorId: likeAnchor.id,
        score,
      }),
      likeAnchor,
    };
  } catch (error) {
    console.error("[catalog] animation like-anchor embeddings unavailable", error);
    return null;
  }
}
