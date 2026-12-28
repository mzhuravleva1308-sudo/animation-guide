import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { publicContentCacheOptions } from "@/lib/public-content-cache";
import { attachPublicFestivalBadges } from "@/lib/attach-public-festival-badges";
import {
  createCatalogPageLoadTimer,
  timeAsyncStage,
  timeSyncStage,
} from "@/lib/catalog-page-load-log";
import {
  getAuthUserSummary,
  type AuthUserSummary,
} from "@/lib/auth/session";
import { pickAnimationCatalogScoreMode } from "@/lib/animation-score-mode.mjs";
import { canAccessLiveActionCatalog } from "@/lib/live-action-catalog-access";
import {
  canBrowseFullPublicCatalog,
  slicePublicCatalogFilmsForViewer,
} from "@/lib/guest-catalog-access";
import { pickGuestOnboardingFilms } from "@/lib/guest-onboarding";
import { attachCatalogFilmStills } from "@/lib/catalog-film-stills";
import {
  MEDIA_TYPE,
  SCORE_MODE,
  normalizeMediaType,
  normalizeScoreMode,
  parseCatalogRankingParams,
  type CatalogRankingParams,
  type MediaType,
} from "@/lib/media-type";
import { normalizeFilms } from "@/lib/normalize-film";
import {
  countLikedHighRatingsForRanking,
  LIKED_HIGH_RATING_THRESHOLD,
  sortFilmsByColdStart,
  sortFilmsForDualModeCatalog,
} from "@/lib/profile-film-scoring";
import {
  findSingleHighLikeFilmId,
  shouldUseSingleLikeCatalogOrder,
} from "@/lib/single-like-catalog-ranking.mjs";
import {
  buildAnimationLikeAnchorRanking,
  loadAnimationAxisEmbeddings,
  resolveLikeAnchorFilm,
} from "@/lib/catalog-like-anchor-ranking.mjs";
import likeAnchorSeedOrders from "@/lib/catalog-like-anchor-seed-orders.json";
import { buildLiveActionPerLikeRerank } from "@/lib/live-action-per-like-rerank.mjs";
import {
  assertCacheablePublicCatalogBase,
  isPublicCatalogBaseLoadError,
} from "@/lib/public-catalog-base-cache.mjs";
import {
  applyPublicCatalogMediaTypeFilter,
  applyPublicCatalogVisibilityFilter,
} from "@/lib/public-catalog-films.mjs";
import { supabase } from "@/lib/supabase";
import {
  loadCatalogUpdatedLabel,
  loadCatalogUpdatedShortLabel,
} from "@/lib/load-catalog-last-updated";
import {
  canAccessFreshTastePicks,
  selectFreshTastePicks,
} from "@/lib/fresh-taste-picks.mjs";
import { loadRecentCatalogFilmIds } from "@/lib/load-recent-catalog-film-ids";
import { loadSimilarDirectorMatches } from "@/lib/load-similar-director-film-ids";
import { getAdminSupabase } from "@/lib/supabase/admin";
import {
  PUBLIC_CATALOG_FILM_FIELDS_LEGACY_WITH_WATCH,
  PUBLIC_CATALOG_FILM_FIELDS_LEGACY_WITHOUT_WATCH,
  PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH,
  PUBLIC_CATALOG_FILM_FIELDS_WITHOUT_WATCH,
  isMissingFamilyMinAgeColumnError,
  isMissingProductionCountriesColumnError,
  isMissingWatchAvailabilityColumnError,
  resolvePublicCatalogFilmSelect,
} from "@/lib/films-select-fields.mjs";
import { normalizeWatchAvailability } from "@/lib/film-watch-availability.mjs";
import { Film } from "@/types/film";
import type { FestivalBadge } from "@/types/festival-badge";

/** Cards are large; keep first paint HTML small. Signed-in clients keep the full list for filters. Guests receive the first page only. */
export const PUBLIC_CATALOG_PAGE_SIZE = 24;

/**
 * Catalog UI only needs "has somewhere to watch" (Watch → Google). Drop regions,
 * deep links, and badge copy that balloon the RSC/JSON payload (~2MB home HTML).
 */
function compactFilmForPublicCatalogClient(film: Film): Film {
  const watch = normalizeWatchAvailability(film.watch_availability);
  const watch_availability = watch?.offers.length
    ? {
        source: "tmdb" as const,
        checked_at: watch.checked_at,
        tmdb_id: watch.tmdb_id,
        offers: [
          {
            provider: "available",
            type: "flatrate" as const,
            regions: ["US"],
          },
        ],
      }
    : null;

  const festival_badges = Array.isArray(film.festival_badges)
    ? film.festival_badges.map(
        (badge): FestivalBadge => ({
          id: badge.id,
          label: badge.label,
          fullName: "",
          description: "",
          color: "",
          backgroundColor: "",
        })
      )
    : film.festival_badges;

  return attachCatalogFilmStills({
    ...film,
    watch_availability,
    festival_badges,
  });
}

function catalogFilmsForViewer(rankedFilms: Film[], auth: AuthUserSummary | null) {
  const compacted = rankedFilms.map(compactFilmForPublicCatalogClient);
  const windowed = slicePublicCatalogFilmsForViewer(compacted, {
    authenticated: canBrowseFullPublicCatalog(auth),
    pageSize: PUBLIC_CATALOG_PAGE_SIZE,
  });
  const visibleIds = new Set(windowed.films.map((film) => film.id));

  return {
    films: windowed.films,
    catalogTotalCount: windowed.catalogTotalCount,
    guestOnboardingFilms: canBrowseFullPublicCatalog(auth)
      ? []
      : pickGuestOnboardingFilms(compacted).map(compactFilmForPublicCatalogClient),
    visibleIds,
  };
}

