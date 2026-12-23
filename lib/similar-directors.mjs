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
 * @param {Array<{ film_id?: string, filmId?: string, rating?: number | null }>} ratings
 * @param {Map<string, { id: string, title?: string | null, director?: string | null }>} filmById
 */
function bestLikedFilmByDirector(ratings, filmById) {
  /** @type {Map<string, { filmId: string, title: string, directorName: string, directorCredit: string, rating: number }>} */
  const bestByDirector = new Map();

  for (const row of ratings ?? []) {
    const filmId = row.film_id ?? row.filmId;
    const rating = Number(row.rating);
    if (!filmId || rating < LIKED_HIGH_RATING_THRESHOLD) continue;
    const film = filmById.get(filmId);
    if (!film) continue;

    const directorCredit = String(film.director ?? "").trim();
    for (const rawName of splitDirectorCredit(film.director)) {
      const key = canonicalDirectorKey(rawName);
      if (!key) continue;
      const current = bestByDirector.get(key);
      const title = String(film.title ?? "").trim() || filmId;
      if (
        !current ||
        rating > current.rating ||
        (rating === current.rating && title.localeCompare(current.title) < 0)
      ) {
        bestByDirector.set(key, {
          filmId,
          title,
          directorName: rawName,
          directorCredit: directorCredit || rawName,
          rating,
        });
      }
    }
  }

  return bestByDirector;
}

/**
 * @param {{ meaning: number, mood: number, visual: number }} similarity
 */
function similarDirectorMatchScore(similarity) {
  return similarity.meaning + similarity.mood + similarity.visual;
}

/**
 * @param {{
 *   films: Array<{ id: string, title?: string | null, director?: string | null, moods?: string[] | null, aesthetic_tags?: string[] | null }>,
 *   ratings: Array<{ film_id?: string, filmId?: string, rating?: number | null }>,
 *   thresholds?: { meaningMin?: number, moodMin?: number, visualMin?: number },
 * }} input
 * @returns {Array<{
 *   filmId: string,
 *   similarDirectorName: string,
 *   likedDirectorName: string,
 *   likedFilmId: string,
 *   likedFilmTitle: string,
 * }>}
 */
export function selectSimilarDirectorMatches({
  films,
  ratings,
  thresholds,
} = {}) {
  const filmList = films ?? [];
  const filmById = new Map(filmList.map((film) => [film.id, film]));
  const likedFilms = bestLikedFilmByDirector(ratings, filmById);
  const likedDirectorKeys = new Set(likedFilms.keys());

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

  /** @type {Map<string, {
   *   filmId: string,
   *   similarDirectorName: string,
   *   likedDirectorName: string,
   *   likedFilmId: string,
   *   likedFilmTitle: string,
   *   score: number,
   * }>} */
  const matchByFilmId = new Map();

  for (const candidate of profiles) {
    if (likedDirectorKeys.has(candidate.key)) continue;
    if (!candidate.meaningTags.length) continue;

    let bestLiked = null;
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const liked of likedProfiles) {
      const similarity = directorAxisSimilarity(liked, candidate);
      if (!isSimilarDirectorMatch(similarity, thresholds)) continue;
      const score = similarDirectorMatchScore(similarity);
      if (score > bestScore) {
        bestScore = score;
        bestLiked = liked;
      }
    }
    if (!bestLiked) continue;

    const likedFilm = likedFilms.get(bestLiked.key);
    if (!likedFilm) continue;

    for (const filmId of candidate.filmIds) {
      const current = matchByFilmId.get(filmId);
      if (current && current.score >= bestScore) continue;
      matchByFilmId.set(filmId, {
        filmId,
        similarDirectorName: candidate.name,
        likedDirectorName:
          likedFilm.directorCredit || likedFilm.directorName || bestLiked.name,
        likedFilmId: likedFilm.filmId,
        likedFilmTitle: likedFilm.title,
        score: bestScore,
      });
    }
  }

  return [...matchByFilmId.values()].map(
    ({ score: _score, ...match }) => match
  );
}

/**
 * @param {{
 *   films: Array<{ id: string, title?: string | null, director?: string | null, moods?: string[] | null, aesthetic_tags?: string[] | null }>,
 *   ratings: Array<{ film_id?: string, filmId?: string, rating?: number | null }>,
 *   thresholds?: { meaningMin?: number, moodMin?: number, visualMin?: number },
 * }} input
 */
export function selectSimilarDirectorFilmIds(input = {}) {
  return selectSimilarDirectorMatches(input).map((match) => match.filmId);
}
