"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Heart, Search, X } from "lucide-react";
import FilmTrailerButton from "@/components/FilmTrailerButton";
import { captureAnalyticsEvent } from "@/lib/analytics";
import { getFilmPosterUrl } from "@/lib/film-poster";
import { filmSearchConstants } from "@/lib/film-search.mjs";
import { lockBodyScroll } from "@/lib/modal-body-scroll-lock";
import type { Film } from "@/types/film";

type GuestOnboardingPickerProps = {
  open: boolean;
  films: Film[];
  likedFilmIds: Set<string>;
  step?: "pick" | "recommendations";
  recommendationFilms?: Film[];
  recommendationAnchorTitle?: string | null;
  recommendationsLoading?: boolean;
  onToggleFilm: (filmId: string) => void;
  onContinue: () => void;
  onMore: () => void;
  onBack?: () => void;
  onClose: () => void;
  analyticsSource?: "homepage" | "article";
  analyticsSourcePath?: string;
  analyticsCtaPlacement?: "inline" | "banner" | null;
};

type FilmSearchResponse = {
  query: string;
  results: Array<{ film: Film }>;
  count: number;
  message?: string;
  error?: string;
};

const SEARCH_DEBOUNCE_MS = 300;
const SEARCH_RESULT_LIMIT = 24;

function GuestOnboardingPosterButton({
  film,
  liked,
  showTitle,
  fromSearch,
  analyticsSource,
  analyticsSourcePath,
  analyticsCtaPlacement,
  onToggleFilm,
}: {
  film: Film;
  liked: boolean;
  showTitle: boolean;
  fromSearch: boolean;
  analyticsSource?: "homepage" | "article";
  analyticsSourcePath?: string;
  analyticsCtaPlacement?: "inline" | "banner" | null;
  onToggleFilm: (filmId: string) => void;
}) {
  const posterUrl = getFilmPosterUrl(film);

  return (
    <button
      type="button"
      onClick={() => {
        const nextLiked = !liked;
        captureAnalyticsEvent("guest_onboarding_poster_clicked", {
          film_id: film.id,
          film_title: film.title,
          liked: nextLiked,
          source: analyticsSource ?? null,
          source_path: analyticsSourcePath ?? null,
          guide_path:
            analyticsSource === "article" ? analyticsSourcePath ?? null : null,
          cta_placement: analyticsCtaPlacement ?? null,
          from_search: fromSearch,
        });
        onToggleFilm(film.id);
      }}
      aria-pressed={liked}
      aria-label={liked ? `Unlike ${film.title}` : `Like ${film.title}`}
      className={`group relative block w-full overflow-hidden rounded-[14px] bg-[#f3f1f8] text-left outline-none ring-offset-2 transition focus-visible:ring-2 focus-visible:ring-[#6d5bb5] ${
        liked
          ? "ring-2 ring-[#6d5bb5]"
          : "ring-1 ring-[#eceaf4] hover:ring-[#d9d4ea]"
      }`}
      data-testid="guest-onboarding-poster"
      data-film-id={film.id}
      data-film-title={film.title}
      data-liked={liked ? "true" : "false"}
    >
      <span className="block aspect-[2/3] w-full">
        {posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={posterUrl}
            alt=""
            loading="eager"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full items-end p-2 font-sans text-[12px] leading-snug text-[#5c5d6e]">
            {film.title}
          </span>
        )}
      </span>
      {liked ? (
        <span className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#6d5bb5] text-white shadow-sm">
          <Heart
            className="h-3.5 w-3.5"
            fill="currentColor"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </span>
      ) : null}
      {showTitle ? (
        <span className="block truncate px-1.5 py-1.5 font-sans text-[11px] leading-4 text-[#3f4052]">
          {film.title}
        </span>
      ) : null}
    </button>
  );
}