function awardWinningFilmIdsForViewer(
  awardWinningFilmIds: string[],
  visibleIds: Set<string>,
  auth: AuthUserSummary | null
) {
  if (canBrowseFullPublicCatalog(auth)) {
    return awardWinningFilmIds;
  }
  return awardWinningFilmIds.filter((id) => visibleIds.has(id));
}

export type CatalogRankingMode =
  | "smart"
  | "smart-cross"
  | "cold-start"
  | "like-anchor";

export type CatalogLikeAnchor = {
  id: string;
  title: string;
};

function normalizeCatalogRankingMode(value: unknown): CatalogRankingMode {
  if (
    value === "smart" ||
    value === "smart-cross" ||
    value === "cold-start" ||
    value === "like-anchor"
  ) {
    return value;
  }
  return "cold-start";
}

/**
 * Fields actually rendered on catalog FilmCards / quick filters / cold-start sort.
 * Prefer watch_availability; loader falls back if the column is not migrated yet.
 */
export const PUBLIC_CATALOG_FILM_FIELDS = PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH;

type ProfileRatingRow = {
  film_id: string;
  rating: number;
  media_type: MediaType;
  updated_at?: string | null;
};

type ProfileFilmScoreRow = {
  film_id: string;
  emotional_score: number | null;
  material_score: number | null;
  visual_world_score?: number | null;
  storytelling_score?: number | null;
};

type PersonalizedCatalogData = {
  ratings: ProfileRatingRow[];
  savedFilmIds: string[];
  /** profile_film_lists.created_at epoch ms by film_id */
  savedAtMs: Record<string, number>;
  scoreRows: ProfileFilmScoreRow[] | null;
  scoresUnavailable: boolean;
  /** Newest profile_film_scores.computed_at for this profile (any mode). */
  scoresLastComputedAt: string | null;
  /** True while a rating-triggered score rebuild is queued or running. */
  scoreRebuildPending: boolean;
  ratingsMs: number;
  savedMs: number;
  scoresMs: number | null;
};

type PublicCatalogBase = {
  films: Film[];
  awardWinningFilmIds: string[];
  loadError: string | null;
  filmsMs: number;
  awardIdsMs: number;
  festivalBadgesMs: number;
};

const emptyPersonalized = (): PersonalizedCatalogData => ({
  ratings: [],
  savedFilmIds: [],
  savedAtMs: {},
  scoreRows: null,
  scoresUnavailable: false,
  scoresLastComputedAt: null,
  scoreRebuildPending: false,
  ratingsMs: 0,
  savedMs: 0,
  scoresMs: null,
});

