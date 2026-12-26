/**
 * In-memory taste cores for guest onboarding likes.
 * Clustering matches scripts/build-taste-cores.mjs, build-aesthetic-cores.mjs,
 * and build-live-action-axis-cores.mjs so attached scores stay aligned with
 * the post-signup rebuild.
 */

import { MEDIA_TYPE, MEDIA_TYPES, normalizeMediaType } from "./media-type.mjs";

const MIN_FILMS_IN_CORE = 3;
const FILM_SIMILARITY_THRESHOLD = 0.86;
const NEAREST_MOODS_LIMIT = 12;
const PROFILE_TAGS_LIMIT = 12;

function parseEmbedding(value) {
  if (!value) return null;
  if (Array.isArray(value)) return value.map(Number);
  if (typeof value === "string") {
    return value
      .replace("[", "")
      .replace("]", "")
      .split(",")
      .map((item) => Number(item.trim()));
  }
  return null;
}

function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function averageEmbeddings(embeddings) {
  if (embeddings.length === 0) return null;
  const size = embeddings[0].length;
  const result = Array(size).fill(0);
  for (const embedding of embeddings) {
    for (let i = 0; i < size; i += 1) {
      result[i] += embedding[i];
    }
  }
  return result.map((value) => value / embeddings.length);
}

function buildClusters(films) {
  const ordered = [...films].sort((a, b) =>
    String(a.id).localeCompare(String(b.id))
  );
  const clusters = [];
  const usedFilmIds = new Set();

  for (const film of ordered) {
    if (usedFilmIds.has(film.id)) continue;
    const cluster = [film];
    usedFilmIds.add(film.id);
    let changed = true;

    while (changed) {
      changed = false;
      const centerEmbedding = averageEmbeddings(
        cluster.map((clusterFilm) => clusterFilm.embedding)
      );
      for (const candidate of ordered) {
        if (usedFilmIds.has(candidate.id)) continue;
        const similarityToCenter = cosineSimilarity(
          candidate.embedding,
          centerEmbedding
        );
        if (similarityToCenter >= FILM_SIMILARITY_THRESHOLD) {
          cluster.push(candidate);
          usedFilmIds.add(candidate.id);
          changed = true;
        }
      }
    }
    clusters.push(cluster);
  }

  return clusters
    .filter((cluster) => cluster.length >= MIN_FILMS_IN_CORE)
    .sort(
      (a, b) =>
        b.length - a.length ||
        String(a[0]?.id ?? "").localeCompare(String(b[0]?.id ?? ""))
    );
}