export default function GuestOnboardingPicker({
  open,
  films,
  likedFilmIds,
  step = "pick",
  recommendationFilms = [],
  recommendationAnchorTitle = null,
  recommendationsLoading = false,
  onToggleFilm,
  onContinue,
  onMore,
  onBack,
  onClose,
  analyticsSource,
  analyticsSourcePath,
  analyticsCtaPlacement = null,
}: GuestOnboardingPickerProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const likedCount = likedFilmIds.size;
  const showingRecommendations = step === "recommendations";
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Film[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const trimmedQuery = query.trim();
  const isSearchActive =
    debouncedQuery.trim().length >= filmSearchConstants.MIN_QUERY_LENGTH;
  const visibleFilms = isSearchActive ? searchResults : films;

  useEffect(() => {
    if (!open) {
      setQuery("");
      setDebouncedQuery("");
      setSearchResults([]);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    const unlockBodyScroll = lockBodyScroll(window.scrollY);
    const focusFrame = window.requestAnimationFrame(() => {
      panelRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(focusFrame);
      unlockBodyScroll();
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (
          document.querySelector(
            '[data-testid="trailer-lightbox"][data-open="true"]'
          )
        ) {
          return;
        }
        event.preventDefault();
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timeoutId);
  }, [query]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const activeQuery = debouncedQuery.trim();
    if (activeQuery.length < filmSearchConstants.MIN_QUERY_LENGTH) {
      setSearchResults([]);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    async function runSearch() {
      setSearchLoading(true);
      setSearchError(null);

      try {
        const response = await fetch(
          `/api/search-films?q=${encodeURIComponent(activeQuery)}&limit=${SEARCH_RESULT_LIMIT}`,
          { signal: controller.signal }
        );
        const payload = (await response.json()) as FilmSearchResponse;

        if (!response.ok) {
          throw new Error(payload.error ?? "Search failed");
        }

        if (cancelled) {
          return;
        }

        setSearchResults(
          payload.results
            .map((result) => result.film)
            .filter((film) => Boolean(film?.id))
        );
      } catch (error) {
        if (
          cancelled ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }

        setSearchResults([]);
        setSearchError(
          error instanceof Error ? error.message : "Search failed"
        );
      } finally {
        if (!cancelled) {
          setSearchLoading(false);
        }
      }
    }

    void runSearch();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [debouncedQuery, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6"
      data-testid="guest-onboarding-picker"
    >
      <button
        type="button"
        aria-label="Close film picker"
        className="absolute inset-0 bg-[#1A1B2E]/35"
        onClick={onClose}
        data-testid="guest-onboarding-picker-overlay"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="relative z-10 flex max-h-[min(100dvh-1.5rem,46rem)] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border border-[#e4e2f0] bg-white shadow-[0_18px_50px_rgba(26,27,46,0.16)] outline-none"
        data-testid="guest-onboarding-picker-panel"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#eeeaf6] px-4 py-4 sm:px-6">
          <div className="min-w-0 pr-2">
            <h2
              id={titleId}
              className="font-sans text-[20px] font-semibold leading-snug tracking-tight text-[#1A1B2E]"
            >
              {showingRecommendations
                ? recommendationAnchorTitle
                  ? `Movies like ${recommendationAnchorTitle}`
                  : "More like this"
                : "Which films do you love?"}
            </h2>
            <p
              id={descriptionId}
              className="mt-1 font-sans text-[14px] leading-6 text-[#5c5d6e]"
            >
              {showingRecommendations
                ? "Here are a few films close to the ones you liked."
                : "Tap the posters of the ones you really like, or search the full catalog."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#7a7b90] transition hover:bg-[#f7f6fb] hover:text-[#1A1B2E]"
            aria-label="Close"
            data-testid="guest-onboarding-picker-close"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {showingRecommendations ? null : (
        <div className="border-b border-[#eeeaf6] px-4 py-3 sm:px-6">
          <label className="relative block">
            <span className="sr-only">Search the full animation catalog</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8b8c9e]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search any film in the catalog"
              autoComplete="off"
              className="h-10 w-full rounded-full border border-[#e4e2f0] bg-[#fbfbfe] py-0 pr-10 pl-9 font-sans text-[14px] text-[#1A1B2E] outline-none placeholder:text-[#9a9baf] focus:border-[#cfc8e6] focus:ring-2 focus:ring-[rgba(109,91,181,0.16)] [&::-webkit-search-cancel-button]:hidden"
              data-testid="guest-onboarding-search-input"
            />
            {trimmedQuery ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#7a7b90] hover:bg-[#f3f1f8] hover:text-[#1A1B2E]"
                aria-label="Clear search"
                data-testid="guest-onboarding-search-clear"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </label>
        </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {showingRecommendations ? (
            recommendationsLoading ? (
              <p
                className="py-8 text-center font-sans text-[14px] text-[#7a7b90]"
                data-testid="guest-onboarding-recommendations-status"
              >
                Finding films like the ones you liked…
              </p>
            ) : recommendationFilms.length === 0 ? (
              <p
                className="py-8 text-center font-sans text-[14px] text-[#7a7b90]"
                data-testid="guest-onboarding-recommendations-status"
              >
                More recommendations are waiting after you create an account.
              </p>
            ) : (
              <ul
                className="mx-auto grid max-w-md grid-cols-3 gap-3"
                data-testid="guest-onboarding-recommendations"
              >
                {recommendationFilms.map((film) => {
                  const posterUrl = getFilmPosterUrl(film);
                  return (
                    <li key={film.id}>
                      <figure
                        className="overflow-hidden rounded-[14px] bg-[#f7f6fb] ring-1 ring-[#eceaf4]"
                        data-testid="guest-onboarding-recommendation"
                        data-film-id={film.id}
                        data-film-title={film.title}
                      >
                        <span className="block aspect-[2/3] w-full bg-[#f3f1f8]">
                          {posterUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={posterUrl}
                              alt={film.title}
                              loading="eager"
                              decoding="async"
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </span>
                        {film.trailer_url ? (
                          <FilmTrailerButton
                            filmId={film.id}
                            filmTitle={film.title}
                            trailerUrl={film.trailer_url}
                            trailerVideoId={film.trailer_video_id}
                            analyticsProvider="guest_onboarding_trailer"
                            testId="guest-onboarding-trailer"
                            className="flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 border-t border-[#eceaf4] bg-[#f7f6fb] font-sans text-[12px] font-medium leading-none text-[#3f4052] transition hover:bg-[#f1eff8]"
                          />
                        ) : null}
                      </figure>
                    </li>
                  );
                })}
              </ul>
            )
          ) : isSearchActive && searchLoading ? (
            <p
              className="py-8 text-center font-sans text-[14px] text-[#7a7b90]"
              data-testid="guest-onboarding-search-status"
            >
              Searching the catalog…
            </p>
          ) : isSearchActive && searchError ? (
            <p
              className="py-8 text-center font-sans text-[14px] text-[#7a7b90]"
              data-testid="guest-onboarding-search-status"
            >
              {searchError}
            </p>
          ) : isSearchActive && visibleFilms.length === 0 ? (
            <p
              className="py-8 text-center font-sans text-[14px] text-[#7a7b90]"
              data-testid="guest-onboarding-search-status"
            >
              No films match that search.
            </p>
          ) : (
            <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
              {visibleFilms.map((film) => (
                <li key={film.id}>
                  <GuestOnboardingPosterButton
                    film={film}
                    liked={likedFilmIds.has(film.id)}
                    showTitle={isSearchActive}
                    fromSearch={isSearchActive}
                    analyticsSource={analyticsSource}
                    analyticsSourcePath={analyticsSourcePath}
                    analyticsCtaPlacement={analyticsCtaPlacement}
                    onToggleFilm={onToggleFilm}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#eeeaf6] px-4 py-3 sm:px-6">
          {showingRecommendations ? (
            <>
              {onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  className="text-[13px] font-medium text-[#6d5bb5] transition hover:text-[#6150a8]"
                  data-testid="guest-onboarding-back"
                >
                  Back
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={onMore}
                disabled={recommendationsLoading}
                className="inline-flex h-10 items-center justify-center rounded-full bg-[#6d5bb5] px-5 text-[14px] font-medium text-white transition hover:bg-[#6150a8] disabled:cursor-default disabled:opacity-50"
                data-testid="guest-onboarding-more"
              >
                More
              </button>
            </>
          ) : (
            <>
              <p
                className="text-[13px] text-[#7a7b90]"
                data-testid="guest-onboarding-liked-count"
              >
                {likedCount === 0
                  ? "Like at least one film to continue"
                  : `${likedCount} liked`}
              </p>
              <button
                type="button"
                onClick={onContinue}
                disabled={likedCount === 0 || recommendationsLoading}
                className="inline-flex h-10 items-center justify-center rounded-full bg-[#6d5bb5] px-5 text-[14px] font-medium text-white transition hover:bg-[#6150a8] disabled:cursor-default disabled:opacity-50"
                data-testid="guest-onboarding-continue"
              >
                Continue
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
