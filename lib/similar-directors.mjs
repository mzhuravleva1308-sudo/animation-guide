/**
 * Similar-director matching for the catalog filter.
 *
 * A director is similar when meaning, mood, and visual atmosphere are all
 * close to at least one director of a film the viewer rated 7+.
 */

import meaningCatalog from "./director-meaning-tags.json" with { type: "json" };
import { LIKED_HIGH_RATING_THRESHOLD } from "./profile-film-scoring.mjs";

export const SIMILAR_DIRECTORS_MEANING_MIN = 0.08;
export const SIMILAR_DIRECTORS_MOOD_MIN = 0.12;
export const SIMILAR_DIRECTORS_VISUAL_MIN = 0.12;

const STOP = new Set([
  "with",
  "from",
  "that",
  "this",
  "across",
  "versus",
  "into",
  "under",
  "against",
  "through",
  "between",
  "and",
  "the",
  "for",
  "amid",
  "beyond",
]);

/**
 * @param {string | null | undefined} credit
 * @returns {string[]}
 */
export function splitDirectorCredit(credit) {
  return String(credit ?? "")
    .split(/\s*,\s*/)
    .map((name) => name.trim())
    .filter(Boolean);
}

/**
 * @param {string | null | undefined} name
 */
export function normalizeDirectorName(name) {
  return String(name ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * @param {string | null | undefined} name
 */
export function canonicalDirectorKey(name) {
  const key = normalizeDirectorName(name);
  if (!key) return "";
  return meaningCatalog.aliases[key] ?? key;
}

/**
 * @param {string[]} tags
 */
function tokenizeTags(tags) {
  const counts = new Map();
  for (const tag of tags ?? []) {
    const phrase = String(tag ?? "")
      .toLowerCase()
      .trim();
    if (!phrase) continue;
    counts.set(`phrase:${phrase}`, (counts.get(`phrase:${phrase}`) ?? 0) + 2);
    for (const word of phrase.split(/[^a-z0-9]+/)) {
      if (word.length <= 3 || STOP.has(word)) continue;
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  return counts;
}

/**
 * @param {Map<string, number>} tf
 * @param {Map<string, number>} df
 * @param {number} docCount
 */
function toTfIdf(tf, df, docCount) {
  const out = new Map();
  for (const [term, freq] of tf) {
    const idf = Math.log((docCount + 1) / ((df.get(term) ?? 0) + 1)) + 1;
    out.set(term, (1 + Math.log(freq)) * idf);
  }
  return out;
}

/**
 * @param {Map<string, number>} a
 * @param {Map<string, number>} b
 */
function cosineSparse(a, b) {
  if (!a?.size || !b?.size) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [term, value] of a) {
    na += value * value;
    if (b.has(term)) dot += value * b.get(term);
  }
  for (const value of b.values()) nb += value * value;
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/**
 * @param {Array<{ id: string, director?: string | null, moods?: string[] | null, aesthetic_tags?: string[] | null }>} films
 */
export function buildDirectorProfiles(films) {
  /** @type {Map<string, { key: string, name: string, filmIds: string[], meaningTags: string[], moods: string[], aestheticTags: string[] }>} */
  const directors = new Map();

  for (const film of films ?? []) {
    for (const rawName of splitDirectorCredit(film.director)) {
      const key = canonicalDirectorKey(rawName);
      if (!key) continue;
      if (!directors.has(key)) {
        const meaning = meaningCatalog.directors[key];
        directors.set(key, {
          key,
          name: meaning?.name ?? rawName,
          filmIds: [],
          meaningTags: meaning?.tags ?? [],
          moods: [],
          aestheticTags: [],
        });
      }
      const profile = directors.get(key);
      profile.filmIds.push(film.id);
      for (const mood of film.moods ?? []) {
        if (mood) profile.moods.push(String(mood));
      }
      for (const tag of film.aesthetic_tags ?? []) {
        if (tag) profile.aestheticTags.push(String(tag));
      }
    }
  }

  const profiles = [...directors.values()];
  const meaningDocs = profiles.map((profile) => tokenizeTags(profile.meaningTags));
  const moodDocs = profiles.map((profile) => tokenizeTags(profile.moods));
  const visualDocs = profiles.map((profile) =>
    tokenizeTags(profile.aestheticTags)
  );

  function documentFrequencies(docs) {
    const df = new Map();
    for (const doc of docs) {
      for (const term of doc.keys()) {
        df.set(term, (df.get(term) ?? 0) + 1);
      }
    }
    return df;
  }

  const meaningDf = documentFrequencies(meaningDocs);
  const moodDf = documentFrequencies(moodDocs);
  const visualDf = documentFrequencies(visualDocs);
  const docCount = profiles.length;

  return profiles.map((profile, index) => ({
    ...profile,
    meaningVec: toTfIdf(meaningDocs[index], meaningDf, docCount),
    moodVec: toTfIdf(moodDocs[index], moodDf, docCount),
    visualVec: toTfIdf(visualDocs[index], visualDf, docCount),
  }));
}

/**
 * @param {ReturnType<typeof buildDirectorProfiles>[number]} a
 * @param {ReturnType<typeof buildDirectorProfiles>[number]} b
 */
export function directorAxisSimilarity(a, b) {
  return {
    meaning: cosineSparse(a.meaningVec, b.meaningVec),
    mood: cosineSparse(a.moodVec, b.moodVec),
    visual: cosineSparse(a.visualVec, b.visualVec),
  };
}

/**
 * @param {{ meaning: number, mood: number, visual: number }} similarity
 * @param {{ meaningMin?: number, moodMin?: number, visualMin?: number }} [thresholds]
 */
export function isSimilarDirectorMatch(
  similarity,
  {
    meaningMin = SIMILAR_DIRECTORS_MEANING_MIN,
    moodMin = SIMILAR_DIRECTORS_MOOD_MIN,
    visualMin = SIMILAR_DIRECTORS_VISUAL_MIN,
  } = {}
) {
  return (
    similarity.meaning >= meaningMin &&
    similarity.mood >= moodMin &&
    similarity.visual >= visualMin
  );
}

/**
 * @param {{
 *   films: Array<{ id: string, director?: string | null, moods?: string[] | null, aesthetic_tags?: string[] | null }>,
 *   ratings: Array<{ film_id?: string, filmId?: string, rating?: number | null }>,
 *   thresholds?: { meaningMin?: number, moodMin?: number, visualMin?: number },
 * }} input
 */
export function selectSimilarDirectorFilmIds({
  films,
  ratings,
  thresholds,
} = {}) {
  const filmList = films ?? [];
  const filmById = new Map(filmList.map((film) => [film.id, film]));
  const likedDirectorKeys = new Set();

  for (const row of ratings ?? []) {
    const filmId = row.film_id ?? row.filmId;
    if (!filmId || Number(row.rating) < LIKED_HIGH_RATING_THRESHOLD) continue;
    const film = filmById.get(filmId);
    if (!film) continue;
    for (const name of splitDirectorCredit(film.director)) {
      const key = canonicalDirectorKey(name);
      if (key) likedDirectorKeys.add(key);
    }
  }

  if (!likedDirectorKeys.size) {
    return [];
  }

  const profiles = buildDirectorProfiles(filmList);
  const profileByKey = new Map(profiles.map((profile) => [profile.key, profile]));
  const likedProfiles = [...likedDirectorKeys]
    .map((key) => profileByKey.get(key))
    .filter(Boolean);

  if (!likedProfiles.length) {
    return [];
  }

  /** @type {Set<string>} */
  const filmIds = new Set();

  for (const candidate of profiles) {
    if (likedDirectorKeys.has(candidate.key)) continue;
    if (!candidate.meaningTags.length) continue;

    const matched = likedProfiles.some((liked) =>
      isSimilarDirectorMatch(directorAxisSimilarity(liked, candidate), thresholds)
    );
    if (!matched) continue;
    for (const filmId of candidate.filmIds) {
      filmIds.add(filmId);
    }
  }

  return [...filmIds];
}
