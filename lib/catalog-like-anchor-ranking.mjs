/**
 * Sort the animation catalog by embedding proximity to one anchor film
 * (mood × aesthetic × storytelling, equal thirds, no similarity floor).
 */

import { cosineSimilarity, parseEmbedding } from "./per-like-catalog-ranking.mjs";

const EMBEDDING_CHUNK_SIZE = 100;
/** Per-table in-flight chunks. c=1 ~2.2s; c=2 ~1.9s; c≥3 contended slower. */
const EMBEDDING_CHUNK_CONCURRENCY = 2;

async function loadEmbeddingMap(supabase, tableName, filmIds) {
  const map = new Map();
  if (!filmIds.length) {
    return map;
  }

  const chunks = [];
  for (let i = 0; i < filmIds.length; i += EMBEDDING_CHUNK_SIZE) {
    chunks.push(filmIds.slice(i, i + EMBEDDING_CHUNK_SIZE));
  }

  let next = 0;
  async function worker() {
    while (next < chunks.length) {
      const index = next;
      next += 1;
      const chunk = chunks[index];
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
  }

  const workers = Math.min(EMBEDDING_CHUNK_CONCURRENCY, chunks.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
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
 * @param {Map<string, number[]>} map
 * @returns {Record<string, number[]>}
 */
export function embeddingMapToRecord(map) {
  /** @type {Record<string, number[]>} */
  const record = {};
  for (const [filmId, embedding] of map.entries()) {
    record[filmId] = embedding;
  }
  return record;
}

/**
 * @param {Record<string, number[]> | null | undefined} record
 * @returns {Map<string, number[]>}
 */
export function embeddingRecordToMap(record) {
  return new Map(Object.entries(record ?? {}));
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
 * Sort by proximity to the anchor, excluding the anchor itself.
 * ("More like this" should not open on the same film the user just clicked.)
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

  return rest;
}

/**
 * Load embeddings and reorder the catalog around one animation anchor.
 *
 * @param {{
 *   supabase: import("@supabase/supabase-js").SupabaseClient,
 *   films: Array<{ id: string, title?: string | null }>,
 *   like: string | null | undefined,
 *   loadEmbeddings?: (filmIds: string[]) => Promise<{
 *     moodByFilmId: Map<string, number[]>,
 *     aestheticByFilmId: Map<string, number[]>,
 *     storytellingByFilmId: Map<string, number[]>,
 *   }>,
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
  loadEmbeddings,
}) {
  const likeAnchor = resolveLikeAnchorFilm(films, like);
  if (!likeAnchor || !films?.length) {
    return null;
  }

  try {
    const filmIds = films.map((film) => film.id);
    const embeddings = loadEmbeddings
      ? await loadEmbeddings(filmIds)
      : await loadAnimationAxisEmbeddings(supabase, filmIds);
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

/**
 * Load axis embeddings once, then build proximity orders for every film.
 * Used by the offline rebuild job that fills film_catalog_like_orders.
 *
 * @param {{
 *   supabase: import("@supabase/supabase-js").SupabaseClient,
 *   films: Array<{ id: string, title?: string | null }>,
 *   loadEmbeddings?: (filmIds: string[]) => Promise<{
 *     moodByFilmId: Map<string, number[]>,
 *     aestheticByFilmId: Map<string, number[]>,
 *     storytellingByFilmId: Map<string, number[]>,
 *   }>,
 *   onProgress?: (done: number, total: number, title: string) => void,
 * }} args
 * @returns {Promise<Array<{
 *   likeAnchor: { id: string, title: string },
 *   orderedFilmIds: string[],
 * }>>}
 */
export async function buildAllAnimationLikeAnchorOrders({
  supabase,
  films,
  anchorFilms,
  loadEmbeddings,
  onProgress,
}) {
  const list = Array.isArray(films) ? films.filter((film) => film?.id) : [];
  if (!list.length) {
    return [];
  }

  const anchors = (
    Array.isArray(anchorFilms) && anchorFilms.length ? anchorFilms : list
  ).filter((film) => film?.id);

  const filmIds = list.map((film) => film.id);
  const embeddings = loadEmbeddings
    ? await loadEmbeddings(filmIds)
    : await loadAnimationAxisEmbeddings(supabase, filmIds);

  const orders = [];
  for (let index = 0; index < anchors.length; index += 1) {
    const film = anchors[index];
    const likeAnchor = {
      id: film.id,
      title: String(film.title ?? "").trim(),
    };
    const score = scoreAgainstAnimationAnchor(embeddings, likeAnchor.id);
    const ordered = sortFilmsByLikeAnchor({
      films: list,
      anchorId: likeAnchor.id,
      score,
    });
    orders.push({
      likeAnchor,
      orderedFilmIds: ordered.map((row) => row.id),
    });
    onProgress?.(
      index + 1,
      anchors.length,
      likeAnchor.title || likeAnchor.id
    );
  }

  return orders;
}
