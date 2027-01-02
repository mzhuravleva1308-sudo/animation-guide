"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Bookmark,
  CircleCheck,
  Clapperboard,
  Film as FilmIcon,
} from "lucide-react";
import AccountMenu from "@/components/AccountMenu";
import EmailAuthModal from "@/components/EmailAuthModal";
import FilmCard from "@/components/FilmCard";
import FilmCatalog from "@/components/FilmCatalog";
import GuestOnboardingBanner from "@/components/GuestOnboardingBanner";
import GuestOnboardingPicker from "@/components/GuestOnboardingPicker";
import FilmEngageTracker from "@/components/FilmEngageTracker";
import { usePathname } from "next/navigation";
import { canAccessVibeSearch } from "@/lib/vibe-search-access.mjs";
import {
  GUEST_ONBOARDING_MORE_LIKE_COUNT,
  pickGuestOnboardingFilms,
  pickGuestOnboardingMoreLikeAnchorId,
  pickGuestOnboardingMoreLikeFilms,
} from "@/lib/guest-onboarding";
import { fetchGuestOnboardingMoreLikeFilms } from "@/lib/fetch-guest-onboarding-more-like";
import {
  readGuestOnboardingScoreJobIdFromSession,
  storePendingOnboardingRatingsForSession,
} from "@/lib/pending-onboarding-ratings";
import {
  attachGuestOnboardingScoresForSession,
  startGuestOnboardingScorePrecompute,
} from "@/lib/start-guest-onboarding-score-precompute";
import { captureAnalyticsEvent } from "@/lib/analytics";
import { canAccessRatingDetail } from "@/lib/rating-detail-access.mjs";
import { canAccessSimilarDirectors } from "@/lib/similar-directors-access.mjs";
import { canAccessLiveActionCatalog } from "@/lib/live-action-catalog-access.mjs";
import { hasLikedHighFilmRating } from "@/lib/rating-onboarding";
import {
  buildPersonalRankingGeneration,
  resolvePersonalRankingStatus,
  scoresCoverCurrentRatings,
} from "@/lib/personal-ranking-status.mjs";
import { loadFilmRatingDetails } from "@/lib/film-profile-mutations";
import type { FilmRatingDetail } from "@/lib/rating-detail";
import type { QuickFilter } from "@/components/QuickFilters";
import {
  HeaderIconButton,
  HEADER_NAV_ICON,
  headerNavLabelCollapse,
} from "@/components/HeaderIconControl";
import ResonaleBrand, {
  RESONALE_BRAND_TAGLINE,
} from "@/components/ResonaleBrand";
import SiteFooter from "@/components/SiteFooter";
import UpdateTasteProfileButton from "@/components/UpdateTasteProfileButton";
import type { AuthUserSummary } from "@/lib/auth/session";
import {
  buildCatalogPath,
  parseCatalogLikeParam,
  parseCatalogQuickFilter,
  syncCatalogUrl,
} from "@/lib/catalog-url";
import {
  MEDIA_TYPE,
  normalizeMediaType,
  type MediaType,
} from "@/lib/media-type";
import { resolveProfileListTabView } from "@/lib/profile-list-tab-view.mjs";
import {
  consumeScrollHomeToTop,
  markScrollHomeToTop,
} from "@/lib/scroll-home-to-top";
import { useCatalogFilmInteraction } from "@/lib/use-catalog-film-interaction";
import { Film } from "@/types/film";

type CatalogRankingMode =
  | "smart"
  | "smart-cross"
  | "cold-start"
  | "like-anchor";

type CatalogLikeAnchor = {
  id: string;
  title: string;
};

type SimilarDirectorMatch = {
  filmId: string;
  similarDirectorName: string;
  likedDirectorName: string;
  likedFilmId: string;
  likedFilmTitle: string;
};

type CatalogSlice = {
  films: Film[];
  catalogTotalCount: number;
  freshTastePicks: Film[];
  rankingMode: CatalogRankingMode;
  likeAnchor: CatalogLikeAnchor | null;
  awardWinningFilmIds: string[];
  loadError: string | null;
  similarDirectorFilmIds: string[];
  similarDirectorMatchesByFilmId: Record<string, SimilarDirectorMatch>;
};

type CatalogApiPayload = {
  films?: Film[];
  catalogTotalCount?: number;
  guestOnboardingFilms?: Film[];
  freshTastePicks?: Film[];
  rankingMode?: CatalogRankingMode;
  likeAnchor?: CatalogLikeAnchor | null;
  awardWinningFilmIds?: string[];
  loadError?: string | null;
  scoresLastComputedAt?: string | null;
  scoreRebuildPending?: boolean;
  singleLikeRankingReady?: boolean;
  similarDirectorFilmIds?: string[];
  similarDirectorMatchesByFilmId?: Record<string, SimilarDirectorMatch>;
};

type ListMediaFilter = "all" | MediaType;

/** Keep polling while scores or the rebuild job are still catching up. */
const SCORE_CATALOG_REFRESH_POLL_MS = 3_000;
const SCORE_CATALOG_REFRESH_DEADLINE_MS = 4 * 60_000;

function catalogSliceKey(media: MediaType): string {
  return `${media}|native`;
}

function filmMediaType(film: Film): MediaType {
  return normalizeMediaType(film.media_type, MEDIA_TYPE.animation);
}