function epochMsFromIso(value: string | null | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function scoresLastComputedAtFromRows(
  rows: { computed_at?: string | null }[] | null | undefined
): string | null {
  const value = rows?.[0]?.computed_at;
  return typeof value === "string" && value.length > 0 ? value : null;
}

async function loadPersonalizedCatalogRankingData(
  profileId: string,
  ranking: CatalogRankingParams
): Promise<PersonalizedCatalogData> {
  try {
    const adminSupabase = getAdminSupabase();

    const [ratingsTimed, savedTimed, lastComputedTimed, rebuildJobTimed] =
      await Promise.all([
      timeAsyncStage(() =>
        adminSupabase
          .from("film_ratings")
          .select("film_id, rating, updated_at, films(media_type)")
          .eq("profile_id", profileId)
      ),
      timeAsyncStage(() =>
        adminSupabase
          .from("profile_film_lists")
          .select("film_id, created_at")
          .eq("profile_id", profileId)
          .eq("list_type", "to_watch")
      ),
      timeAsyncStage(() =>
        adminSupabase
          .from("profile_film_scores")
          .select("computed_at")
          .eq("profile_id", profileId)
          .order("computed_at", { ascending: false })
          .limit(1)
      ),
      timeAsyncStage(() =>
        adminSupabase
          .from("profile_score_rebuild_jobs")
          .select("status")
          .eq("profile_id", profileId)
          .maybeSingle()
      ),
    ]);

    const { data: ratingRows, error: ratingsError } = ratingsTimed.value;
    const { data: savedRows, error: savedError } = savedTimed.value;
    const { data: lastComputedRows, error: lastComputedError } =
      lastComputedTimed.value;
    const { data: rebuildJob, error: rebuildJobError } = rebuildJobTimed.value;

    if (savedError) {
      console.error("[catalog] saved list load error", savedError);
    }
    if (lastComputedError) {
      console.error(
        "[catalog] scores last computed_at load error",
        lastComputedError
      );
    }

    const scoresLastComputedAt =
      scoresLastComputedAtFromRows(lastComputedRows);
    if (rebuildJobError) {
      console.error("[catalog] score rebuild job load error", rebuildJobError);
    }
    const scoreRebuildPending =
      rebuildJob?.status === "pending" || rebuildJob?.status === "running";

    const savedAtMs: Record<string, number> = {};
    const savedFilmIds: string[] = [];
    for (const row of (savedRows as
      | { film_id: string; created_at?: string | null }[]
      | null) ?? []) {
      if (!row.film_id) continue;
      savedFilmIds.push(row.film_id);
      const ms = epochMsFromIso(row.created_at);
      if (ms != null) {
        savedAtMs[row.film_id] = ms;
      }
    }

    if (ratingsError) {
      console.error("[catalog] ratings load error", ratingsError);
      return {
        ratings: [],
        savedFilmIds,
        savedAtMs,
        scoreRows: null,
        scoresUnavailable: true,
        scoresLastComputedAt,
        scoreRebuildPending,
        ratingsMs: ratingsTimed.ms,
        savedMs: savedTimed.ms,
        scoresMs: null,
      };
    }

    const ratings: ProfileRatingRow[] = (
      (ratingRows as
        | {
            film_id: string;
            rating: number;
            updated_at?: string | null;
            films?: { media_type?: string | null } | null;
          }[]
        | null) ?? []
    ).map((row) => ({
      film_id: row.film_id,
      rating: row.rating,
      updated_at: row.updated_at ?? null,
      media_type: normalizeMediaType(
        row.films?.media_type,
        MEDIA_TYPE.animation
      ),
    }));

    const unlockCount = countLikedHighRatingsForRanking(ratings, {
      scoreMode: ranking.scoreMode,
      sourceMedia: ranking.sourceMedia,
      mediaType: ranking.mediaType,
    });

    if (unlockCount === 0) {
      return {
        ratings,
        savedFilmIds,
        savedAtMs,
        scoreRows: null,
        scoresUnavailable: false,
        scoresLastComputedAt,
        scoreRebuildPending,
        ratingsMs: ratingsTimed.ms,
        savedMs: savedTimed.ms,
        scoresMs: null,
      };
    }

    const {
      value: { data: scoreRows, error: scoresError },
      ms: scoresMs,
    } = await timeAsyncStage(async () => {
      const selectScores = (scoreMode: string) =>
        adminSupabase
          .from("profile_film_scores")
          .select(
            "film_id, emotional_score, material_score, visual_world_score, storytelling_score"
          )
          .eq("profile_id", profileId)
          .eq("score_mode", scoreMode)
          .eq("source_media", ranking.sourceMedia);

      if (
        ranking.mediaType === MEDIA_TYPE.animation &&
        ranking.scoreMode === SCORE_MODE.native3Axis
      ) {
        const [threeAxisResult, nativeResult] = await Promise.all([
          selectScores(SCORE_MODE.native3Axis),
          selectScores(SCORE_MODE.native),
        ]);
        const error = threeAxisResult.error ?? nativeResult.error;
        if (error) {
          return { data: null, error };
        }

        const effectiveMode = pickAnimationCatalogScoreMode({
          threeAxisCount: threeAxisResult.data?.length ?? 0,
          nativeCount: nativeResult.data?.length ?? 0,
        }) as CatalogRankingParams["scoreMode"];
        ranking.scoreMode = effectiveMode;
        return {
          data:
            effectiveMode === SCORE_MODE.native3Axis
              ? threeAxisResult.data
              : nativeResult.data,
          error: null,
        };
      }

      return selectScores(ranking.scoreMode);
    });

    if (scoresError) {
      console.error("[catalog] profile_film_scores load error", scoresError);
      return {
        ratings,
        savedFilmIds,
        savedAtMs,
        scoreRows: null,
        scoresUnavailable: true,
        scoresLastComputedAt,
        scoreRebuildPending,
        ratingsMs: ratingsTimed.ms,
        savedMs: savedTimed.ms,
        scoresMs,
      };
    }

    return {
      ratings,
      savedFilmIds,
      savedAtMs,
      scoreRows: (scoreRows as ProfileFilmScoreRow[] | null) ?? [],
      scoresUnavailable: false,
      scoresLastComputedAt,
      scoreRebuildPending,
      ratingsMs: ratingsTimed.ms,
      savedMs: savedTimed.ms,
      scoresMs,
    };
  } catch (error) {
    console.error("[catalog] personalized ranking data unavailable", error);
    return {
      ratings: [],
      savedFilmIds: [],
      savedAtMs: {},
      scoreRows: null,
      scoresUnavailable: true,
      scoresLastComputedAt: null,
      scoreRebuildPending: false,
      ratingsMs: 0,
      savedMs: 0,
      scoresMs: null,
    };
  }
}

async function loadPublicCatalogFilms(mediaType: string) {
  const catalogDb = getAdminSupabase();
  let select = PUBLIC_CATALOG_FILM_FIELDS_WITH_WATCH;
  let result = await applyPublicCatalogMediaTypeFilter(
    applyPublicCatalogVisibilityFilter(catalogDb.from("films").select(select)),
    mediaType
  );

  if (
    result.error &&
    (isMissingWatchAvailabilityColumnError(result.error.message) ||
      isMissingProductionCountriesColumnError(result.error.message) ||
      isMissingFamilyMinAgeColumnError(result.error.message))
  ) {
    select = resolvePublicCatalogFilmSelect(result.error.message);
    result = await applyPublicCatalogMediaTypeFilter(
      applyPublicCatalogVisibilityFilter(catalogDb.from("films").select(select)),
      mediaType
    );
  }

  // Production-countries missing alone (watch ok) already handled above; if the
  // retry still fails on watch after stripping production columns, drop watch.
  if (
    result.error &&
    isMissingWatchAvailabilityColumnError(result.error.message)
  ) {
    result = await applyPublicCatalogMediaTypeFilter(
      applyPublicCatalogVisibilityFilter(
        catalogDb
          .from("films")
          .select(PUBLIC_CATALOG_FILM_FIELDS_LEGACY_WITHOUT_WATCH)
      ),
      mediaType
    );
  }

  // family_min_age may still be missing after a production-countries legacy path.
  if (result.error && isMissingFamilyMinAgeColumnError(result.error.message)) {
    select = resolvePublicCatalogFilmSelect(result.error.message, {
      withWatch: !isMissingWatchAvailabilityColumnError(result.error.message),
    });
    result = await applyPublicCatalogMediaTypeFilter(
      applyPublicCatalogVisibilityFilter(catalogDb.from("films").select(select)),
      mediaType
    );
  }

  return result;
}

async function loadPublicCatalogBaseUncached(
  mediaType: string
): Promise<PublicCatalogBase> {
  const [filmsTimed, awardIdsTimed] = await Promise.all([
    timeAsyncStage(() => loadPublicCatalogFilms(mediaType)),
    timeAsyncStage(() =>
      supabase
        .from("film_festival_recognitions")
        .select("film_id")
        .eq("import_source", "manual_verified_major_awards_v1")
        .eq("recognition_type", "award")
        // Top prizes + jury honourable mentions at verified major festivals.
        .in("award_result", [
          "grand_prize",
          "winner",
          "jury_prize",
          "mention",
        ])
    ),
  ]);

  const { data: filmsData, error } = filmsTimed.value;
  const { data: awardRecognitionRows } = awardIdsTimed.value;

  const {
    value: filmsNormalized,
    ms: festivalBadgesMs,
  } = await timeAsyncStage(() =>
    attachPublicFestivalBadges(
      supabase,
      normalizeFilms((filmsData as Film[] | null) ?? [])
    )
  );

  const awardWinningFilmIds = Array.from(
    new Set(
      (awardRecognitionRows ?? [])
        .map((row: { film_id?: string | null }) => row.film_id)
        .filter((filmId): filmId is string => Boolean(filmId))
    )
  );

  return {
    films: filmsNormalized,
    awardWinningFilmIds,
    loadError: error?.message ?? null,
    filmsMs: filmsTimed.ms,
    awardIdsMs: awardIdsTimed.ms,
    festivalBadgesMs,
  };
}

function getCachedPublicCatalogBaseLoader(mediaType: string) {
  return unstable_cache(
    async (): Promise<PublicCatalogBase> =>
      assertCacheablePublicCatalogBase(
        await loadPublicCatalogBaseUncached(mediaType)
      ) as PublicCatalogBase,
    [
      "public-film-catalog-base",
      "fields-v4-watch",
      "badges-stuttgart-v1",
      "awards-mention-v1",
      "no-error-cache-v1",
      mediaType,
    ],
    publicContentCacheOptions()
  );
}

type AnimationAxisEmbeddings = {
  moodByFilmId: Map<string, number[]>;
  aestheticByFilmId: Map<string, number[]>;
  storytellingByFilmId: Map<string, number[]>;
};

type ProcessMemoryEmbeddingCache = {
  key: string;
  expiresAt: number;
  embeddings: AnimationAxisEmbeddings;
};

type ProcessMemoryOrderCache = {
  key: string;
  expiresAt: number;
  likeAnchor: CatalogLikeAnchor;
  orderedIds: string[];
};

/** Warm-lambda memory — avoids re-fetching ~MB of vectors on every like=. */
let processEmbeddingCache: ProcessMemoryEmbeddingCache | null = null;
const processOrderCache = new Map<string, ProcessMemoryOrderCache>();
const PROCESS_EMBEDDING_TTL_MS = 10 * 60 * 1000;
const PROCESS_ORDER_TTL_MS = 10 * 60 * 1000;
/** Skip durable table after first missing-relation error on this isolate. */
let durableLikeOrdersUnavailable = false;

function hashFilmIdsForCache(filmIds: string[]) {
  return createHash("sha256").update(filmIds.join(",")).digest("hex");
}

async function loadCachedAnimationAxisEmbeddings(
  filmIds: string[]
): Promise<AnimationAxisEmbeddings> {
  const uniqueIds = [...new Set(filmIds.filter(Boolean))].sort();
  const cacheKey = hashFilmIdsForCache(uniqueIds);
  const now = Date.now();

  if (
    processEmbeddingCache &&
    processEmbeddingCache.key === cacheKey &&
    processEmbeddingCache.expiresAt > now
  ) {
    return processEmbeddingCache.embeddings;
  }

  // Keep vectors in-process only. Putting full embeddings in unstable_cache
  // serializes megabytes of floats and can make warm hits slower than useful.
  const embeddings = await loadAnimationAxisEmbeddings(
    getAdminSupabase(),
    uniqueIds
  );
  processEmbeddingCache = {
    key: cacheKey,
    expiresAt: now + PROCESS_EMBEDDING_TTL_MS,
    embeddings,
  };
  return embeddings;
}

type CachedLikeAnchorOrder = {
  likeAnchor: CatalogLikeAnchor;
  orderedIds: string[];
};

function hydrateLikeAnchorOrder(
  films: Film[],
  likeAnchor: CatalogLikeAnchor,
  orderedIds: string[],
  options?: { allowPartial?: boolean }
) {
  const byId = new Map(films.map((film) => [film.id, film]));
  const seen = new Set<string>();
  const orderedFilms: Film[] = [];
  for (const id of orderedIds) {
    // Seed/cache may still pin the anchor first — never show it in "Movies like".
    if (id === likeAnchor.id) {
      continue;
    }
    const film = byId.get(id);
    if (!film || seen.has(id)) {
      continue;
    }
    seen.add(id);
    orderedFilms.push(film);
  }

  const catalogWithoutAnchor = films.filter(
    (film) => film.id !== likeAnchor.id
  );

  if (orderedFilms.length === catalogWithoutAnchor.length) {
    return { likeAnchor, films: orderedFilms };
  }

  if (!options?.allowPartial || orderedFilms.length === 0) {
    return null;
  }

  // Catalog drifted vs seed/cache — keep proximity order for known ids,
  // append newcomers by title so the page still responds instantly.
  const remainder = catalogWithoutAnchor
    .filter((film) => !seen.has(film.id))
    .sort((a, b) => {
      const titleCmp = String(a.title ?? "").localeCompare(
        String(b.title ?? ""),
        "en",
        { sensitivity: "base" }
      );
      if (titleCmp !== 0) {
        return titleCmp;
      }
      return String(a.id).localeCompare(String(b.id));
    });

  return { likeAnchor, films: [...orderedFilms, ...remainder] };
}

function readSeedLikeAnchorOrder(
  anchorFilmId: string,
  catalogFingerprint: string
): { orderedIds: string[]; fingerprintMatched: boolean } | null {
  const seed =
    likeAnchorSeedOrders?.anchors?.[
      anchorFilmId as keyof typeof likeAnchorSeedOrders.anchors
    ];
  if (!seed?.orderedFilmIds?.length) {
    return null;
  }
  return {
    orderedIds: seed.orderedFilmIds.map(String),
    fingerprintMatched: seed.catalogFingerprint === catalogFingerprint,
  };
}

function markDurableLikeOrdersUnavailable(error: unknown) {
  const message =
    error && typeof error === "object" && "message" in error
      ? String((error as { message?: unknown }).message ?? "")
      : String(error ?? "");
  if (/film_catalog_like_orders|schema cache|does not exist/i.test(message)) {
    durableLikeOrdersUnavailable = true;
  }
}

async function readDurableLikeAnchorOrder(
  anchorFilmId: string,
  catalogFingerprint: string
): Promise<(CachedLikeAnchorOrder & { fingerprintMatched: boolean }) | null> {
  if (durableLikeOrdersUnavailable) {
    return null;
  }
  try {
    const { data, error } = await getAdminSupabase()
      .from("film_catalog_like_orders")
      .select("ordered_film_ids, catalog_fingerprint, updated_at")
      .eq("anchor_film_id", anchorFilmId)
      .maybeSingle();
    if (error) {
      markDurableLikeOrdersUnavailable(error);
      return null;
    }
    if (!data?.ordered_film_ids?.length) {
      return null;
    }
    return {
      likeAnchor: { id: anchorFilmId, title: "" },
      orderedIds: data.ordered_film_ids.map(String),
      fingerprintMatched:
        String(data.catalog_fingerprint ?? "") === catalogFingerprint,
    };
  } catch (error) {
    markDurableLikeOrdersUnavailable(error);
    return null;
  }
}

async function writeDurableLikeAnchorOrder(
  anchorFilmId: string,
  catalogFingerprint: string,
  orderedIds: string[]
) {
  if (durableLikeOrdersUnavailable) {
    return;
  }
  try {
    const { error } = await getAdminSupabase()
      .from("film_catalog_like_orders")
      .upsert(
        {
          anchor_film_id: anchorFilmId,
          catalog_fingerprint: catalogFingerprint,
          ordered_film_ids: orderedIds,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "anchor_film_id" }
      );
    if (error) {
      markDurableLikeOrdersUnavailable(error);
      if (!durableLikeOrdersUnavailable) {
        console.warn(
          "[catalog] like-anchor order cache write skipped",
          error
        );
      }
    }
  } catch (error) {
    markDurableLikeOrdersUnavailable(error);
    if (!durableLikeOrdersUnavailable) {
      console.warn("[catalog] like-anchor order cache write skipped", error);
    }
  }
}

async function loadCachedLikeAnchorOrder(films: Film[], likeRaw: string) {
  const likeAnchor = resolveLikeAnchorFilm(films, likeRaw);
  if (!likeAnchor) {
    return null;
  }

  const filmIds = films.map((film) => film.id);
  const catalogKey = hashFilmIdsForCache([...filmIds].sort());
  const orderKey = `v4:${likeAnchor.id}:${catalogKey}`;
  const now = Date.now();

  const memoryHit = processOrderCache.get(orderKey);
  if (memoryHit && memoryHit.expiresAt > now) {
    const hydrated = hydrateLikeAnchorOrder(
      films,
      memoryHit.likeAnchor,
      memoryHit.orderedIds
    );
    if (hydrated) {
      return hydrated;
    }
  }

  const refreshLikeOrderInBackground = () => {
    void (async () => {
      try {
        const ranked = await buildAnimationLikeAnchorRanking({
          supabase: getAdminSupabase(),
          films: films.map((film) => ({ id: film.id, title: film.title })),
          like: likeRaw,
          loadEmbeddings: loadCachedAnimationAxisEmbeddings,
        });
        if (!ranked) {
          return;
        }
        const orderedIds = ranked.films.map((film) => film.id);
        processOrderCache.set(orderKey, {
          key: orderKey,
          expiresAt: Date.now() + PROCESS_ORDER_TTL_MS,
          likeAnchor: ranked.likeAnchor,
          orderedIds,
        });
        await writeDurableLikeAnchorOrder(
          likeAnchor.id,
          catalogKey,
          orderedIds
        );
      } catch (error) {
        console.warn("[catalog] like-anchor background refresh skipped", error);
      }
    })();
  };

  // Precomputed durable orders are the normal path for every film.
  const durableHit = await readDurableLikeAnchorOrder(
    likeAnchor.id,
    catalogKey
  );
  if (durableHit?.orderedIds?.length) {
    const hydrated = hydrateLikeAnchorOrder(
      films,
      { id: likeAnchor.id, title: likeAnchor.title },
      durableHit.orderedIds,
      { allowPartial: true }
    );
    if (hydrated) {
      processOrderCache.set(orderKey, {
        key: orderKey,
        expiresAt: now + PROCESS_ORDER_TTL_MS,
        likeAnchor: hydrated.likeAnchor,
        orderedIds: hydrated.films.map((film) => film.id),
      });
      if (!durableHit.fingerprintMatched) {
        refreshLikeOrderInBackground();
      }
      return hydrated;
    }
  }

  // Baked seed (Flow CTA) when the durable table is empty/unavailable.
  const seedHit = readSeedLikeAnchorOrder(likeAnchor.id, catalogKey);
  if (seedHit?.orderedIds?.length) {
    const hydrated = hydrateLikeAnchorOrder(
      films,
      { id: likeAnchor.id, title: likeAnchor.title },
      seedHit.orderedIds,
      { allowPartial: true }
    );
    if (hydrated) {
      processOrderCache.set(orderKey, {
        key: orderKey,
        expiresAt: now + PROCESS_ORDER_TTL_MS,
        likeAnchor: hydrated.likeAnchor,
        orderedIds: hydrated.films.map((film) => film.id),
      });
      refreshLikeOrderInBackground();
      return hydrated;
    }
  }

  // Rare fallback before the rebuild job has filled the table.
  const load = unstable_cache(
    async (): Promise<CachedLikeAnchorOrder | null> => {
      const ranked = await buildAnimationLikeAnchorRanking({
        supabase: getAdminSupabase(),
        films: films.map((film) => ({ id: film.id, title: film.title })),
        like: likeRaw,
        loadEmbeddings: loadCachedAnimationAxisEmbeddings,
      });
      if (!ranked) {
        return null;
      }
      return {
        likeAnchor: ranked.likeAnchor,
        orderedIds: ranked.films.map((film) => film.id),
      };
    },
    ["animation-like-anchor-order-v4", likeAnchor.id, catalogKey],
    publicContentCacheOptions()
  );

  const cached = await load();
  if (!cached?.orderedIds?.length) {
    return null;
  }

  processOrderCache.set(orderKey, {
    key: orderKey,
    expiresAt: now + PROCESS_ORDER_TTL_MS,
    likeAnchor: cached.likeAnchor,
    orderedIds: cached.orderedIds,
  });
  void writeDurableLikeAnchorOrder(
    likeAnchor.id,
    catalogKey,
    cached.orderedIds
  );

  return hydrateLikeAnchorOrder(films, cached.likeAnchor, cached.orderedIds, {
    allowPartial: true,
  });
}

async function loadPublicCatalogBase(
  mediaType: string
): Promise<PublicCatalogBase> {
  try {
    return await getCachedPublicCatalogBaseLoader(mediaType)();
  } catch (error) {
    if (isPublicCatalogBaseLoadError(error)) {
      return error.publicCatalogBase as PublicCatalogBase;
    }
    return loadPublicCatalogBaseUncached(mediaType);
  }
}

function ratingsRecordFromRows(
  ratings: ProfileRatingRow[]
): Record<string, number> {
  const record: Record<string, number> = {};
  for (const row of ratings) {
    if (row.film_id && typeof row.rating === "number") {
      record[row.film_id] = row.rating;
    }
  }
  return record;
}

function ratingUpdatedAtMsFromRows(
  ratings: ProfileRatingRow[]
): Record<string, number> {
  const record: Record<string, number> = {};
  for (const row of ratings) {
    if (!row.film_id || typeof row.rating !== "number") continue;
    const ms = epochMsFromIso(row.updated_at);
    if (ms != null) {
      record[row.film_id] = ms;
    }
  }
  return record;
}

export function resolveCatalogRankingForViewer(
  rawParams: { media?: string | null; sort?: string | null } | undefined,
  email: string | null | undefined
): CatalogRankingParams & { showLiveActionTab: boolean } {
  const parsed = parseCatalogRankingParams(rawParams ?? {});
  const showLiveActionTab = canAccessLiveActionCatalog(email);

  if (!showLiveActionTab) {
    return {
      mediaType: MEDIA_TYPE.animation,
      scoreMode: SCORE_MODE.native3Axis,
      sourceMedia: MEDIA_TYPE.animation,
      sortParam: "native",
      showLiveActionTab: false,
    };
  }

  // Live-action stays stored. Animation always ranks by mood + material + storytelling.
  return {
    mediaType: parsed.mediaType,
    scoreMode:
      parsed.mediaType === MEDIA_TYPE.animation
        ? SCORE_MODE.native3Axis
        : SCORE_MODE.native,
    sourceMedia: parsed.mediaType,
    sortParam: "native",
    showLiveActionTab: true,
  };
}

export async function loadPublicFilmCatalog(options?: {
  media?: string | null;
  sort?: string | null;
  /** Animation-only: reorder catalog by proximity to this film id or exact title. */
  like?: string | null;
  /**
   * When the property is present (including `null`), skip session lookup and
   * reuse this auth — e.g. homepage already resolved auth for the shell.
   */
  reuseAuth?: AuthUserSummary | null;
}) {
  const timer = createCatalogPageLoadTimer();

  const authTimed =
    options && Object.prototype.hasOwnProperty.call(options, "reuseAuth")
      ? { value: options.reuseAuth ?? null, ms: 0 }
      : await timeAsyncStage(() => getAuthUserSummary());
  const auth = authTimed.value;
  const profileId = auth?.profile?.id ?? null;

  const ranking = resolveCatalogRankingForViewer(
    { media: options?.media, sort: options?.sort },
    auth?.email
  );

  const publicBasePromise = timeAsyncStage(() =>
    loadPublicCatalogBase(ranking.mediaType)
  );

  const personalizedPromise = profileId
    ? loadPersonalizedCatalogRankingData(profileId, ranking)
    : Promise.resolve(emptyPersonalized());

  const catalogUpdatedLabelPromise = loadCatalogUpdatedLabel();
  const catalogUpdatedShortLabelPromise = loadCatalogUpdatedShortLabel();
  const freshTastePicksEnabled = canAccessFreshTastePicks({
    email: auth?.email,
    registeredAt: auth?.profile?.createdAt,
  });

  const likeRaw =
    typeof options?.like === "string" ? options.like.trim() : "";
  const canLikeAnchor =
    ranking.mediaType === MEDIA_TYPE.animation && likeRaw.length > 0;

  let likeAnchor: CatalogLikeAnchor | null = null;
  let likeAnchorEmbeddingsMs: number | null = null;

  if (canLikeAnchor) {
    // Start proximity sort as soon as the public base is ready — overlap with
    // personalized ratings/labels instead of waiting on the serial critical path.
    const publicBaseTimed = await publicBasePromise;
    const publicBase = publicBaseTimed.value;
    const likeTimed = await timeAsyncStage(async () => {
      const [cachedOrder, personalized, catalogUpdatedLabel, catalogUpdatedShortLabel] =
        await Promise.all([
          loadCachedLikeAnchorOrder(publicBase.films, likeRaw),
          personalizedPromise,
          catalogUpdatedLabelPromise,
          catalogUpdatedShortLabelPromise,
        ]);
      const likeResult =
        cachedOrder ??
        (await buildAnimationLikeAnchorRanking({
          supabase: getAdminSupabase(),
          films: publicBase.films,
          like: likeRaw,
          loadEmbeddings: loadCachedAnimationAxisEmbeddings,
        }));
      return {
        likeResult,
        personalized,
        catalogUpdatedLabel,
        catalogUpdatedShortLabel,
      };
    });
    likeAnchorEmbeddingsMs = likeTimed.ms;
    const {
      likeResult,
      personalized,
      catalogUpdatedLabel,
      catalogUpdatedShortLabel,
    } = likeTimed.value;

    if (likeResult) {
      likeAnchor = likeResult.likeAnchor;
      const likeOrderedFilms = likeResult.films as Film[];
      timer.log({
        viewer: profileId ? "authenticated" : "guest",
        filmsCount: likeOrderedFilms.length,
        likedHighRatedCount: 0,
        scoresRowCount: null,
        rankingMode: "like-anchor",
        scoresFallbackCause: null,
        authMs: authTimed.ms,
        filmsMs: publicBase.filmsMs,
        awardIdsMs: publicBase.awardIdsMs,
        festivalBadgesMs: publicBase.festivalBadgesMs,
        ratingsMs: profileId ? personalized.ratingsMs : null,
        scoresMs: personalized.scoresMs,
        perLikeEmbeddingsMs: null,
        likeAnchorEmbeddingsMs,
        normalizeSortMs: 0,
      });

      const likeAnchorSimilarDirectors = await loadSimilarDirectorMatches({
        email: auth?.email,
        mediaType: ranking.mediaType,
        ratings: personalized.ratings,
      });

      const likeCatalog = catalogFilmsForViewer(likeOrderedFilms, auth);

      return {
        auth,
        films: likeCatalog.films,
        catalogTotalCount: likeCatalog.catalogTotalCount,
        guestOnboardingFilms: likeCatalog.guestOnboardingFilms,
        freshTastePicks: [],
        rankingMode: "like-anchor" as const,
        likeAnchor,
        awardWinningFilmIds: awardWinningFilmIdsForViewer(
          publicBase.awardWinningFilmIds,
          likeCatalog.visibleIds,
          auth
        ),
        loadError: publicBase.loadError,
        pageSize: PUBLIC_CATALOG_PAGE_SIZE,
        initialFilmRatings: ratingsRecordFromRows(personalized.ratings),
        initialSavedFilmIds: personalized.savedFilmIds,
        initialRatingUpdatedAtMs: ratingUpdatedAtMsFromRows(
          personalized.ratings
        ),
        initialSavedAtMs: personalized.savedAtMs,
        scoresLastComputedAt: personalized.scoresLastComputedAt,
        scoreRebuildPending: personalized.scoreRebuildPending,
        singleLikeRankingReady: false,
        catalogUpdatedLabel,
        catalogUpdatedShortLabel,
        mediaType: ranking.mediaType,
        scoreMode: normalizeScoreMode(ranking.scoreMode),
        sourceMedia: ranking.sourceMedia,
        sortParam: ranking.sortParam,
        showLiveActionTab: ranking.showLiveActionTab,
        similarDirectorFilmIds: likeAnchorSimilarDirectors.filmIds,
        similarDirectorMatchesByFilmId:
          likeAnchorSimilarDirectors.matchesByFilmId,
      };
    }
  }

  const recentCatalogFilmIdsPromise = freshTastePicksEnabled
    ? loadRecentCatalogFilmIds()
    : Promise.resolve(new Set<string>());

  const [
    publicBaseTimed,
    personalized,
    catalogUpdatedLabel,
    catalogUpdatedShortLabel,
    recentCatalogFilmIds,
  ] = await Promise.all([
    publicBasePromise,
    personalizedPromise,
    catalogUpdatedLabelPromise,
    catalogUpdatedShortLabelPromise,
    recentCatalogFilmIdsPromise,
  ]);

  const similarDirectorMatches = await loadSimilarDirectorMatches({
    email: auth?.email,
    mediaType: ranking.mediaType,
    ratings: personalized.ratings,
  });
  const similarDirectorFilmIds = similarDirectorMatches.filmIds;
  const similarDirectorMatchesByFilmId = similarDirectorMatches.matchesByFilmId;

  const publicBase = publicBaseTimed.value;

  const ratedFilmIds = new Set(
    personalized.ratings.map((row) => row.film_id).filter(Boolean)
  );
  const unratedFilms = publicBase.films.filter(
    (film) => !ratedFilmIds.has(film.id)
  );
  const ratedFilms = publicBase.films.filter((film) =>
    ratedFilmIds.has(film.id)
  );

  const singleLikeFilmId =
    profileId && ranking.mediaType === MEDIA_TYPE.animation
      ? findSingleHighLikeFilmId(personalized.ratings, {
          scoreMode: ranking.scoreMode,
          sourceMedia: ranking.sourceMedia,
          mediaType: ranking.mediaType,
        })
      : null;
  const useSingleLikeOrder = shouldUseSingleLikeCatalogOrder({
    mediaType: ranking.mediaType,
    scoreMode: ranking.scoreMode,
    singleLikeFilmId,
    scoreRows: personalized.scoreRows,
    scoresUnavailable: personalized.scoresUnavailable,
  });
  let singleLikeRankingReady = false;
  let singleLikeOrderedUnrated: Film[] | null = null;
  if (useSingleLikeOrder && singleLikeFilmId) {
    const likeTimed = await timeAsyncStage(() =>
      loadCachedLikeAnchorOrder(publicBase.films, singleLikeFilmId)
    );
    likeAnchorEmbeddingsMs = likeTimed.ms;
    const orderedFilms = likeTimed.value?.films as Film[] | undefined;
    if (orderedFilms?.length) {
      singleLikeOrderedUnrated = orderedFilms.filter(
        (film) => !ratedFilmIds.has(film.id)
      );
      singleLikeRankingReady = singleLikeOrderedUnrated.length > 0;
    }
  }

  let perLikeRerank: Awaited<
    ReturnType<typeof buildLiveActionPerLikeRerank>
  > = null;
  let perLikeEmbeddingsMs: number | null = null;

  const canPerLikeRerank =
    Boolean(profileId) &&
    ranking.mediaType === MEDIA_TYPE.liveAction &&
    ranking.scoreMode === SCORE_MODE.native &&
    !personalized.scoresUnavailable &&
    Array.isArray(personalized.scoreRows) &&
    personalized.scoreRows.length > 0;

  if (canPerLikeRerank) {
    const titleById = new Map(
      publicBase.films.map((film) => [film.id, film.title ?? ""])
    );
    const likes = personalized.ratings
      .filter(
        (row) =>
          row.media_type === MEDIA_TYPE.liveAction &&
          Number(row.rating) >= LIKED_HIGH_RATING_THRESHOLD
      )
      .map((row) => ({
        id: row.film_id,
        rating: row.rating,
        title: titleById.get(row.film_id) ?? "",
      }));

    const perLikeTimed = await timeAsyncStage(() =>
      buildLiveActionPerLikeRerank({
        supabase: getAdminSupabase(),
        candidateFilms: unratedFilms,
        likes,
      })
    );
    perLikeRerank = perLikeTimed.value;
    perLikeEmbeddingsMs = perLikeTimed.ms;
  }

  const {
    value: { films, freshTastePicks, rankingMode, scoresFallbackCause },
    ms: normalizeSortMs,
  } = timeSyncStage(() => {
    const sorted = singleLikeOrderedUnrated
      ? {
          films: singleLikeOrderedUnrated,
          mode: "smart" as const,
          reason: "single-like-order" as const,
          scoresFallbackCause: null,
        }
      : sortFilmsForDualModeCatalog({
          films: unratedFilms,
          viewer: profileId ? "authenticated" : "guest",
          ratings: personalized.ratings,
          scoreRows: personalized.scoreRows,
          scoresUnavailable: personalized.scoresUnavailable,
          scoreMode: ranking.scoreMode,
          sourceMedia: ranking.sourceMedia,
          mediaType: ranking.mediaType,
          perLikeRerank,
        });

    if (sorted.reason === "smart-scores-unavailable") {
      console.warn("[catalog] smart ranking unavailable; using cold-start", {
        scoresFallbackCause: sorted.scoresFallbackCause,
        scoreMode: ranking.scoreMode,
        sourceMedia: ranking.sourceMedia,
        mediaType: ranking.mediaType,
        profileId,
      });
    }

    const picks = freshTastePicksEnabled
      ? (selectFreshTastePicks({
          films: unratedFilms,
          recentFilmIds: recentCatalogFilmIds,
          ratings: personalized.ratings,
          scoreRows: personalized.scoreRows,
          scoresUnavailable: personalized.scoresUnavailable,
          scoreMode: ranking.scoreMode,
          sourceMedia: ranking.sourceMedia,
          mediaType: ranking.mediaType,
        }) as Film[])
      : [];
    const pickIds = new Set(picks.map((film) => film.id));
    const sortedWithoutPicks = sorted.films.filter(
      (film) => !pickIds.has(film.id)
    );

    return {
      films: [...sortedWithoutPicks, ...sortFilmsByColdStart(ratedFilms)],
      freshTastePicks: picks,
      rankingMode: normalizeCatalogRankingMode(sorted.mode),
      scoresFallbackCause: sorted.scoresFallbackCause,
    };
  });

  timer.log({
    viewer: profileId ? "authenticated" : "guest",
    filmsCount: films.length,
    likedHighRatedCount: countLikedHighRatingsForRanking(personalized.ratings, {
      scoreMode: ranking.scoreMode,
      sourceMedia: ranking.sourceMedia,
      mediaType: ranking.mediaType,
    }),
    scoresRowCount: personalized.scoreRows?.length ?? null,
    rankingMode,
    scoresFallbackCause,
    authMs: authTimed.ms,
    filmsMs: publicBase.filmsMs,
    awardIdsMs: publicBase.awardIdsMs,
    festivalBadgesMs: publicBase.festivalBadgesMs,
    ratingsMs: profileId ? personalized.ratingsMs : null,
    scoresMs: personalized.scoresMs,
    perLikeEmbeddingsMs,
    likeAnchorEmbeddingsMs,
    normalizeSortMs,
  });

  const catalog = catalogFilmsForViewer(films, auth);

  return {
    auth,
    films: catalog.films,
    catalogTotalCount: catalog.catalogTotalCount,
    guestOnboardingFilms: catalog.guestOnboardingFilms,
    freshTastePicks: freshTastePicks.map(compactFilmForPublicCatalogClient),
    rankingMode,
    likeAnchor: null,
    awardWinningFilmIds: awardWinningFilmIdsForViewer(
      publicBase.awardWinningFilmIds,
      catalog.visibleIds,
      auth
    ),
    loadError: publicBase.loadError,
    pageSize: PUBLIC_CATALOG_PAGE_SIZE,
    initialFilmRatings: ratingsRecordFromRows(personalized.ratings),
    initialSavedFilmIds: personalized.savedFilmIds,
    initialRatingUpdatedAtMs: ratingUpdatedAtMsFromRows(personalized.ratings),
    initialSavedAtMs: personalized.savedAtMs,
    scoresLastComputedAt: personalized.scoresLastComputedAt,
    scoreRebuildPending: personalized.scoreRebuildPending,
    singleLikeRankingReady,
    catalogUpdatedLabel,
    catalogUpdatedShortLabel,
    mediaType: ranking.mediaType,
    scoreMode: normalizeScoreMode(ranking.scoreMode),
    sourceMedia: ranking.sourceMedia,
    sortParam: ranking.sortParam,
    showLiveActionTab: ranking.showLiveActionTab,
    similarDirectorFilmIds,
    similarDirectorMatchesByFilmId,
  };
}
