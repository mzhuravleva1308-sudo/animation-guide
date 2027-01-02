"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ArchiveRestore, X } from "lucide-react";
import { Film } from "@/types/film";
import CatalogFilmCount from "@/components/CatalogFilmCount";
import CatalogHeroBanner from "@/components/CatalogHeroBanner";
import PersonalRankingStatus from "@/components/PersonalRankingStatus";
import type { PersonalRankingStatus as PersonalRankingStatusValue } from "@/lib/personal-ranking-status.mjs";
import FilmSearch from "@/components/FilmSearch";
import VibeSearch, { vibeSearchUiConstants } from "@/components/VibeSearch";
import FilmCard from "@/components/FilmCard";
import FilmEngageTracker from "@/components/FilmEngageTracker";
import { usePathname } from "next/navigation";
import { filmSearchConstants } from "@/lib/film-search.mjs";
import QuickFilters, { QuickFilter } from "@/components/QuickFilters";
import { getAwardFestivalFiltersForFilms } from "@/lib/award-festival-filters.mjs";
import {
  filterFilmsByQuickFilter,
  getQuickFiltersForMedia,
  QUICK_FILTER_DESCRIPTIONS,
} from "@/lib/quick-film-filters";
import type { AuthRequiredAction } from "@/lib/auth/auth-modal-copy";
import { useRatingOnboarding } from "@/lib/use-rating-onboarding";
import { MEDIA_TYPE, type MediaType } from "@/lib/media-type";
import { useToast } from "@/components/ToastProvider";

function getCatalogCardStills(film: Film) {
  return film.catalog_stills ?? [];
}

type CatalogLikeAnchor = {
  id: string;
  title: string;
};

type FilmCatalogInteractionProps = {
  profileId?: string;
  profileSlug?: string;
  savedFilmIds: Set<string>;
  filmRatings: Record<string, number | null>;
  /** False while authenticated ratings are still loading from the server. */
  ratingsReady?: boolean;
  /**
   * Full catalog film IDs for this media (including already-rated). Used so
   * onboarding can detect 7+ ratings even when rated films are hidden.
   */
  ratingOnboardingFilmIds?: Iterable<string>;
  /** Keep this film visible in unrated queues while guest auth is open. */
  authPendingFilmId?: string | null;
  onSavedChange: (film: Film, saved: boolean) => void;
  onRatingChange: (
    filmId: string,
    rating: number | null,
    options?: { skipOrderUpdate?: boolean }
  ) => void;
  onAuthRequired?: (action: AuthRequiredAction) => void;
};

type FilmCatalogProps = {
  films: Film[];
  /** Recent arrivals matched to taste; hidden while search/filter is active. */
  freshTastePicks?: Film[];
  /** When smart/smart-cross, label the main queue as taste-sorted. */
  rankingMode?: "smart" | "smart-cross" | "cold-start" | "like-anchor";
  /** Active Movies-like anchor when rankingMode is like-anchor. */
  likeAnchor?: CatalogLikeAnchor | null;
  /** Clear ?like= and restore the normal catalog order. */
  onClearLikeAnchor?: () => void;
  /** In-place “More like this” without a full document navigation. */
  onSelectLikeAnchor?: (filmTitle: string) => void;
  onPrefetchLikeAnchor?: (filmTitle: string) => void;
  awardWinningFilmIds: string[];
  pageSize: number;
  /** Full ranked catalog size when the client only received the first page. */
  catalogTotalCount?: number | null;
  /** Guests stay on page 1; Next opens sign-in instead of more films. */
  paginationRequiresAuth?: boolean;
  onPaginationAuthRequired?: () => void;
  loadError?: string | null;
  /** e.g. "Updated Mar 2026" — shown next to the film count. */
  catalogUpdatedShortLabel?: string | null;
  interaction?: FilmCatalogInteractionProps;
  /** Controls which quick-filter chips are shown (Stop motion vs Landscapes). */
  mediaType?: MediaType;
  activeQuickFilter: QuickFilter;
  onQuickFilterChange: (filter: QuickFilter) => void;
  /** Show AI Search pill on the animation catalog (guests included). */
  showVibeSearch?: boolean;
  /** Signed-in users can run vibe search; guests see the pill and get auth. */
  vibeSearchUnlocked?: boolean;
  /** Guests clicking AI Search — open auth. */
  onVibeSearchAuthRequired?: () => void;
  /** Signed-in: archive icon on cards + Archived panel in the toolbar. */
  showArchive?: boolean;
  /** Catalog hero (title + art); search may lift into it on narrow screens. */
  hero?: { title: string; subtitle: string } | null;
  /** Search and quick filters. Guests on the homepage see onboarding instead. */
  showBrowseControls?: boolean;
  /** Guest homepage onboarding, rendered where search and filters usually sit. */
  guestOnboarding?: ReactNode;
  /**
   * Catalog rows still loading — keep search/filters visible and show card
   * skeletons instead of the empty state.
   */
  filmsPending?: boolean;
  /** Signed-in early access: show the Similar directors chip. */
  similarDirectorsEnabled?: boolean;
  /** Film ids that match the Similar directors filter. */
  similarDirectorFilmIds?: string[];
  /** Liked director and film behind each Similar directors match. */
  similarDirectorMatchesByFilmId?: Record<
    string,
    {
      likedDirectorName: string;
      likedFilmTitle: string;
    }
  >;
  /** Signed-in personal ranking status, shown above the card list. */
  rankingStatus?: PersonalRankingStatusValue | null;
  rankingStatusProfileId?: string | null;
  rankingStatusGeneration?: string | null;
};