function formatScoresLastComputedAt(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function catalogQuery(
  media: MediaType,
  like?: string | null
): string {
  const params = new URLSearchParams();
  if (media !== MEDIA_TYPE.animation) {
    params.set("media", media);
  } else if (typeof like === "string" && like.trim()) {
    params.set("like", like.trim());
  }
  return params.toString();
}

async function fetchCatalogPayload(
  media: MediaType,
  like?: string | null
): Promise<CatalogApiPayload | null> {
  try {
    const query = catalogQuery(media, like);
    const response = await fetch(
      query ? `/api/catalog?${query}` : "/api/catalog"
    );
    if (!response.ok) {
      console.error("[catalog] client fetch failed", response.status);
      return null;
    }
    return (await response.json()) as CatalogApiPayload;
  } catch (error) {
    console.error("[catalog] client fetch error", error);
    return null;
  }
}

function catalogSliceFromPayload(payload: CatalogApiPayload): CatalogSlice {
  return {
    films: payload.films ?? [],
    catalogTotalCount:
      typeof payload.catalogTotalCount === "number"
        ? payload.catalogTotalCount
        : (payload.films ?? []).length,
    freshTastePicks: payload.freshTastePicks ?? [],
    rankingMode: payload.rankingMode ?? "cold-start",
    likeAnchor: payload.likeAnchor ?? null,
    awardWinningFilmIds: payload.awardWinningFilmIds ?? [],
    loadError: payload.loadError ?? null,
    similarDirectorFilmIds: payload.similarDirectorFilmIds ?? [],
    similarDirectorMatchesByFilmId: payload.similarDirectorMatchesByFilmId ?? {},
  };
}

function likeParamForUrl(anchor: CatalogLikeAnchor | null): string | null {
  if (!anchor) {
    return null;
  }
  const title = anchor.title?.trim();
  return title || anchor.id;
}

function newerTimestamp(
  current: string | null,
  incoming: string | null | undefined
): string | null {
  if (typeof incoming !== "string" || incoming.length === 0) {
    return current;
  }
  if (!current) {
    return incoming;
  }
  const currentMs = Date.parse(current);
  const incomingMs = Date.parse(incoming);
  if (!Number.isFinite(incomingMs)) {
    return current;
  }
  if (!Number.isFinite(currentMs) || incomingMs >= currentMs) {
    return incoming;
  }
  return current;
}

function ListTabSkeleton() {
  return (
    <div
      data-testid="profile-tab-loading"
      className="mt-4 grid gap-4"
      aria-busy="true"
      aria-label="Loading list"
    >
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-3 rounded-2xl border border-gray-100 p-3 min-[900px]:grid-cols-[140px_minmax(0,1fr)] min-[900px]:gap-x-0 min-[900px]:p-0 min-[1100px]:grid-cols-[190px_minmax(0,1fr)]"
        >
          <div className="aspect-[2/3] w-full animate-pulse rounded-xl bg-gray-200 min-[900px]:row-span-2 min-[900px]:aspect-auto min-[900px]:min-h-[12rem] min-[900px]:rounded-none" />
          <div className="space-y-3 min-[900px]:p-5">
            <div className="h-5 w-2/3 animate-pulse rounded-xl bg-gray-200" />
            <div className="h-4 w-1/2 animate-pulse rounded-xl bg-gray-200" />
          </div>
          <div className="col-span-2 space-y-3 pt-3 min-[900px]:col-span-1 min-[900px]:col-start-2 min-[900px]:px-5 min-[900px]:pb-5 min-[900px]:pt-0">
            <div className="h-16 w-full animate-pulse rounded-xl bg-gray-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

type CatalogTab = "all" | "films" | "saved" | "watched";

type FilmsPageClientProps = {
  auth: AuthUserSummary | null;
  films: Film[];
  /** Ranked catalog size before the guest first-page window. */
  catalogTotalCount?: number;
  /** Popular posters for guest onboarding; independent of the first catalog page. */
  guestOnboardingFilms?: Film[];
  /** Recent catalog arrivals ranked to the viewer's taste (signed-in smart mode). */
  freshTastePicks?: Film[];
  /** How the main catalog queue was ranked for this viewer. */
  rankingMode?: CatalogRankingMode;
  /** Active Movies-like anchor when rankingMode is like-anchor. */
  likeAnchor?: CatalogLikeAnchor | null;
  awardWinningFilmIds: string[];
  pageSize: number;
  loadError: string | null;
  showSubtitle?: boolean;
  /** SSR-hydrated quick filter from `?filter=`. */
  initialQuickFilter?: QuickFilter;
  /** SSR-hydrated ratings so Watched is ready on first paint. */
  initialFilmRatings?: Record<string, number>;
  /** SSR-hydrated saved ids so Saved is ready on first paint. */
  initialSavedFilmIds?: string[];
  /** SSR film_ratings.updated_at epoch ms — newest Watched first. */
  initialRatingUpdatedAtMs?: Record<string, number>;
  /** SSR profile_film_lists.created_at epoch ms — newest Saved first. */
  initialSavedAtMs?: Record<string, number>;
  /** Newest successful profile↔film score write time (ISO). */
  scoresLastComputedAt?: string | null;
  /** True while a rating-triggered score rebuild is queued or running. */
  scoreRebuildPending?: boolean;
  /** True when one liked film is already ranked from Movies like orders. */
  singleLikeRankingReady?: boolean;
  /** Public catalog freshness label, e.g. "Catalog updated March 2026". */
  catalogUpdatedLabel?: string | null;
  /** Short freshness next to film count, e.g. "Updated Mar 2026". */
  catalogUpdatedShortLabel?: string | null;
  /** Active catalog media (animation default). */
  mediaType?: "animation" | "live_action";
  /** Legacy query value; catalog always ranks native for the active media. */
  sortParam?:
    | "native"
    | "cross_from_animation"
    | "cross_from_live_action";
  /** Films catalog tab (live-action); gated, currently off for everyone. */
  showLiveActionTab?: boolean;
  /** Film ids for the Similar directors catalog filter. */
  similarDirectorFilmIds?: string[];
  /** Liked director/film behind each Similar directors match. */
  similarDirectorMatchesByFilmId?: Record<string, SimilarDirectorMatch>;
  /**
   * Suspense/route fallback: keep header + search/filters, skeleton cards only.
   */
  catalogPending?: boolean;
};

function sortFilmsByRecency(
  films: Film[],
  atMsByFilmId: Record<string, number>
): Film[] {
  return [...films].sort(
    (a, b) => (atMsByFilmId[b.id] ?? 0) - (atMsByFilmId[a.id] ?? 0)
  );
}

export default function FilmsPageClient({
  auth: initialAuth,
  films,
  catalogTotalCount: initialCatalogTotalCount,
  guestOnboardingFilms: initialGuestOnboardingFilms = [],
  freshTastePicks: initialFreshTastePicks = [],
  rankingMode: initialRankingMode = "cold-start",
  likeAnchor: initialLikeAnchor = null,
  awardWinningFilmIds,
  pageSize,
  loadError,
  showSubtitle = false,
  initialQuickFilter = null,
  initialFilmRatings,
  initialSavedFilmIds,
  initialRatingUpdatedAtMs,
  initialSavedAtMs,
  scoresLastComputedAt = null,
  scoreRebuildPending = false,
  singleLikeRankingReady = false,
  catalogUpdatedLabel = null,
  catalogUpdatedShortLabel = null,
  mediaType: initialMediaType = MEDIA_TYPE.animation,
  sortParam: _unusedSortParam = "native",
  showLiveActionTab: initialShowLiveActionTab = false,
  similarDirectorFilmIds: initialSimilarDirectorFilmIds = [],
  similarDirectorMatchesByFilmId: initialSimilarDirectorMatchesByFilmId = {},
  catalogPending = false,
}: FilmsPageClientProps) {
  const pathname = usePathname() || "/";

  useLayoutEffect(() => {
    if (!showSubtitle) return;
    if (consumeScrollHomeToTop()) {
      window.scrollTo(0, 0);
    }
  }, [showSubtitle]);

  const [activeTab, setActiveTab] = useState<CatalogTab>(() =>
    initialMediaType === MEDIA_TYPE.liveAction ? "films" : "all"
  );
  const [activeMedia, setActiveMedia] = useState<MediaType>(initialMediaType);
  const [activeQuickFilter, setActiveQuickFilter] = useState<QuickFilter>(
    initialAuth ? initialQuickFilter : null
  );
  const [likeAnchor, setLikeAnchor] = useState<CatalogLikeAnchor | null>(
    initialLikeAnchor
  );
  const catalogLikeParam = likeParamForUrl(likeAnchor);
  const catalogPostAuthPath = buildCatalogPath({
    media: activeMedia,
    filter: activeQuickFilter,
    like: catalogLikeParam,
  });
  const {
    auth,
    profileId,
    profileSlug,
    tasteProfile,
    tasteProfileUpdatedAt,
    setTasteProfile,
    setTasteProfileUpdatedAt,
    savedFilmIds,
    filmRatings,
    ratingUpdatedAtMs,
    savedAtMs,
    ratingsReady,
    handleSavedChange,
    handleRatingChange,
    handleAuthRequired,
    openAuthModal,
    handleModalClose,
    modalOpen,
    authModalReason,
    authModalFilmTitle,
    authModalRating,
    authPendingFilmId,
    modalLockScrollY,
    modalRestoreFocusElement,
    authTriggerRef,
  } = useCatalogFilmInteraction({
    initialAuth,
    initialFilmRatings,
    initialSavedFilmIds,
    initialRatingUpdatedAtMs,
    initialSavedAtMs,
    postAuthPath: catalogPostAuthPath,
  });
  const [scoresLastComputedAtState, setScoresLastComputedAtState] = useState<
    string | null
  >(scoresLastComputedAt);
  const [scoreRefreshRequestedAtMs, setScoreRefreshRequestedAtMs] = useState<
    number | null
  >(null);
  const [scoreRebuildPendingState, setScoreRebuildPendingState] =
    useState(scoreRebuildPending);
  const [singleLikeRankingReadyState, setSingleLikeRankingReadyState] =
    useState(singleLikeRankingReady);
  const [ratingDetails, setRatingDetails] = useState<
    Record<string, FilmRatingDetail>
  >({});
  const showRatingDetail = canAccessRatingDetail(auth?.email);
  // Allowlisted live-action early access only: Saved/Watched open on Animation.
  const [showLiveActionTab, setShowLiveActionTab] = useState(
    initialShowLiveActionTab
  );
  const [listMediaFilter, setListMediaFilter] = useState<ListMediaFilter>(() =>
    initialShowLiveActionTab ? MEDIA_TYPE.animation : "all"
  );
  const [catalogSlices, setCatalogSlices] = useState<
    Record<string, CatalogSlice>
  >(() => ({
    [catalogSliceKey(initialMediaType)]: {
      films,
      catalogTotalCount: initialCatalogTotalCount ?? films.length,
      freshTastePicks: initialFreshTastePicks,
      rankingMode: initialRankingMode,
      likeAnchor: initialLikeAnchor,
      awardWinningFilmIds,
      loadError,
      similarDirectorFilmIds: initialSimilarDirectorFilmIds,
      similarDirectorMatchesByFilmId: initialSimilarDirectorMatchesByFilmId,
    },
  }));
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [guestOnboardingOpen, setGuestOnboardingOpen] = useState(false);
  const [guestOnboardingLikedIds, setGuestOnboardingLikedIds] = useState<
    Set<string>
  >(() => new Set());
  const [guestOnboardingStep, setGuestOnboardingStep] = useState<
    "pick" | "recommendations"
  >("pick");
  const [guestOnboardingMoreLikeFilms, setGuestOnboardingMoreLikeFilms] =
    useState<Film[]>([]);
  const [guestOnboardingMoreLikeTitle, setGuestOnboardingMoreLikeTitle] =
    useState<string | null>(null);
  const [guestOnboardingMoreLikeLoading, setGuestOnboardingMoreLikeLoading] =
    useState(false);
  const [guestOnboardingCatalogFilms, setGuestOnboardingCatalogFilms] =
    useState<Film[]>(() =>
      initialGuestOnboardingFilms.length > 0
        ? initialGuestOnboardingFilms
        : pickGuestOnboardingFilms(films)
    );
  const catalogInflightRef = useRef(
    new Map<string, Promise<CatalogSlice | null>>()
  );
  const catalogSlicesRef = useRef(catalogSlices);
  catalogSlicesRef.current = catalogSlices;
  const scoresLastComputedAtRef = useRef(scoresLastComputedAtState);
  const scoreRebuildPendingRef = useRef(scoreRebuildPendingState);
  const singleLikeRankingReadyRef = useRef(singleLikeRankingReadyState);
  const filmRatingsRef = useRef(filmRatings);
  const ratingUpdatedAtMsRef = useRef(ratingUpdatedAtMs);
  const scoresPollTimeoutsRef = useRef<number[]>([]);
  filmRatingsRef.current = filmRatings;
  ratingUpdatedAtMsRef.current = ratingUpdatedAtMs;

  const applyCatalogPayload = useCallback(
    (
      media: MediaType,
      payload: CatalogApiPayload,
      { overwrite }: { overwrite: boolean }
    ) => {
      const key = catalogSliceKey(media);
      const slice = catalogSliceFromPayload(payload);
      setCatalogSlices((current) => {
        if (!overwrite && current[key]) {
          return current;
        }
        return { ...current, [key]: slice };
      });
      if (
        media === MEDIA_TYPE.animation &&
        Array.isArray(payload.guestOnboardingFilms) &&
        payload.guestOnboardingFilms.length > 0
      ) {
        setGuestOnboardingCatalogFilms(payload.guestOnboardingFilms);
      }
      if (media === MEDIA_TYPE.animation && overwrite) {
        setLikeAnchor(slice.likeAnchor);
      }
      const nextComputedAt = newerTimestamp(
        scoresLastComputedAtRef.current,
        payload.scoresLastComputedAt
      );
      scoresLastComputedAtRef.current = nextComputedAt;
      setScoresLastComputedAtState(nextComputedAt);
      if (typeof payload.scoreRebuildPending === "boolean") {
        scoreRebuildPendingRef.current = payload.scoreRebuildPending;
        setScoreRebuildPendingState(payload.scoreRebuildPending);
      }
      if (typeof payload.singleLikeRankingReady === "boolean") {
        singleLikeRankingReadyRef.current = payload.singleLikeRankingReady;
        setSingleLikeRankingReadyState(payload.singleLikeRankingReady);
      }
      return slice;
    },
    []
  );

  const ensureCatalog = useCallback(
    async (media: MediaType) => {
      const key = catalogSliceKey(media);
      const cached = catalogSlicesRef.current[key];
      if (cached) {
        return cached;
      }

      const inflight = catalogInflightRef.current.get(key);
      if (inflight) {
        return inflight;
      }

      const request = (async (): Promise<CatalogSlice | null> => {
        // Prefetch never carries like — only SSR / explicit clear/refetch does.
        const payload = await fetchCatalogPayload(media, null);
        if (!payload) {
          return null;
        }
        return applyCatalogPayload(media, payload, { overwrite: false });
      })().finally(() => {
        catalogInflightRef.current.delete(key);
      });

      catalogInflightRef.current.set(key, request);
      return request;
    },
    [applyCatalogPayload]
  );

  const selectCatalog = useCallback(
    async (media: MediaType) => {
      const key = catalogSliceKey(media);
      if (!catalogSlicesRef.current[key]) {
        setCatalogLoading(true);
        await ensureCatalog(media);
        setCatalogLoading(false);
      }
      const nextFilter = parseCatalogQuickFilter(activeQuickFilter, media);
      const nextLike =
        media === MEDIA_TYPE.animation ? likeParamForUrl(likeAnchor) : null;
      if (media !== MEDIA_TYPE.animation) {
        setLikeAnchor(null);
      }
      setActiveMedia(media);
      setActiveTab(media === MEDIA_TYPE.liveAction ? "films" : "all");
      setActiveQuickFilter(nextFilter);
      syncCatalogUrl({ media, filter: nextFilter, like: nextLike });
    },
    [activeQuickFilter, ensureCatalog, likeAnchor]
  );

  const handleQuickFilterChange = useCallback(
    (filter: QuickFilter) => {
      setActiveQuickFilter(filter);
      syncCatalogUrl({
        media: activeMedia,
        filter,
        like: catalogLikeParam,
      });
    },
    [activeMedia, catalogLikeParam]
  );

  const clearLikeAnchor = useCallback(async () => {
    setLikeAnchor(null);
    syncCatalogUrl({
      media: activeMedia,
      filter: activeQuickFilter,
      like: null,
    });
    setCatalogLoading(true);
    const payload = await fetchCatalogPayload(MEDIA_TYPE.animation, null);
    if (payload) {
      applyCatalogPayload(MEDIA_TYPE.animation, payload, { overwrite: true });
    }
    setCatalogLoading(false);
  }, [activeMedia, activeQuickFilter, applyCatalogPayload]);

  const likePrefetchRef = useRef(
    new Map<string, Promise<CatalogApiPayload | null>>()
  );
  const guestOnboardingMoreLikeFilmsByAnchorRef = useRef(
    new Map<string, Film[]>()
  );
  const guestOnboardingMoreLikePromisesRef = useRef(
    new Map<string, Promise<Film[]>>()
  );

  const loadGuestOnboardingMoreLikeFilms = useCallback((filmId: string | null) => {
    const id = filmId?.trim() ?? "";
    if (!id) {
      return Promise.resolve([] as Film[]);
    }
    const cached = guestOnboardingMoreLikeFilmsByAnchorRef.current.get(id);
    if (cached) {
      return Promise.resolve(cached);
    }
    const pending = guestOnboardingMoreLikePromisesRef.current.get(id);
    if (pending) {
      return pending;
    }
    const promise = fetchGuestOnboardingMoreLikeFilms(id).then((films) => {
      guestOnboardingMoreLikeFilmsByAnchorRef.current.set(id, films);
      guestOnboardingMoreLikePromisesRef.current.delete(id);
      return films;
    });
    guestOnboardingMoreLikePromisesRef.current.set(id, promise);
    return promise;
  }, []);

  const prefetchLikeAnchor = useCallback((filmTitle: string) => {
    const title = filmTitle.trim();
    if (!title) {
      return;
    }
    const key = title.toLowerCase();
    if (likePrefetchRef.current.has(key)) {
      return;
    }
    likePrefetchRef.current.set(
      key,
      fetchCatalogPayload(MEDIA_TYPE.animation, title).then((payload) => {
        if (!payload) {
          likePrefetchRef.current.delete(key);
        }
        return payload;
      })
    );
  }, []);

  const selectLikeAnchor = useCallback(
    async (filmTitle: string) => {
      const title = filmTitle.trim();
      if (!title) {
        return;
      }
      markScrollHomeToTop();
      window.scrollTo(0, 0);
      setActiveMedia(MEDIA_TYPE.animation);
      setActiveTab("all");
      setCatalogLoading(true);
      syncCatalogUrl({
        media: MEDIA_TYPE.animation,
        filter: parseCatalogQuickFilter(activeQuickFilter, MEDIA_TYPE.animation),
        like: title,
      });

      const key = title.toLowerCase();
      prefetchLikeAnchor(title);
      const payload =
        (await likePrefetchRef.current.get(key)) ??
        (await fetchCatalogPayload(MEDIA_TYPE.animation, title));

      if (payload) {
        applyCatalogPayload(MEDIA_TYPE.animation, payload, { overwrite: true });
        setLikeAnchor(payload.likeAnchor ?? { id: "", title });
      }
      setCatalogLoading(false);
    },
    [activeQuickFilter, applyCatalogPayload, prefetchLikeAnchor]
  );

  const urlBootstrapDoneRef = useRef(false);
  useEffect(() => {
    if (urlBootstrapDoneRef.current) {
      return;
    }
    urlBootstrapDoneRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const urlMedia = normalizeMediaType(
      params.get("media"),
      MEDIA_TYPE.animation
    );
    const urlLike = parseCatalogLikeParam(params.get("like"));
    const urlFilter = parseCatalogQuickFilter(params.get("filter"), urlMedia);
    if (urlFilter) {
      setActiveQuickFilter(urlFilter);
    }

    if (urlMedia === MEDIA_TYPE.liveAction) {
      setActiveMedia(MEDIA_TYPE.liveAction);
      setActiveTab("films");
      void ensureCatalog(MEDIA_TYPE.liveAction);
      return;
    }

    if (urlLike) {
      void selectLikeAnchor(urlLike);
      return;
    }

    syncCatalogUrl({
      media: initialMediaType,
      filter: urlFilter ?? initialQuickFilter,
      like: likeParamForUrl(initialLikeAnchor),
    });
  }, [
    ensureCatalog,
    initialLikeAnchor,
    initialMediaType,
    initialQuickFilter,
    selectLikeAnchor,
  ]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (
      parseCatalogLikeParam(params.get("like")) ||
      normalizeMediaType(params.get("media"), MEDIA_TYPE.animation) ===
        MEDIA_TYPE.liveAction
    ) {
      return;
    }

    const key = catalogSliceKey(initialMediaType);
    setLikeAnchor(initialLikeAnchor);
    setCatalogSlices((current) => ({
      ...current,
      [key]: {
        films,
        catalogTotalCount: initialCatalogTotalCount ?? films.length,
        freshTastePicks: initialFreshTastePicks,
        rankingMode: initialRankingMode,
        likeAnchor: initialLikeAnchor,
        awardWinningFilmIds,
        loadError,
        similarDirectorFilmIds: initialSimilarDirectorFilmIds,
        similarDirectorMatchesByFilmId: initialSimilarDirectorMatchesByFilmId,
      },
    }));
  }, [
    initialMediaType,
    films,
    initialCatalogTotalCount,
    initialFreshTastePicks,
    initialSimilarDirectorFilmIds,
    initialSimilarDirectorMatchesByFilmId,
    initialRankingMode,
    initialLikeAnchor,
    awardWinningFilmIds,
    loadError,
  ]);

  useEffect(() => {
    if (!auth && activeTab !== "all" && activeTab !== "films") {
      setActiveTab("all");
    }
  }, [auth, activeTab]);

  useEffect(() => {
    setShowLiveActionTab(
      initialShowLiveActionTab || canAccessLiveActionCatalog(auth?.email)
    );
  }, [auth?.email, initialShowLiveActionTab]);

  // Prefetch the other catalog so Films ↔ Animation feels like a local tab switch.
  useEffect(() => {
    if (!showLiveActionTab) {
      return;
    }
    const otherMedia =
      activeMedia === MEDIA_TYPE.liveAction
        ? MEDIA_TYPE.animation
        : MEDIA_TYPE.liveAction;
    void ensureCatalog(otherMedia);
  }, [showLiveActionTab, activeMedia, ensureCatalog]);

  const refreshPersonalizedCatalog = useCallback(async () => {
    const medias: MediaType[] = showLiveActionTab
      ? [MEDIA_TYPE.animation, MEDIA_TYPE.liveAction]
      : [activeMedia];
    const payloads = await Promise.all(
      medias.map((media) =>
        fetchCatalogPayload(
          media,
          media === MEDIA_TYPE.animation ? catalogLikeParam : null
        )
      )
    );
    payloads.forEach((payload, index) => {
      const media = medias[index];
      if (!payload || !media) {
        return;
      }
      applyCatalogPayload(media, payload, { overwrite: true });
    });
  }, [
    activeMedia,
    applyCatalogPayload,
    catalogLikeParam,
    showLiveActionTab,
  ]);

  const clearScoresCatalogPoll = useCallback(() => {
    for (const timeoutId of scoresPollTimeoutsRef.current) {
      window.clearTimeout(timeoutId);
    }
    scoresPollTimeoutsRef.current = [];
  }, []);

  const scheduleCatalogRefreshAfterRating = useCallback(() => {
    if (!auth) {
      return;
    }

    setScoreRefreshRequestedAtMs(Date.now());
  }, [auth]);

  const catalogRankingNeedsRefresh =
    Boolean(auth) &&
    ratingsReady &&
    hasLikedHighFilmRating(filmRatings) &&
    (scoreRefreshRequestedAtMs != null ||
      scoreRebuildPendingState ||
      !scoresCoverCurrentRatings({
        scoresLastComputedAt: scoresLastComputedAtState,
        filmRatings,
        ratingUpdatedAtMs,
      }));

  useEffect(() => {
    if (!catalogRankingNeedsRefresh) {
      return;
    }

    clearScoresCatalogPoll();
    const deadline = Date.now() + SCORE_CATALOG_REFRESH_DEADLINE_MS;
    let cancelled = false;

    const rankingCaughtUp = () => {
      const scoresReady = scoresCoverCurrentRatings({
        scoresLastComputedAt: scoresLastComputedAtRef.current,
        filmRatings: filmRatingsRef.current,
        ratingUpdatedAtMs: ratingUpdatedAtMsRef.current,
      });
      return (
        (scoresReady || singleLikeRankingReadyRef.current) &&
        !scoreRebuildPendingRef.current
      );
    };

    const poll = async () => {
      const guestScoreJobId = readGuestOnboardingScoreJobIdFromSession();
      if (guestScoreJobId) {
        attachGuestOnboardingScoresForSession(guestScoreJobId);
      }
      await refreshPersonalizedCatalog();
      if (cancelled) {
        return;
      }
      if (rankingCaughtUp() || Date.now() >= deadline) {
        return;
      }
      const timeoutId = window.setTimeout(() => {
        void poll();
      }, SCORE_CATALOG_REFRESH_POLL_MS);
      scoresPollTimeoutsRef.current.push(timeoutId);
    };

    const timeoutId = window.setTimeout(() => {
      void poll();
    }, 400);
    scoresPollTimeoutsRef.current.push(timeoutId);

    return () => {
      cancelled = true;
      clearScoresCatalogPoll();
    };
  }, [
    catalogRankingNeedsRefresh,
    clearScoresCatalogPoll,
    refreshPersonalizedCatalog,
  ]);

  useEffect(() => () => clearScoresCatalogPoll(), [clearScoresCatalogPoll]);

  useEffect(() => {
    if (scoreRefreshRequestedAtMs == null) {
      return;
    }
    if (
      singleLikeRankingReadyState ||
      scoresCoverCurrentRatings({
        scoresLastComputedAt: scoresLastComputedAtState,
        filmRatings,
        ratingUpdatedAtMs,
      })
    ) {
      setScoreRefreshRequestedAtMs(null);
    }
  }, [
    filmRatings,
    ratingUpdatedAtMs,
    scoreRefreshRequestedAtMs,
    scoresLastComputedAtState,
    singleLikeRankingReadyState,
  ]);

  useEffect(() => {
    if (!showRatingDetail || !auth?.profile?.id) {
      setRatingDetails({});
      return;
    }

    let cancelled = false;
    void loadFilmRatingDetails().then(({ details, error }) => {
      if (cancelled) return;
      if (error) {
        console.error("Rating details load error", error);
        return;
      }
      setRatingDetails(details);
    });

    return () => {
      cancelled = true;
    };
  }, [auth?.profile?.id, showRatingDetail]);

  const handleRatingDetailChange = useCallback(
    (filmId: string, detail: FilmRatingDetail) => {
      setRatingDetails((current) => ({ ...current, [filmId]: detail }));
      scheduleCatalogRefreshAfterRating();
    },
    [scheduleCatalogRefreshAfterRating]
  );

  const refreshSimilarDirectorFilmIds = useCallback(async () => {
    if (!canAccessSimilarDirectors(auth?.email)) {
      return;
    }
    try {
      const response = await fetch("/api/similar-directors");
      if (!response.ok) {
        return;
      }
      const payload = (await response.json()) as {
        filmIds?: string[];
        matchesByFilmId?: Record<string, SimilarDirectorMatch>;
      };
      const filmIds = Array.isArray(payload.filmIds) ? payload.filmIds : [];
      const matchesByFilmId =
        payload.matchesByFilmId && typeof payload.matchesByFilmId === "object"
          ? payload.matchesByFilmId
          : {};
      setCatalogSlices((current) => {
        const key = catalogSliceKey(MEDIA_TYPE.animation);
        const slice = current[key];
        if (!slice) {
          return current;
        }
        return {
          ...current,
          [key]: {
            ...slice,
            similarDirectorFilmIds: filmIds,
            similarDirectorMatchesByFilmId: matchesByFilmId,
          },
        };
      });
    } catch (error) {
      console.error("[similar-directors] refresh failed", error);
    }
  }, [auth?.email]);

  const handleRatingChangeAndRefresh = useCallback(
    (filmId: string, rating: number | null) => {
      handleRatingChange(filmId, rating);
      if (rating === null) {
        setRatingDetails((current) => {
          if (!(filmId in current)) return current;
          const next = { ...current };
          delete next[filmId];
          return next;
        });
      }
      scheduleCatalogRefreshAfterRating();
      void refreshSimilarDirectorFilmIds();
    },
    [
      handleRatingChange,
      refreshSimilarDirectorFilmIds,
      scheduleCatalogRefreshAfterRating,
    ]
  );

  const personalizedCatalogAuthKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!auth) {
      personalizedCatalogAuthKeyRef.current = null;
      return;
    }

    const authKey = `${auth.profile?.id ?? auth.email ?? "signed-in"}:${catalogLikeParam ?? ""}:${activeMedia}`;
    if (personalizedCatalogAuthKeyRef.current === authKey) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const urlMedia = normalizeMediaType(
      params.get("media"),
      MEDIA_TYPE.animation
    );
    const urlFilter = parseCatalogQuickFilter(params.get("filter"), urlMedia);
    if (urlFilter) {
      setActiveQuickFilter(urlFilter);
    }

    // Signed-in SSR already painted the personalized catalog. Refetch only
    // after a guest HTML hydrate or a later media/like change.
    if (initialAuth && personalizedCatalogAuthKeyRef.current === null) {
      personalizedCatalogAuthKeyRef.current = authKey;
      void refreshSimilarDirectorFilmIds();
      return;
    }

    personalizedCatalogAuthKeyRef.current = authKey;
    void refreshPersonalizedCatalog();
    void refreshSimilarDirectorFilmIds();
  }, [
    activeMedia,
    auth,
    catalogLikeParam,
    initialAuth,
    refreshPersonalizedCatalog,
    refreshSimilarDirectorFilmIds,
  ]);

  const handleTabChange = useCallback(
    (tab: CatalogTab) => {
      if ((tab === "saved" || tab === "watched") && !auth) {
        openAuthModal(
          authTriggerRef.current,
          tab === "saved" ? "saved_tab" : "watched_tab"
        );
        return;
      }

      if (tab === "all") {
        void selectCatalog(MEDIA_TYPE.animation);
        return;
      }

      if (tab === "films") {
        if (!showLiveActionTab) {
          return;
        }
        void selectCatalog(MEDIA_TYPE.liveAction);
        return;
      }

      setActiveTab(tab);
      if (tab === "watched") {
        void refreshPersonalizedCatalog();
      }
    },
    [
      auth,
      openAuthModal,
      refreshPersonalizedCatalog,
      selectCatalog,
      showLiveActionTab,
    ]
  );

  /** Logo: Animation home with filter + like cleared, URL `/`. */
  const goCatalogHome = useCallback(async () => {
    markScrollHomeToTop();
    window.scrollTo(0, 0);

    const hadLikeAnchor = Boolean(likeAnchor);
    const animationKey = catalogSliceKey(MEDIA_TYPE.animation);
    const needsBaseCatalog =
      hadLikeAnchor || !catalogSlicesRef.current[animationKey];

    setActiveQuickFilter(null);
    setLikeAnchor(null);
    setActiveMedia(MEDIA_TYPE.animation);
    setActiveTab("all");
    syncCatalogUrl({
      media: MEDIA_TYPE.animation,
      filter: null,
      like: null,
    });

    if (!needsBaseCatalog) {
      return;
    }

    setCatalogLoading(true);
    const payload = await fetchCatalogPayload(MEDIA_TYPE.animation, null);
    if (payload) {
      applyCatalogPayload(MEDIA_TYPE.animation, payload, { overwrite: true });
    }
    setCatalogLoading(false);
  }, [applyCatalogPayload, likeAnchor]);

  const isCatalogTab = activeTab === "all" || activeTab === "films";
  const catalogSubtitle =
    activeMedia === MEDIA_TYPE.liveAction
      ? {
          title: "Indie & Festival Films",
          primary:
            "Find distinctive, beautiful and emotionally resonant films to watch next.",
          secondary:
            "Films with a world and pulse of their own, from independent voices and celebrated auteurs.",
        }
      : {
          title: RESONALE_BRAND_TAGLINE,
          primary:
            "Explore a world of strange, beautiful and emotionally resonant animated films.",
          secondary:
            "Independent, artist-led and festival animation from around the world.",
        };

  const currentSlice = catalogSlices[catalogSliceKey(activeMedia)] ?? null;
  const catalogFilms = currentSlice?.films ?? [];
  const catalogTotalCount =
    currentSlice?.catalogTotalCount ?? catalogFilms.length;
  const catalogFreshTastePicks = currentSlice?.freshTastePicks ?? [];
  const catalogRankingMode = currentSlice?.rankingMode ?? initialRankingMode;
  const catalogAwardIds = currentSlice?.awardWinningFilmIds ?? [];
  const catalogLoadError = currentSlice?.loadError ?? loadError;
  const similarDirectorFilmIds = currentSlice?.similarDirectorFilmIds ?? [];
  const similarDirectorMatchesByFilmId =
    currentSlice?.similarDirectorMatchesByFilmId ?? {};

  const libraryFilms = useMemo(() => {
    const byId = new Map<string, Film>();
    for (const slice of Object.values(catalogSlices)) {
      for (const film of slice.films) {
        byId.set(film.id, film);
      }
      for (const film of slice.freshTastePicks) {
        byId.set(film.id, film);
      }
    }
    return Array.from(byId.values());
  }, [catalogSlices]);

  const savedFilms = useMemo(() => {
    const saved = libraryFilms.filter((film) => savedFilmIds.has(film.id));
    const filtered =
      listMediaFilter === "all"
        ? saved
        : saved.filter((film) => filmMediaType(film) === listMediaFilter);
    return sortFilmsByRecency(filtered, savedAtMs);
  }, [libraryFilms, listMediaFilter, savedAtMs, savedFilmIds]);

  const watchedFilms = useMemo(() => {
    const watched = libraryFilms.filter((film) => {
      const rating = filmRatings[film.id];
      return typeof rating === "number";
    });
    const filtered =
      listMediaFilter === "all"
        ? watched
        : watched.filter((film) => filmMediaType(film) === listMediaFilter);
    return sortFilmsByRecency(filtered, ratingUpdatedAtMs);
  }, [filmRatings, libraryFilms, listMediaFilter, ratingUpdatedAtMs]);

  // All/Films queues: rated films leave immediately via optimistic
  // filmRatings updates (no reload), and return when the rating is cleared.
  // Exception: keep the card while the guest auth modal is open for that rating.
  const isCatalogVisibleWhileAuthPending = useCallback(
    (filmId: string) =>
      modalOpen &&
      authModalReason === "rating" &&
      authPendingFilmId === filmId,
    [authModalReason, authPendingFilmId, modalOpen]
  );

  const unratedFilms = useMemo(
    () =>
      catalogFilms.filter(
        (film) =>
          typeof filmRatings[film.id] !== "number" ||
          isCatalogVisibleWhileAuthPending(film.id)
      ),
    [catalogFilms, filmRatings, isCatalogVisibleWhileAuthPending]
  );

  const unratedFreshTastePicks = useMemo(
    () =>
      catalogFreshTastePicks.filter(
        (film) =>
          typeof filmRatings[film.id] !== "number" ||
          isCatalogVisibleWhileAuthPending(film.id)
      ),
    [catalogFreshTastePicks, filmRatings, isCatalogVisibleWhileAuthPending]
  );

  const ratingOnboardingFilmIds = useMemo(() => {
    const ids = new Set(catalogFilms.map((film) => film.id));
    for (const film of catalogFreshTastePicks) {
      ids.add(film.id);
    }
    return ids;
  }, [catalogFilms, catalogFreshTastePicks]);

  const similarDirectorsEnabled = useMemo(() => {
    if (
      !canAccessSimilarDirectors(auth?.email) ||
      activeMedia !== MEDIA_TYPE.animation ||
      !ratingsReady
    ) {
      return false;
    }
    return hasLikedHighFilmRating(filmRatings, {
      filmIds: ratingOnboardingFilmIds,
    });
  }, [
    activeMedia,
    auth?.email,
    filmRatings,
    ratingOnboardingFilmIds,
    ratingsReady,
  ]);

  useEffect(() => {
    if (!ratingsReady) {
      return;
    }
    if (activeQuickFilter === "similar-directors" && !similarDirectorsEnabled) {
      setActiveQuickFilter(null);
      syncCatalogUrl({
        media: activeMedia,
        filter: null,
        like: catalogLikeParam,
      });
    }
  }, [
    activeMedia,
    activeQuickFilter,
    catalogLikeParam,
    ratingsReady,
    similarDirectorsEnabled,
  ]);

  const listFilms = activeTab === "saved" ? savedFilms : watchedFilms;
  // ratingsReady covers both filmRatings and savedFilmIds — they load together
  // in loadAuthenticatedProfileFilmState, then pending actions apply before ready.
  const listTabView = resolveProfileListTabView({
    loadError: catalogLoadError,
    listsReady: ratingsReady,
    listLength: listFilms.length,
  });
  const showCatalogSubtitle = showSubtitle && isCatalogTab;
  const personalRankingStatus = resolvePersonalRankingStatus({
    signedIn: Boolean(auth),
    ratingsReady,
    filmRatings,
    scoresLastComputedAt: scoresLastComputedAtState,
    ratingUpdatedAtMs,
    scoreRefreshPending: scoreRefreshRequestedAtMs != null,
    scoreRebuildPending: scoreRebuildPendingState,
    singleLikeRankingReady: singleLikeRankingReadyState,
  });
  const personalRankingGeneration = buildPersonalRankingGeneration(
    filmRatings,
    ratingUpdatedAtMs
  );
  const showGuestOnboarding =
    !auth &&
    showCatalogSubtitle &&
    activeMedia === MEDIA_TYPE.animation;
  const guestOnboardingFilms = useMemo(
    () =>
      guestOnboardingCatalogFilms.length > 0
        ? guestOnboardingCatalogFilms
        : pickGuestOnboardingFilms(catalogFilms),
    [catalogFilms, guestOnboardingCatalogFilms]
  );
  const animationNav = headerNavLabelCollapse(activeTab === "all");
  const filmsNav = headerNavLabelCollapse(activeTab === "films");
  const savedNav = headerNavLabelCollapse(activeTab === "saved");
  const watchedNav = headerNavLabelCollapse(activeTab === "watched");

  return (
    <main
      className="mx-auto w-full min-w-0 max-w-5xl px-4 py-6 sm:p-8"
      data-testid="films-page"
      data-ratings-ready={ratingsReady ? "true" : "false"}
    >
      <header className={isCatalogTab ? "mb-0" : "mb-[18px]"}>
        <div className="flex flex-nowrap items-center justify-between gap-1 sm:gap-3">
          <ResonaleBrand
            onClick={() => {
              void goCatalogHome();
            }}
            showTagline={!showCatalogSubtitle}
          />

          <nav
            aria-label="Catalog and lists"
            className="flex shrink-0 items-center gap-0 sm:gap-2 md:gap-3"
          >
            <HeaderIconButton
              label="Animation"
              active={activeTab === "all"}
              labelClassName={animationNav.labelClassName}
              iconActiveClassName={animationNav.iconActiveClassName}
              onClick={() => handleTabChange("all")}
              data-testid="nav-animation"
            >
              <FilmIcon
                size={HEADER_NAV_ICON.size}
                strokeWidth={HEADER_NAV_ICON.strokeWidth}
                fill="none"
                className="shrink-0"
                aria-hidden="true"
              />
            </HeaderIconButton>
            {showLiveActionTab ? (
              <HeaderIconButton
                label="Films"
                active={activeTab === "films"}
                labelClassName={filmsNav.labelClassName}
                iconActiveClassName={filmsNav.iconActiveClassName}
                onClick={() => handleTabChange("films")}
                data-testid="nav-films"
              >
                <Clapperboard
                  size={HEADER_NAV_ICON.size}
                  strokeWidth={HEADER_NAV_ICON.strokeWidth}
                  fill="none"
                  className="shrink-0"
                  aria-hidden="true"
                />
              </HeaderIconButton>
            ) : null}
            {auth ? (
              <>
                <HeaderIconButton
                  label="Saved"
                  active={activeTab === "saved"}
                  labelClassName={savedNav.labelClassName}
                  iconActiveClassName={savedNav.iconActiveClassName}
                  onClick={() => handleTabChange("saved")}
                  data-testid="nav-saved"
                >
                  <Bookmark
                    size={HEADER_NAV_ICON.size}
                    strokeWidth={HEADER_NAV_ICON.strokeWidth}
                    fill="none"
                    className="shrink-0"
                    aria-hidden="true"
                  />
                </HeaderIconButton>
                <HeaderIconButton
                  label="Watched"
                  active={activeTab === "watched"}
                  labelClassName={watchedNav.labelClassName}
                  iconActiveClassName={watchedNav.iconActiveClassName}
                  onClick={() => handleTabChange("watched")}
                  data-testid="nav-watched"
                >
                  <CircleCheck
                    size={HEADER_NAV_ICON.size}
                    strokeWidth={HEADER_NAV_ICON.strokeWidth}
                    fill="none"
                    className="shrink-0"
                    aria-hidden="true"
                  />
                </HeaderIconButton>
              </>
            ) : null}
            {auth ? (
              <AccountMenu
                email={auth.viewAs?.email ?? auth.email}
                profileName={auth.profile?.name ?? null}
              />
            ) : (
              <AccountMenu
                triggerRef={authTriggerRef}
                onLogin={() => openAuthModal(authTriggerRef.current)}
              />
            )}
          </nav>
        </div>

        {showCatalogSubtitle ? null : <h1 className="sr-only">Resonale</h1>}
      </header>

      {!isCatalogTab && showLiveActionTab ? (
        <div
          className="mb-4 inline-flex rounded-full border border-[#e4e2f0] bg-[#f7f6fb] p-0.5"
          role="tablist"
          aria-label="Filter by media"
        >
          {(
            [
              ["all", "All"],
              [MEDIA_TYPE.animation, "Animation"],
              [MEDIA_TYPE.liveAction, "Films"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={listMediaFilter === value}
              className={`rounded-full px-3 py-1.5 text-sm transition ${
                listMediaFilter === value
                  ? "bg-white text-[#2f3040] shadow-sm"
                  : "text-[#7a7b90]"
              }`}
              onClick={() => setListMediaFilter(value)}
              data-testid={`list-media-filter-${value}`}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      {isCatalogTab ? (
        <div className={showCatalogSubtitle ? undefined : "mt-[18px]"}>
          <FilmCatalog
            films={
              catalogRankingMode === "like-anchor" ? catalogFilms : unratedFilms
            }
            freshTastePicks={
              catalogRankingMode === "like-anchor"
                ? []
                : unratedFreshTastePicks
            }
            rankingMode={catalogRankingMode}
            likeAnchor={likeAnchor}
            onClearLikeAnchor={clearLikeAnchor}
            onSelectLikeAnchor={selectLikeAnchor}
            onPrefetchLikeAnchor={prefetchLikeAnchor}
            awardWinningFilmIds={catalogAwardIds}
            pageSize={pageSize}
            catalogTotalCount={catalogTotalCount}
            paginationRequiresAuth={!auth}
            onPaginationAuthRequired={
              auth
                ? undefined
                : () => openAuthModal(authTriggerRef.current, "catalog")
            }
            loadError={catalogLoadError}
            catalogUpdatedShortLabel={catalogUpdatedShortLabel}
            mediaType={activeMedia}
            activeQuickFilter={auth ? activeQuickFilter : null}
            onQuickFilterChange={handleQuickFilterChange}
            showVibeSearch
            vibeSearchUnlocked={canAccessVibeSearch(auth?.email)}
            onVibeSearchAuthRequired={
              auth
                ? undefined
                : () => openAuthModal(authTriggerRef.current, "vibe_search")
            }
            showArchive={Boolean(auth)}
            showBrowseControls={Boolean(auth)}
            guestOnboarding={
              showGuestOnboarding ? (
                <GuestOnboardingBanner
                  onGetStarted={() => {
                    setGuestOnboardingStep("pick");
                    setGuestOnboardingMoreLikeFilms([]);
                    setGuestOnboardingMoreLikeTitle(null);
                    setGuestOnboardingMoreLikeLoading(false);
                    setGuestOnboardingOpen(true);
                    captureAnalyticsEvent("guest_onboarding_started");
                  }}
                  disabled={
                    catalogPending ||
                    catalogLoading ||
                    guestOnboardingFilms.length === 0
                  }
                />
              ) : null
            }
            similarDirectorsEnabled={similarDirectorsEnabled}
            similarDirectorFilmIds={similarDirectorFilmIds}
            similarDirectorMatchesByFilmId={similarDirectorMatchesByFilmId}
            filmsPending={catalogPending || catalogLoading}
            rankingStatus={personalRankingStatus}
            rankingStatusProfileId={profileId}
            rankingStatusGeneration={personalRankingGeneration}
            hero={
              showCatalogSubtitle
                ? {
                    title: catalogSubtitle.title,
                    subtitle: catalogSubtitle.primary,
                  }
                : null
            }
            interaction={{
              profileId,
              profileSlug,
              savedFilmIds,
              filmRatings,
              ratingsReady,
              ratingOnboardingFilmIds,
              authPendingFilmId:
                modalOpen && authModalReason === "rating"
                  ? authPendingFilmId
                  : null,
              onSavedChange: handleSavedChange,
              onRatingChange: handleRatingChangeAndRefresh,
              onAuthRequired: auth ? undefined : handleAuthRequired,
            }}
          />
        </div>
      ) : (
        <>
          {activeTab === "watched" && listTabView === "list" ? (
            <section
              className="mb-8 rounded-2xl border border-gray-200 bg-white p-5"
              data-testid="taste-profile"
            >
              <p className="mb-1 text-sm font-medium text-gray-500">
                What the system knows about you
              </p>

              <h2 className="mb-3 text-xl font-semibold text-gray-900">
                Your taste profile
              </h2>

              <p className="max-w-3xl whitespace-pre-line text-sm leading-6 text-gray-700">
                {tasteProfile ??
                  "No AI taste profile yet. Generate one from your rated films."}
              </p>

              {tasteProfileUpdatedAt ? (
                <p className="mt-3 text-xs text-gray-400">
                  Last updated:{" "}
                  {new Date(tasteProfileUpdatedAt).toLocaleDateString()}
                </p>
              ) : null}

              <UpdateTasteProfileButton
                onUpdated={({
                  tasteProfile: nextTasteProfile,
                  tasteProfileUpdatedAt: nextUpdatedAt,
                }) => {
                  setTasteProfile(nextTasteProfile);
                  setTasteProfileUpdatedAt(nextUpdatedAt);
                }}
              />
            </section>
          ) : null}

          {activeTab === "watched" && listTabView === "list" ? (
            <div className="mb-3 space-y-1">
              {scoresLastComputedAtState ? (
                <p
                  className="text-xs text-slate-400"
                  data-testid="scores-last-computed-at"
                >
                  Last successful score recalculation:{" "}
                  {formatScoresLastComputedAt(scoresLastComputedAtState)}
                </p>
              ) : null}
              <p className="text-sm text-slate-500">
                Showing {listFilms.length} watched{" "}
                {listFilms.length === 1 ? "film" : "films"}
              </p>
            </div>
          ) : null}

          {listTabView === "error" ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
              {catalogLoadError}
            </div>
          ) : null}

          {listTabView === "loading" ? <ListTabSkeleton /> : null}

          {listTabView === "empty" ? (
            <div
              data-testid="profile-tab-empty"
              className="mt-4 rounded-2xl border border-dashed p-8 text-gray-500"
            >
              {activeTab === "saved"
                ? "No saved films yet."
                : "No watched films yet."}
            </div>
          ) : null}

          {listTabView === "list" ? (
            <section
              data-testid="film-list"
              className={`grid gap-4${activeTab === "saved" ? " mt-4" : ""}`}
            >
              {listFilms.map((film, index) => (
                <FilmEngageTracker
                  key={film.id}
                  filmId={film.id}
                  filmTitle={film.title}
                  surface="catalog"
                  sourcePath={pathname}
                >
                  <FilmCard
                    mode="catalog"
                    film={film}
                    profileId={profileId}
                    profileSlug={profileSlug}
                    initialRating={
                      typeof filmRatings[film.id] === "number"
                        ? filmRatings[film.id]
                        : null
                    }
                    savedFilmIds={savedFilmIds}
                    onSavedChange={handleSavedChange}
                    onRatingChange={handleRatingChangeAndRefresh}
                    showRatingDetail={
                      showRatingDetail && activeTab === "watched"
                    }
                    ratingDetail={ratingDetails[film.id] ?? null}
                    onRatingDetailChange={handleRatingDetailChange}
                    lazyLoadPoster={index >= 1}
                    eagerLoadStills={index === 0}
                  />
                </FilmEngageTracker>
              ))}
            </section>
          ) : null}
        </>
      )}

      <SiteFooter catalogUpdatedLabel={catalogUpdatedLabel} />

      <GuestOnboardingPicker
        open={guestOnboardingOpen && showGuestOnboarding && !modalOpen}
        films={guestOnboardingFilms}
        likedFilmIds={guestOnboardingLikedIds}
        analyticsSource="homepage"
        analyticsSourcePath="/"
        step={guestOnboardingStep}
        recommendationFilms={guestOnboardingMoreLikeFilms}
        recommendationAnchorTitle={guestOnboardingMoreLikeTitle}
        recommendationsLoading={guestOnboardingMoreLikeLoading}
        onToggleFilm={(filmId) => {
          const liking = !guestOnboardingLikedIds.has(filmId);
          setGuestOnboardingLikedIds((current) => {
            const next = new Set(current);
            if (next.has(filmId)) {
              next.delete(filmId);
            } else {
              next.add(filmId);
            }
            return next;
          });
          if (liking) {
            void loadGuestOnboardingMoreLikeFilms(filmId).then(
              (neighborFilms) => {
                const nextLiked = new Set(guestOnboardingLikedIds);
                nextLiked.add(filmId);
                const presaved = pickGuestOnboardingMoreLikeFilms(
                  neighborFilms,
                  nextLiked
                );
                if (presaved.length < GUEST_ONBOARDING_MORE_LIKE_COUNT) {
                  const film =
                    catalogFilms.find((entry) => entry.id === filmId) ??
                    guestOnboardingFilms.find((entry) => entry.id === filmId);
                  if (film?.title) {
                    prefetchLikeAnchor(film.title);
                  }
                }
              }
            );
          }
        }}
        onContinue={() => {
          const pending = storePendingOnboardingRatingsForSession(
            guestOnboardingLikedIds
          );
          if (!pending) {
            return;
          }
          captureAnalyticsEvent("guest_onboarding_likes_saved", {
            liked_count: pending.filmIds.length,
          });
          startGuestOnboardingScorePrecompute(pending);

          const anchorId = pickGuestOnboardingMoreLikeAnchorId(
            guestOnboardingLikedIds
          );
          const anchorFilm =
            catalogFilms.find((film) => film.id === anchorId) ??
            guestOnboardingFilms.find((film) => film.id === anchorId) ??
            null;
          const anchorTitle = anchorFilm?.title?.trim() ?? "";

          setGuestOnboardingStep("recommendations");
          setGuestOnboardingMoreLikeTitle(anchorTitle || null);

          const loadedNeighbors =
            guestOnboardingMoreLikeFilmsByAnchorRef.current.get(anchorId ?? "");
          if (loadedNeighbors) {
            const presaved = pickGuestOnboardingMoreLikeFilms(
              loadedNeighbors,
              guestOnboardingLikedIds
            );
            if (presaved.length >= GUEST_ONBOARDING_MORE_LIKE_COUNT) {
              setGuestOnboardingMoreLikeFilms(presaved);
              setGuestOnboardingMoreLikeLoading(false);
              return;
            }
          }

          setGuestOnboardingMoreLikeFilms([]);
          setGuestOnboardingMoreLikeLoading(true);

          void (async () => {
            const neighborFilms =
              await loadGuestOnboardingMoreLikeFilms(anchorId);
            const presaved = pickGuestOnboardingMoreLikeFilms(
              neighborFilms,
              guestOnboardingLikedIds
            );
            if (presaved.length >= GUEST_ONBOARDING_MORE_LIKE_COUNT) {
              setGuestOnboardingMoreLikeFilms(presaved);
              setGuestOnboardingMoreLikeLoading(false);
              return;
            }

            if (!anchorTitle) {
              setGuestOnboardingMoreLikeLoading(false);
              return;
            }
            prefetchLikeAnchor(anchorTitle);
            const payload =
              (await likePrefetchRef.current.get(anchorTitle.toLowerCase())) ??
              (await fetchCatalogPayload(MEDIA_TYPE.animation, anchorTitle));
            setGuestOnboardingMoreLikeFilms(
              pickGuestOnboardingMoreLikeFilms(
                payload?.films,
                guestOnboardingLikedIds
              )
            );
            if (payload?.likeAnchor?.title) {
              setGuestOnboardingMoreLikeTitle(payload.likeAnchor.title);
            }
            setGuestOnboardingMoreLikeLoading(false);
          })();
        }}
        onMore={() => {
          const pending = storePendingOnboardingRatingsForSession(
            guestOnboardingLikedIds
          );
          if (!pending) {
            return;
          }
          startGuestOnboardingScorePrecompute(pending);
          setGuestOnboardingOpen(false);
          openAuthModal(null, "onboarding");
        }}
        onBack={() => {
          setGuestOnboardingStep("pick");
          setGuestOnboardingMoreLikeLoading(false);
        }}
        onClose={() => {
          setGuestOnboardingOpen(false);
          setGuestOnboardingStep("pick");
          setGuestOnboardingMoreLikeLoading(false);
        }}
      />

      <EmailAuthModal
        open={modalOpen}
        onClose={handleModalClose}
        postAuthPath={catalogPostAuthPath}
        reason={authModalReason}
        filmTitle={authModalFilmTitle}
        rating={authModalRating}
        lockScrollY={modalLockScrollY}
        restoreFocusElement={modalRestoreFocusElement}
      />
    </main>
  );
}