function getNearestMoods(centerEmbedding, moodEmbeddings) {
  return Array.from(moodEmbeddings.entries())
    .map(([mood, embedding]) => ({
      mood,
      similarity: cosineSimilarity(centerEmbedding, embedding),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, NEAREST_MOODS_LIMIT)
    .map((item) => item.mood);
}

function frequencyTags(films, tagField) {
  const counts = new Map();
  for (const film of films) {
    for (const raw of film[tagField] ?? []) {
      const tag = String(raw ?? "")
        .trim()
        .toLowerCase();
      if (!tag) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, PROFILE_TAGS_LIMIT)
    .map(([tag]) => tag);
}

async function loadEmbeddingMap(supabase, tableName, filmIds) {
  const map = new Map();
  if (!filmIds.length) {
    return map;
  }

  const { data, error } = await supabase
    .from(tableName)
    .select("film_id, embedding")
    .in("film_id", filmIds);

  if (error) {
    throw error;
  }

  for (const row of data ?? []) {
    const embedding = parseEmbedding(row.embedding);
    if (embedding) {
      map.set(row.film_id, embedding);
    }
  }

  return map;
}

async function loadMoodEmbeddings(supabase) {
  const { data, error } = await supabase
    .from("mood_embeddings")
    .select("mood, embedding");
  if (error) throw error;

  const map = new Map();
  for (const row of data ?? []) {
    const embedding = parseEmbedding(row.embedding);
    if (embedding) {
      map.set(String(row.mood ?? "").trim().toLowerCase(), embedding);
    }
  }
  return map;
}

function coreMetrics(cluster, filmsWithEmbeddings) {
  const averageRating =
    cluster.reduce((sum, film) => sum + film.rating, 0) / cluster.length;
  return {
    strength: Number((averageRating / 10).toFixed(3)),
    average_rating: Number(averageRating.toFixed(2)),
    coverage: Number((cluster.length / filmsWithEmbeddings.length).toFixed(3)),
    maturity: cluster.length >= 3 ? "stable" : "emerging",
    film_ids: cluster.map((film) => film.id),
    film_titles: cluster.map((film) => film.title),
  };
}

function buildMoodLikeCores({
  films,
  rating,
  mediaType,
  coreType,
  embeddingByFilmId,
  moodEmbeddings,
  tagField,
  fallbackToAllFilms,
}) {
  const ratedFilms = films
    .filter(
      (film) =>
        normalizeMediaType(film.media_type, MEDIA_TYPE.animation) === mediaType
    )
    .map((film) => ({
      ...film,
      rating,
      media_type: mediaType,
    }))
    .filter((film) => film.id && film.moods?.length);

  const filmsWithEmbeddings = ratedFilms
    .map((film) => ({
      ...film,
      embedding: embeddingByFilmId.get(film.id),
    }))
    .filter((film) => film.embedding);

  if (filmsWithEmbeddings.length < MIN_FILMS_IN_CORE) {
    return [];
  }

  const clusters = buildClusters(filmsWithEmbeddings);
  if (
    fallbackToAllFilms &&
    clusters.length === 0 &&
    filmsWithEmbeddings.length > 0
  ) {
    clusters.push(filmsWithEmbeddings);
  }

  return clusters.map((cluster, index) => {
    const centerEmbedding = averageEmbeddings(
      cluster.map((film) => film.embedding)
    );
    const nearestMoods = getNearestMoods(centerEmbedding, moodEmbeddings);
    return {
      media_type: mediaType,
      core_type: coreType,
      core_index: index + 1,
      ...coreMetrics(cluster, filmsWithEmbeddings),
      nearest_moods: nearestMoods,
      center_embedding: centerEmbedding,
      centerEmbedding,
      [tagField]: nearestMoods,
    };
  });
}

function buildLiveActionAxisCores({
  films,
  rating,
  coreType,
  filmTagField,
  profileTagField,
  embeddingByFilmId,
}) {
  const ratedFilms = films
    .filter(
      (film) =>
        normalizeMediaType(film.media_type, MEDIA_TYPE.animation) ===
        MEDIA_TYPE.liveAction
    )
    .map((film) => ({
      ...film,
      rating,
      media_type: MEDIA_TYPE.liveAction,
    }))
    .filter((film) => film.id && (film[filmTagField] ?? []).length > 0);

  const filmsWithEmbeddings = ratedFilms
    .map((film) => ({
      ...film,
      embedding: embeddingByFilmId.get(film.id),
    }))
    .filter((film) => film.embedding);

  if (filmsWithEmbeddings.length < MIN_FILMS_IN_CORE) {
    return [];
  }

  let clusters = buildClusters(filmsWithEmbeddings);
  if (clusters.length === 0 && filmsWithEmbeddings.length > 0) {
    clusters = [filmsWithEmbeddings];
  }

  return clusters.map((cluster, index) => {
    const centerEmbedding = averageEmbeddings(
      cluster.map((film) => film.embedding)
    );
    const profileTags = frequencyTags(cluster, filmTagField);
    return {
      media_type: MEDIA_TYPE.liveAction,
      core_type: coreType,
      core_index: index + 1,
      ...coreMetrics(cluster, filmsWithEmbeddings),
      nearest_moods: profileTags,
      center_embedding: centerEmbedding,
      centerEmbedding,
      [profileTagField]: profileTags,
    };
  });
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} supabase
 * @param {{ filmIds: string[], rating: number }} input
 * @returns {Promise<Record<string, object[]>>}
 */
export async function computeGuestOnboardingTasteCores(supabase, input) {
  const filmIds = [...new Set(input.filmIds ?? [])];
  const rating = Number(input.rating);
  const coresByMedia = Object.fromEntries(MEDIA_TYPES.map((media) => [media, []]));

  if (!filmIds.length) {
    return coresByMedia;
  }

  const { data: films, error } = await supabase
    .from("films")
    .select(
      "id, title, moods, aesthetic_tags, visual_world_tags, storytelling_tags, media_type"
    )
    .in("id", filmIds);

  if (error) {
    throw error;
  }

  const likedFilms = films ?? [];
  const [
    moodEmbeddings,
    moodByFilmId,
    aestheticByFilmId,
    visualWorldByFilmId,
    storytellingByFilmId,
  ] = await Promise.all([
    loadMoodEmbeddings(supabase),
    loadEmbeddingMap(supabase, "film_mood_embeddings", filmIds),
    loadEmbeddingMap(supabase, "film_aesthetic_embeddings", filmIds),
    loadEmbeddingMap(supabase, "film_visual_world_embeddings", filmIds),
    loadEmbeddingMap(supabase, "film_storytelling_embeddings", filmIds),
  ]);

  for (const mediaType of MEDIA_TYPES) {
    coresByMedia[mediaType] = [
      ...buildMoodLikeCores({
        films: likedFilms,
        rating,
        mediaType,
        coreType: "emotional",
        embeddingByFilmId: moodByFilmId,
        moodEmbeddings,
        tagField: "emotional_profile_tags",
        fallbackToAllFilms: true,
      }),
      ...buildMoodLikeCores({
        films: likedFilms,
        rating,
        mediaType,
        coreType: "aesthetic",
        embeddingByFilmId: aestheticByFilmId,
        moodEmbeddings,
        tagField: "aesthetic_profile_tags",
        fallbackToAllFilms: false,
      }),
    ];
  }

  coresByMedia[MEDIA_TYPE.liveAction] = [
    ...(coresByMedia[MEDIA_TYPE.liveAction] ?? []),
    ...buildLiveActionAxisCores({
      films: likedFilms,
      rating,
      coreType: "visual_world",
      filmTagField: "visual_world_tags",
      profileTagField: "visual_world_profile_tags",
      embeddingByFilmId: visualWorldByFilmId,
    }),
    ...buildLiveActionAxisCores({
      films: likedFilms,
      rating,
      coreType: "storytelling",
      filmTagField: "storytelling_tags",
      profileTagField: "storytelling_profile_tags",
      embeddingByFilmId: storytellingByFilmId,
    }),
  ];

  return coresByMedia;
}