function CatalogSectionHeading({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  return (
    <h2
      id={id}
      className="mb-1 font-sans text-[13px] font-medium leading-none tracking-tight text-[#5c5d6e] antialiased [font-synthesis:none]"
    >
      {title}
    </h2>
  );
}

function CatalogSectionMeta({
  description,
  trailing,
}: {
  description?: string;
  trailing?: ReactNode;
}) {
  if (!description && !trailing) {
    return null;
  }

  return (
    <div className="mb-1 flex w-full flex-wrap items-end justify-between gap-x-3 gap-y-0.5">
      {description ? (
        <p className="min-w-0 max-w-xl font-sans text-[13px] font-normal leading-snug tracking-tight text-[#8b8c9e] antialiased [font-synthesis:none]">
          {description}
        </p>
      ) : null}
      {trailing ? <div className="ml-auto shrink-0">{trailing}</div> : null}
    </div>
  );
}

export default function FilmCatalog({
  films,
  freshTastePicks = [],
  rankingMode = "cold-start",
  likeAnchor = null,
  onClearLikeAnchor,
  onSelectLikeAnchor,
  onPrefetchLikeAnchor,
  awardWinningFilmIds,
  pageSize,
  catalogTotalCount = null,
  paginationRequiresAuth = false,
  onPaginationAuthRequired,
  loadError,
  catalogUpdatedShortLabel = null,
  interaction,
  mediaType = MEDIA_TYPE.animation,
  activeQuickFilter,
  onQuickFilterChange,
  showVibeSearch = false,
  vibeSearchUnlocked = false,
  onVibeSearchAuthRequired,
  showArchive = false,
  hero = null,
  showBrowseControls = true,
  guestOnboarding = null,
  filmsPending = false,
  similarDirectorsEnabled = false,
  similarDirectorFilmIds = [],
  similarDirectorMatchesByFilmId = {},
  rankingStatus = null,
  rankingStatusProfileId = null,
  rankingStatusGeneration = null,
}: FilmCatalogProps) {
  const pathname = usePathname() || "/";
  const [page, setPage] = useState(1);
  const [keepSearchUp, setKeepSearchUp] = useState(false);
  const [vibeSearchExpanded, setVibeSearchExpanded] = useState(false);
  const handleKeepSearchUpChange = useCallback((next: boolean) => {
    setKeepSearchUp(next);
  }, []);
  const handleVibeExpandedChange = useCallback((next: boolean) => {
    setVibeSearchExpanded(next);
    if (next) {
      setSearchState({
        query: "",
        films: [],
        isLoading: false,
        isActive: false,
        error: null,
        mode: "lookup",
      });
    }
  }, []);

  useEffect(() => {
    if (!hero) {
      setKeepSearchUp(false);
    }
  }, [hero]);
  const availableQuickFilters = useMemo(() => {
    const filters = [...getQuickFiltersForMedia(mediaType)];
    if (
      similarDirectorsEnabled &&
      mediaType === MEDIA_TYPE.animation &&
      !filters.includes("similar-directors")
    ) {
      const afterAwards = filters.indexOf("award-winners");
      filters.splice(
        afterAwards >= 0 ? afterAwards + 1 : filters.length,
        0,
        "similar-directors"
      );
    }
    return filters;
  }, [mediaType, similarDirectorsEnabled]);
  const similarDirectorFilmIdSet = useMemo(
    () => new Set(similarDirectorFilmIds),
    [similarDirectorFilmIds]
  );
  const resolvedQuickFilter =
    activeQuickFilter === "similar-directors" && !similarDirectorsEnabled
      ? null
      : activeQuickFilter;
  const availableAwardFestivals = useMemo(
    () => getAwardFestivalFiltersForFilms(films),
    [films]
  );
  const [searchState, setSearchState] = useState({
    query: "",
    films: [] as Film[],
    isLoading: false,
    isActive: false,
    error: null as string | null,
    mode: "lookup" as "lookup" | "vibe",
  });
  const [vibeState, setVibeState] = useState({
    query: "",
    films: [] as Film[],
    isLoading: false,
    isActive: false,
    error: null as string | null,
  });
  type VibeArchivedItem = { film: Film; note: string | null };
  const [vibeArchivedItems, setVibeArchivedItems] = useState<VibeArchivedItem[]>(
    []
  );
  const [showVibeArchive, setShowVibeArchive] = useState(false);
  const [vibeArchiveLoading, setVibeArchiveLoading] = useState(false);
  const { showToast } = useToast();
  const vibeArchiveEnabled = showArchive;
  const vibeSearchEnabled =
    showVibeSearch && mediaType === MEDIA_TYPE.animation;

  const loadVibeArchive = useCallback(async () => {
    if (!vibeArchiveEnabled) return;
    setVibeArchiveLoading(true);
    try {
      const response = await fetch("/api/profile-vibe-hidden");
      const payload = (await response.json()) as {
        items?: VibeArchivedItem[];
        films?: Film[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Could not load archived films");
      }
      if (payload.items) {
        setVibeArchivedItems(payload.items);
      } else {
        setVibeArchivedItems(
          (payload.films ?? []).map((film) => ({ film, note: null }))
        );
      }
    } catch (error) {
      showToast(
        "Couldn’t load archived films.",
        error instanceof Error ? error.message : "Please try again.",
        "error"
      );
    } finally {
      setVibeArchiveLoading(false);
    }
  }, [vibeArchiveEnabled, showToast]);

  useEffect(() => {
    if (!vibeArchiveEnabled) return;
    void loadVibeArchive();
  }, [vibeArchiveEnabled, loadVibeArchive]);

  const hiddenFilmIds = useMemo(
    () => new Set(vibeArchivedItems.map((item) => item.film.id)),
    [vibeArchivedItems]
  );

  const handleVibeHide = useCallback(
    (filmId: string, note: string | null) => {
      setVibeState((prev) => ({
        ...prev,
        films: prev.films.filter((film) => film.id !== filmId),
      }));
      setSearchState((prev) => ({
        ...prev,
        films: prev.films.filter((film) => film.id !== filmId),
      }));
      setVibeArchivedItems((prev) => {
        if (prev.some((item) => item.film.id === filmId)) {
          return prev.map((item) =>
            item.film.id === filmId ? { ...item, note } : item
          );
        }
        const hidden =
          vibeState.films.find((film) => film.id === filmId) ??
          searchState.films.find((film) => film.id === filmId) ??
          films.find((film) => film.id === filmId) ??
          freshTastePicks.find((film) => film.id === filmId);
        return hidden ? [{ film: hidden, note }, ...prev] : prev;
      });
    },
    [vibeState.films, searchState.films, films, freshTastePicks]
  );

  const handleVibeRestore = useCallback(
    async (filmId: string) => {
      try {
        const response = await fetch("/api/profile-vibe-hidden", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filmId, hidden: false }),
        });
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!response.ok) {
          throw new Error(payload?.error ?? "Could not restore film");
        }
        setVibeArchivedItems((prev) =>
          prev.filter((item) => item.film.id !== filmId)
        );
        showToast("Restored to catalog.", "");
      } catch (error) {
        showToast(
          "Couldn’t restore this film.",
          error instanceof Error ? error.message : "Please try again.",
          "error"
        );
      }
    },
    [showToast]
  );

  const ratingOnboardingFilmIds = useMemo(() => {
    if (interaction?.ratingOnboardingFilmIds) {
      return interaction.ratingOnboardingFilmIds;
    }
    return films.map((film) => film.id);
  }, [films, interaction?.ratingOnboardingFilmIds]);

  const { getHintForIndex, onDismissRatingOnboarding } = useRatingOnboarding(
    interaction?.filmRatings,
    {
      enabled: Boolean(interaction),
      ratingsReady: interaction?.ratingsReady ?? true,
      mediaType,
      scopeFilmIds: ratingOnboardingFilmIds,
    }
  );

  useEffect(() => {
    setPage(1);
  }, [availableQuickFilters, activeQuickFilter]);

  const awardWinningFilmIdSet = useMemo(
    () => new Set(awardWinningFilmIds),
    [awardWinningFilmIds]
  );

  const catalogFilms = useMemo(
    () => films.filter((film) => !hiddenFilmIds.has(film.id)),
    [films, hiddenFilmIds]
  );

  const visibleFreshTastePicks = useMemo(
    () => freshTastePicks.filter((film) => !hiddenFilmIds.has(film.id)),
    [freshTastePicks, hiddenFilmIds]
  );

  const quickFilteredFilms = useMemo(() => {
    const filtered = filterFilmsByQuickFilter(
      catalogFilms,
      resolvedQuickFilter,
      awardWinningFilmIdSet,
      similarDirectorFilmIdSet
    );
    if (resolvedQuickFilter !== "similar-directors") {
      return filtered;
    }
    const catalogOrder = new Map(
      catalogFilms.map((film, index) => [film.id, index])
    );
    return [...filtered].sort(
      (left, right) =>
        (catalogOrder.get(left.id) ?? Number.MAX_SAFE_INTEGER) -
        (catalogOrder.get(right.id) ?? Number.MAX_SAFE_INTEGER)
    );
  }, [
    catalogFilms,
    resolvedQuickFilter,
    awardWinningFilmIdSet,
    similarDirectorFilmIdSet,
  ]);
  
  function handleQuickFilterChange(filter: QuickFilter) {
    onQuickFilterChange(filter);
    setPage(1);
  }

  const handleSearchResultsChange = useCallback(
    (nextState: {
      query: string;
      films: Film[];
      isLoading: boolean;
      isActive: boolean;
      error: string | null;
    }) => {
      setSearchState({ ...nextState, mode: "lookup" });
    },
    []
  );

  const handleVibeResultsChange = useCallback(
    (nextState: {
      query: string;
      films: Film[];
      isLoading: boolean;
      isActive: boolean;
      error: string | null;
      mode: "vibe";
    }) => {
      setVibeState({
        query: nextState.query,
        films: nextState.films,
        isLoading: nextState.isLoading,
        isActive: nextState.isActive,
        error: nextState.error,
      });
    },
    []
  );

  const vibeReady =
    vibeState.isActive &&
    vibeState.query.length >= vibeSearchUiConstants.MIN_QUERY_LENGTH;
  const lookupReady =
    searchState.isActive &&
    searchState.query.length >= filmSearchConstants.MIN_QUERY_LENGTH &&
    !vibeReady;
  const isSearchActive = vibeReady || lookupReady || vibeState.isActive || searchState.isActive;
  const isSearchReady = vibeReady || lookupReady;
  const activeSearch = vibeReady
    ? { ...vibeState, mode: "vibe" as const }
    : { ...searchState, mode: "lookup" as const };

  const loadedCount = quickFilteredFilms.length;
  const totalCount =
    paginationRequiresAuth &&
    typeof catalogTotalCount === "number" &&
    catalogTotalCount > 0
      ? catalogTotalCount
      : loadedCount;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = paginationRequiresAuth
    ? 1
    : Math.min(page, totalPages);

  const filmRatings = interaction?.filmRatings;
  const authPendingFilmId = interaction?.authPendingFilmId ?? null;

  const visibleFilms = useMemo(() => {
    const excludeHidden = (list: Film[]) =>
      list.filter((film) => !hiddenFilmIds.has(film.id));

    const excludeRated = (list: Film[]) => {
      if (!filmRatings) {
        return list;
      }

      return list.filter(
        (film) =>
          typeof filmRatings[film.id] !== "number" ||
          film.id === authPendingFilmId
      );
    };

    if (isSearchActive && isSearchReady) {
      return excludeRated(excludeHidden(activeSearch.films));
    }

    const start = paginationRequiresAuth ? 0 : (currentPage - 1) * pageSize;
    return quickFilteredFilms.slice(start, start + pageSize);
  }, [
    quickFilteredFilms,
    currentPage,
    pageSize,
    paginationRequiresAuth,
    isSearchActive,
    isSearchReady,
    activeSearch.films,
    filmRatings,
    authPendingFilmId,
    hiddenFilmIds,
  ]);

  const isShowingSearchResults = isSearchActive && isSearchReady;
  const showFreshTastePicks =
    visibleFreshTastePicks.length > 0 &&
    !resolvedQuickFilter &&
    !isSearchActive &&
    !loadError;
  const isTasteSorted =
    rankingMode === "smart" || rankingMode === "smart-cross";
  const isLikeAnchorSorted =
    rankingMode === "like-anchor" && Boolean(likeAnchor);
  const showTasteSortedHeading =
    isTasteSorted &&
    rankingStatus !== "updating" &&
    !isSearchActive &&
    !loadError &&
    (visibleFilms.length > 0 || showFreshTastePicks);
  const showLikeAnchorHeading =
    isLikeAnchorSorted &&
    !isSearchActive &&
    !loadError &&
    visibleFilms.length > 0;

  const searchLoading = activeSearch.isLoading || (vibeReady && vibeState.isLoading);
  const catalogFilmCount =
    !isShowingSearchResults && totalCount > 0 ? (
      <CatalogFilmCount
        count={totalCount}
        updatedShortLabel={catalogUpdatedShortLabel}
      />
    ) : null;
  const heroCountClearance = hero ? "min-[576px]:pt-6" : undefined;

  const searchControls = (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {vibeSearchExpanded ? null : (
        <FilmSearch
          onResultsChange={handleSearchResultsChange}
          isLoading={lookupReady && searchState.isLoading}
        />
      )}
      {vibeSearchEnabled ? (
        <VibeSearch
          onResultsChange={handleVibeResultsChange}
          unlocked={vibeSearchUnlocked}
          onAuthRequired={onVibeSearchAuthRequired}
          onExpandedChange={handleVibeExpandedChange}
        />
      ) : null}
    </div>
  );

  return (
    <>
      {hero ? (
        <CatalogHeroBanner
          title={hero.title}
          subtitle={hero.subtitle}
          topControls={
            showBrowseControls
              ? searchControls
              : guestOnboarding
                ? guestOnboarding
                : undefined
          }
          onKeepSearchUpChange={handleKeepSearchUpChange}
        />
      ) : null}
      <div
        className={`relative ${resolvedQuickFilter ? "mb-3" : "mb-8 sm:mb-10"}`}
      >
        {showBrowseControls ? (
          <>
            {keepSearchUp ? null : searchControls}
            <div
              className={`relative flex min-w-0 flex-wrap items-center gap-1.5 ${
                keepSearchUp ? undefined : "mt-2.5"
              }`}
            >
              <QuickFilters
                activeFilter={activeQuickFilter}
                onFilterChange={handleQuickFilterChange}
                availableFilters={availableQuickFilters}
                availableAwardFestivals={availableAwardFestivals}
              />
              {vibeArchiveEnabled ? (
                <button
                  type="button"
                  data-testid="vibe-archive-toggle"
                  aria-label={
                    vibeArchivedItems.length > 0
                      ? `Archived (${vibeArchivedItems.length})`
                      : "Archived"
                  }
                  aria-pressed={showVibeArchive}
                  title={
                    vibeArchivedItems.length > 0
                      ? `Archived (${vibeArchivedItems.length})`
                      : "Archived"
                  }
                  onClick={() => {
                    const next = !showVibeArchive;
                    setShowVibeArchive(next);
                    if (next) void loadVibeArchive();
                  }}
                  className={`inline-flex h-[27px] w-[27px] items-center justify-center rounded-[14px] border border-[rgba(176,178,198,0.42)] bg-[rgba(255,255,255,0.65)] text-[#6b6c80] backdrop-blur-[14px] transition hover:bg-[rgba(255,255,255,0.8)] hover:text-[#2f3040] ${
                    showVibeArchive
                      ? "border-[rgba(177,169,217,0.5)] bg-[rgba(255,255,255,0.78)] text-[#2f3040]"
                      : ""
                  }`}
                >
                  <ArchiveRestore size={13} strokeWidth={2} aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </>
        ) : guestOnboarding && !keepSearchUp ? (
          <div className="mt-1">{guestOnboarding}</div>
        ) : null}
        {showBrowseControls && vibeArchiveEnabled && showVibeArchive ? (
          <section
            className="mt-3 rounded-xl border border-slate-200 bg-[#fafafc] p-3"
            data-testid="vibe-archive-panel"
          >
            {vibeArchiveLoading ? (
              <p className="text-[13px] text-slate-500">Loading archived…</p>
            ) : vibeArchivedItems.length === 0 ? (
              <p className="text-[13px] text-slate-500">
                No archived films yet. Hide a title from the catalog with the
                archive button on a card.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {vibeArchivedItems.map(({ film, note }) => (
                  <li
                    key={film.id}
                    className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    data-testid="vibe-archive-item"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-slate-900">
                        {film.title}
                        {film.year ? (
                          <span className="font-normal text-slate-500">
                            {" "}
                            ({film.year})
                          </span>
                        ) : null}
                      </p>
                      {note ? (
                        <p
                          className="mt-0.5 text-[12px] leading-snug text-slate-500"
                          data-testid="vibe-archive-note"
                        >
                          {note}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      data-testid="vibe-archive-restore"
                      onClick={() => void handleVibeRestore(film.id)}
                      className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      Restore
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}
        {showBrowseControls && resolvedQuickFilter ? (
          <p
            data-testid="quick-filter-description"
            className="mt-3.5 max-w-xl font-sans text-[14px] font-normal leading-snug tracking-tight text-[#5c5d6e] antialiased [font-synthesis:none]"
          >
            {QUICK_FILTER_DESCRIPTIONS[resolvedQuickFilter]}
          </p>
        ) : null}
      </div>

      {rankingStatus ? (
        <PersonalRankingStatus
          status={rankingStatus}
          profileId={rankingStatusProfileId}
          rankingGeneration={rankingStatusGeneration}
        />
      ) : null}

      {vibeState.isLoading ||
      (filmsPending && !isSearchActive && !vibeState.isActive) ? (
        <div
          className="mb-4 grid gap-3"
          data-testid={
            vibeState.isLoading
              ? "vibe-search-results-loading"
              : "films-loading-skeleton"
          }
          aria-busy="true"
          aria-live="polite"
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
      ) : null}

      {!filmsPending &&
      !vibeState.isLoading &&
      ((activeSearch.error && isShowingSearchResults) ||
        (isShowingSearchResults &&
          !searchLoading &&
          !activeSearch.error &&
          visibleFilms.length > 0) ||
        (lookupReady === false &&
          searchState.isActive &&
          searchState.query.length > 0 &&
          searchState.query.length < filmSearchConstants.MIN_QUERY_LENGTH &&
          !vibeReady)) ? (
        <div className="mb-2.5 min-h-0" aria-live="polite">
          {activeSearch.error && isShowingSearchResults && (
            <p className="text-sm text-red-600" data-testid="film-search-error">
              {activeSearch.error}
            </p>
          )}

          {isShowingSearchResults &&
            !searchLoading &&
            !activeSearch.error &&
            visibleFilms.length > 0 && (
              <p
                className="font-sans text-[13px] font-normal leading-snug tracking-tight text-[#8b8c9e] antialiased [font-synthesis:none]"
                data-testid="film-search-results-count"
              >
                {visibleFilms.length}{" "}
                {visibleFilms.length === 1 ? "film" : "films"} matched “
                {activeSearch.query}”
                {activeSearch.mode === "vibe" ? " by feeling" : ""}.
              </p>
            )}

          {!vibeReady &&
            searchState.isActive &&
            searchState.query.length > 0 &&
            searchState.query.length < filmSearchConstants.MIN_QUERY_LENGTH && (
              <p className="text-sm text-slate-500" data-testid="film-search-hint">
                Type at least {filmSearchConstants.MIN_QUERY_LENGTH} characters to
                search.
              </p>
            )}
        </div>
      ) : null}

      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {loadError}
        </div>
      )}

      {showFreshTastePicks && !filmsPending && !vibeState.isLoading ? (
        <section
          data-testid="fresh-taste-picks"
          className={`mb-10 border-b border-[#e4e2f0] pb-10 ${heroCountClearance ?? ""}`}
          aria-labelledby="fresh-taste-picks-heading"
        >
          <CatalogSectionHeading
            id="fresh-taste-picks-heading"
            title="New for you"
          />
          <CatalogSectionMeta
            description="Recently added titles closest to your taste."
            trailing={catalogFilmCount}
          />
          <div className="grid gap-4">
            {visibleFreshTastePicks.map((film, index) => (
              <FilmEngageTracker
                key={film.id}
                filmId={film.id}
                filmTitle={film.title}
                surface="catalog"
                sourcePath={pathname}
              >
                <FilmCard
                  mode={interaction ? "catalog" : "public"}
                  film={film}
                  stills={getCatalogCardStills(film)}
                  lazyLoadPoster={index >= 1}
                  eagerLoadStills={index === 0}
                  profileId={interaction?.profileId}
                  profileSlug={interaction?.profileSlug}
                  initialRating={interaction?.filmRatings[film.id] ?? null}
                  savedFilmIds={interaction?.savedFilmIds ?? new Set()}
                  onSavedChange={
                    interaction?.onSavedChange ??
                    (() => {
                      /* no-op */
                    })
                  }
                  onRatingChange={
                    interaction?.onRatingChange ??
                    (() => {
                      /* no-op */
                    })
                  }
                  onAuthRequired={interaction?.onAuthRequired}
                  ratingOnboardingHint={getHintForIndex(index)}
                  onDismissRatingOnboarding={onDismissRatingOnboarding}
                  onVibeHide={
                    vibeArchiveEnabled ? handleVibeHide : undefined
                  }
                  onSelectLikeAnchor={
                    interaction ? onSelectLikeAnchor : undefined
                  }
                  onPrefetchLikeAnchor={
                    interaction ? onPrefetchLikeAnchor : undefined
                  }
                />
              </FilmEngageTracker>
            ))}
          </div>
        </section>
      ) : null}

      {!filmsPending &&
        !loadError &&
        !searchLoading &&
        !visibleFilms.length &&
        !showFreshTastePicks &&
        !(isSearchActive && !isSearchReady) && (
          <div
            data-testid={
              isShowingSearchResults ? "film-search-empty" : "film-catalog-empty"
            }
            className="rounded-2xl border border-dashed p-8 text-gray-500"
          >
            {isShowingSearchResults
              ? activeSearch.mode === "vibe"
                ? `No films matched “${activeSearch.query}” by feeling. Try a clearer contrast — care vs hard world, magic in the everyday.`
                : `No films matched “${activeSearch.query}”. Try a partial title, director name, year, country, or mood tag.`
              : resolvedQuickFilter
                ? "No films match this filter."
                : "No films in the catalog yet."}
          </div>
        )}

      {(!filmsPending || isShowingSearchResults) && !vibeState.isLoading ? (
      <section
        data-testid={isShowingSearchResults ? "film-search-results" : "film-list"}
        className={!showFreshTastePicks ? heroCountClearance : undefined}
        aria-labelledby={
          showLikeAnchorHeading
            ? "like-anchor-catalog-heading"
            : showTasteSortedHeading
              ? "taste-sorted-catalog-heading"
              : undefined
        }
      >
        {showLikeAnchorHeading && likeAnchor ? (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <CatalogSectionHeading
              id="like-anchor-catalog-heading"
              title={`Movies like ${likeAnchor.title}`}
            />
            {onClearLikeAnchor ? (
              <button
                type="button"
                onClick={onClearLikeAnchor}
                className="inline-flex items-center gap-1 rounded-full border border-[#e4e4ec] bg-white px-2.5 py-1 font-sans text-[12px] font-medium tracking-tight text-[#5c5d6e] antialiased transition hover:border-[#cfcfd8] hover:text-[#2f3040] [font-synthesis:none]"
                data-testid="clear-like-anchor"
                aria-label={`Clear movies like ${likeAnchor.title}`}
              >
                Clear
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
        {showTasteSortedHeading ? (
          <CatalogSectionHeading
            id="taste-sorted-catalog-heading"
            title="Matched to your taste"
          />
        ) : null}
        {!showFreshTastePicks ? (
          <CatalogSectionMeta
            description={
              showLikeAnchorHeading
                ? "The whole catalog, ranked by proximity."
                : showTasteSortedHeading
                  ? "The whole catalog, ranked for you."
                  : undefined
            }
            trailing={catalogFilmCount}
          />
        ) : null}
        <div className="grid gap-4">
          {visibleFilms.map((film, index) => {
            const onboardingIndex = showFreshTastePicks
              ? index + visibleFreshTastePicks.length
              : index;
            return (
              <FilmEngageTracker
                key={film.id}
                filmId={film.id}
                filmTitle={film.title}
                surface="catalog"
                sourcePath={pathname}
              >
                <FilmCard
                  mode={interaction ? "catalog" : "public"}
                  film={film}
                  stills={getCatalogCardStills(film)}
                  lazyLoadPoster={onboardingIndex >= 1}
                  eagerLoadStills={onboardingIndex === 0}
                  profileId={interaction?.profileId}
                  profileSlug={interaction?.profileSlug}
                  initialRating={interaction?.filmRatings[film.id] ?? null}
                  savedFilmIds={interaction?.savedFilmIds ?? new Set()}
                  onSavedChange={
                    interaction?.onSavedChange ??
                    (() => {
                      /* no-op */
                    })
                  }
                  onRatingChange={
                    interaction?.onRatingChange ??
                    (() => {
                      /* no-op */
                    })
                  }
                  onAuthRequired={interaction?.onAuthRequired}
                  ratingOnboardingHint={getHintForIndex(onboardingIndex)}
                  onDismissRatingOnboarding={onDismissRatingOnboarding}
                  onVibeHide={
                    vibeArchiveEnabled ? handleVibeHide : undefined
                  }
                  onSelectLikeAnchor={
                    interaction ? onSelectLikeAnchor : undefined
                  }
                  onPrefetchLikeAnchor={
                    interaction ? onPrefetchLikeAnchor : undefined
                  }
                  similarDirectorReason={
                    resolvedQuickFilter === "similar-directors"
                      ? similarDirectorMatchesByFilmId[film.id] ?? null
                      : null
                  }
                />
              </FilmEngageTracker>
            );
          })}
        </div>
      </section>
      ) : null}

      {!vibeState.isLoading && !isShowingSearchResults && totalCount > 0 && (
        <nav
          aria-label="Catalog pagination"
          className="mt-8 flex items-center justify-center gap-4"
        >
          {currentPage > 1 ? (
            <button
              type="button"
              onClick={() => {
                setPage(currentPage - 1);
                window.scrollTo(0, 0);
              }}
              className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Previous
            </button>
          ) : (
            <span className="rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-400">
              Previous
            </span>
          )}

          <span className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </span>

          {currentPage < totalPages ? (
            <button
              type="button"
              data-testid="catalog-pagination-next"
              onClick={() => {
                if (paginationRequiresAuth) {
                  onPaginationAuthRequired?.();
                  return;
                }
                setPage(currentPage + 1);
                window.scrollTo(0, 0);
              }}
              className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Next
            </button>
          ) : (
            <span className="rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-400">
              Next
            </span>
          )}
        </nav>
      )}
    </>
  );
}
