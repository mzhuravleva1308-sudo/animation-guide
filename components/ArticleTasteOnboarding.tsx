"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import ArticleTasteCta from "@/components/ArticleTasteCta";
import GuestOnboardingPicker from "@/components/GuestOnboardingPicker";
import { captureAnalyticsEvent } from "@/lib/analytics";
import type { AuthModalReason } from "@/lib/auth/auth-modal-copy";
import type { AuthUserSummary } from "@/lib/auth/session";
import { persistFilmRating } from "@/lib/film-profile-mutations";
import { captureGuideClick } from "@/lib/guides/capture-guide-click";
import {
  GUEST_ONBOARDING_FILM_COUNT,
  GUEST_ONBOARDING_LIKE_RATING,
  GUEST_ONBOARDING_MORE_LIKE_COUNT,
  pickGuestOnboardingFilms,
  pickGuestOnboardingMoreLikeAnchorId,
  pickGuestOnboardingMoreLikeFilms,
} from "@/lib/guest-onboarding";
import { fetchGuestOnboardingMoreLikeFilms } from "@/lib/fetch-guest-onboarding-more-like";
import { MEDIA_TYPE } from "@/lib/media-type";
import { storePendingOnboardingRatingsForSession } from "@/lib/pending-onboarding-ratings";
import { startGuestOnboardingScorePrecompute } from "@/lib/start-guest-onboarding-score-precompute";
import { markScrollHomeToTop } from "@/lib/scroll-home-to-top";
import type { Film } from "@/types/film";

type CatalogApiPayload = {
  films?: Film[];
  guestOnboardingFilms?: Film[];
};

type ArticleTasteInlineCopy = {
  heading: string;
  body: string;
  ctaLabel: string;
};

type ArticleTasteOnboardingProps = {
  auth: AuthUserSummary | null;
  guidePath: string;
  modalOpen: boolean;
  autoLikeFilm?: Film | null;
  children: ReactNode;
  onRatingChange: (filmId: string, rating: number | null) => void;
  openAuthModal: (
    restoreFocus?: HTMLElement | null,
    reason?: AuthModalReason
  ) => void;
};

type ArticleTasteCtaPlacement = "inline" | "banner";

type ArticleTasteOnboardingContextValue = {
  canStart: boolean;
  start: (placement: ArticleTasteCtaPlacement) => void;
};

const ArticleTasteOnboardingContext =
  createContext<ArticleTasteOnboardingContextValue | null>(null);

async function fetchAnimationCatalogFilms(): Promise<Film[]> {
  const response = await fetch(`/api/catalog?media=${MEDIA_TYPE.animation}`);
  if (!response.ok) {
    throw new Error(`catalog ${response.status}`);
  }
  const payload = (await response.json()) as CatalogApiPayload;
  if (
    Array.isArray(payload.guestOnboardingFilms) &&
    payload.guestOnboardingFilms.length > 0
  ) {
    return payload.guestOnboardingFilms;
  }
  return payload.films ?? [];
}

export function ArticleTasteOnboardingCta({
  variant = "banner",
  copy,
}: {
  variant?: "banner" | "inline";
  copy?: ArticleTasteInlineCopy;
}) {
  const onboarding = useContext(ArticleTasteOnboardingContext);
  if (!onboarding) {
    return null;
  }

  return (
    <ArticleTasteCta
      variant={variant}
      copy={copy}
      disabled={!onboarding.canStart}
      onGetStarted={() => onboarding.start(variant)}
    />
  );
}

export default function ArticleTasteOnboarding({
  auth,
  guidePath,
  modalOpen,
  autoLikeFilm = null,
  children,
  onRatingChange,
  openAuthModal,
}: ArticleTasteOnboardingProps) {
  const router = useRouter();
  const [catalogFilms, setCatalogFilms] = useState<Film[]>([]);
  const [catalogReady, setCatalogReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [ctaPlacement, setCtaPlacement] =
    useState<ArticleTasteCtaPlacement | null>(null);
  const [likedFilmIds, setLikedFilmIds] = useState<Set<string>>(
    () => new Set()
  );
  const [step, setStep] = useState<"pick" | "recommendations">("pick");
  const [moreLikeFilms, setMoreLikeFilms] = useState<Film[]>([]);
  const [moreLikeTitle, setMoreLikeTitle] = useState<string | null>(null);
  const [moreLikeLoading, setMoreLikeLoading] = useState(false);
  const moreLikeFilmsByAnchorRef = useRef(new Map<string, Film[]>());
  const moreLikePromisesRef = useRef(new Map<string, Promise<Film[]>>());
  const likePrefetchRef = useRef(
    new Map<string, Promise<CatalogApiPayload | null>>()
  );

  const resolvedAutoLikeFilm = useMemo(() => {
    const filmId = autoLikeFilm?.id?.trim() ?? "";
    const title = autoLikeFilm?.title?.trim() ?? "";
    if (!filmId && !title) {
      return null;
    }
    return (
      catalogFilms.find((film) => film.id === filmId) ??
      catalogFilms.find(
        (film) => film.title.trim().toLowerCase() === title.toLowerCase()
      ) ??
      autoLikeFilm
    );
  }, [autoLikeFilm, catalogFilms]);

  const pickerFilms = useMemo(() => {
    const films: Film[] = pickGuestOnboardingFilms(catalogFilms);
    const autoLike = resolvedAutoLikeFilm;
    const autoLikeId = autoLike?.id?.trim() ?? "";
    if (!autoLike || !autoLikeId || films.some((film) => film.id === autoLikeId)) {
      return films;
    }
    return [autoLike, ...films].slice(0, GUEST_ONBOARDING_FILM_COUNT);
  }, [catalogFilms, resolvedAutoLikeFilm]);

  const loadMoreLikeFilms = useCallback((filmId: string | null) => {
    const id = filmId?.trim() ?? "";
    if (!id) {
      return Promise.resolve([] as Film[]);
    }
    const cached = moreLikeFilmsByAnchorRef.current.get(id);
    if (cached) {
      return Promise.resolve(cached);
    }
    const pending = moreLikePromisesRef.current.get(id);
    if (pending) {
      return pending;
    }
    const promise = fetchGuestOnboardingMoreLikeFilms(id).then((films) => {
      moreLikeFilmsByAnchorRef.current.set(id, films);
      moreLikePromisesRef.current.delete(id);
      return films;
    });
    moreLikePromisesRef.current.set(id, promise);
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
      fetch(`/api/catalog?media=${MEDIA_TYPE.animation}&like=${encodeURIComponent(title)}`)
        .then(async (response) => {
          if (!response.ok) {
            likePrefetchRef.current.delete(key);
            return null;
          }
          return (await response.json()) as CatalogApiPayload;
        })
        .catch(() => {
          likePrefetchRef.current.delete(key);
          return null;
        })
    );
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchAnimationCatalogFilms()
      .then((films) => {
        if (!cancelled) {
          setCatalogFilms(films);
          setCatalogReady(true);
        }
      })
      .catch((error) => {
        console.error("[article-taste] catalog load failed", error);
        if (!cancelled) {
          setCatalogReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const persistLikedRatings = useCallback(async () => {
    if (!auth) {
      return storePendingOnboardingRatingsForSession(likedFilmIds);
    }

    const filmIds = [...likedFilmIds];
    if (filmIds.length === 0) {
      return null;
    }

    for (const filmId of filmIds) {
      const { error } = await persistFilmRating({
        filmId,
        rating: GUEST_ONBOARDING_LIKE_RATING,
      });
      if (error) {
        console.error("[article-taste] rating save failed", error.message);
        return null;
      }
      onRatingChange(filmId, GUEST_ONBOARDING_LIKE_RATING);
    }

    return { filmIds };
  }, [auth, likedFilmIds, onRatingChange]);

  const resetFlow = useCallback(() => {
    setOpen(false);
    setStep("pick");
    setMoreLikeLoading(false);
  }, []);

  const start = useCallback((placement: ArticleTasteCtaPlacement) => {
    const autoLikeId = resolvedAutoLikeFilm?.id?.trim() ?? "";
    setCtaPlacement(placement);
    setStep("pick");
    setMoreLikeFilms([]);
    setMoreLikeTitle(null);
    setMoreLikeLoading(false);
    setLikedFilmIds((current) => {
      if (!autoLikeId) {
        return current;
      }
      const next = new Set(current);
      next.add(autoLikeId);
      return next;
    });
    setOpen(true);
    if (autoLikeId) {
      const nextLiked = new Set(likedFilmIds);
      nextLiked.add(autoLikeId);
      void loadMoreLikeFilms(autoLikeId).then((neighborFilms) => {
        const presaved = pickGuestOnboardingMoreLikeFilms(
          neighborFilms,
          nextLiked
        );
        if (
          presaved.length < GUEST_ONBOARDING_MORE_LIKE_COUNT &&
          resolvedAutoLikeFilm?.title
        ) {
          prefetchLikeAnchor(resolvedAutoLikeFilm.title);
        }
      });
    }
    captureGuideClick({
      guidePath,
      target: "taste_cta",
      label: "Discover more of what you love",
      ctaPlacement: placement,
    });
    captureAnalyticsEvent("guest_onboarding_started", {
      source: "article",
      guide_path: guidePath,
      cta_placement: placement,
    });
  }, [
    catalogFilms,
    guidePath,
    likedFilmIds,
    loadMoreLikeFilms,
    prefetchLikeAnchor,
    resolvedAutoLikeFilm,
  ]);

  const contextValue = useMemo(
    () => ({
      canStart: catalogReady && pickerFilms.length > 0,
      start,
    }),
    [catalogReady, pickerFilms.length, start]
  );

  return (
    <ArticleTasteOnboardingContext.Provider value={contextValue}>
      {children}

      <GuestOnboardingPicker
        open={open && !modalOpen}
        films={pickerFilms}
        likedFilmIds={likedFilmIds}
        analyticsSource="article"
        analyticsSourcePath={guidePath}
        analyticsCtaPlacement={ctaPlacement}
        step={step}
        recommendationFilms={moreLikeFilms}
        recommendationAnchorTitle={moreLikeTitle}
        recommendationsLoading={moreLikeLoading}
        onToggleFilm={(filmId) => {
          const liking = !likedFilmIds.has(filmId);
          setLikedFilmIds((current) => {
            const next = new Set(current);
            if (next.has(filmId)) {
              next.delete(filmId);
            } else {
              next.add(filmId);
            }
            return next;
          });
          if (liking) {
            void loadMoreLikeFilms(filmId).then((neighborFilms) => {
              const nextLiked = new Set(likedFilmIds);
              nextLiked.add(filmId);
              const presaved = pickGuestOnboardingMoreLikeFilms(
                neighborFilms,
                nextLiked
              );
              if (presaved.length < GUEST_ONBOARDING_MORE_LIKE_COUNT) {
                const film =
                  catalogFilms.find((entry) => entry.id === filmId) ??
                  pickerFilms.find((entry) => entry.id === filmId);
                if (film?.title) {
                  prefetchLikeAnchor(film.title);
                }
              }
            });
          }
        }}
        onContinue={() => {
          void (async () => {
            const pending = await persistLikedRatings();
            if (!pending) {
              return;
            }
            captureAnalyticsEvent("guest_onboarding_likes_saved", {
              liked_count: pending.filmIds.length,
              source: "article",
              guide_path: guidePath,
              cta_placement: ctaPlacement,
            });
            if (!auth && "id" in pending) {
              startGuestOnboardingScorePrecompute(pending);
            }

            const anchorId = pickGuestOnboardingMoreLikeAnchorId(likedFilmIds);
            const anchorFilm =
              catalogFilms.find((film) => film.id === anchorId) ??
              pickerFilms.find((film) => film.id === anchorId) ??
              null;
            const anchorTitle = anchorFilm?.title?.trim() ?? "";

            setStep("recommendations");
            setMoreLikeTitle(anchorTitle || null);

            const loadedNeighbors = moreLikeFilmsByAnchorRef.current.get(
              anchorId ?? ""
            );
            if (loadedNeighbors) {
              const presaved = pickGuestOnboardingMoreLikeFilms(
                loadedNeighbors,
                likedFilmIds
              );
              if (presaved.length >= GUEST_ONBOARDING_MORE_LIKE_COUNT) {
                setMoreLikeFilms(presaved);
                setMoreLikeLoading(false);
                return;
              }
            }

            setMoreLikeFilms([]);
            setMoreLikeLoading(true);

            const neighborFilms = await loadMoreLikeFilms(anchorId);
            const presaved = pickGuestOnboardingMoreLikeFilms(
              neighborFilms,
              likedFilmIds
            );
            if (presaved.length >= GUEST_ONBOARDING_MORE_LIKE_COUNT) {
              setMoreLikeFilms(presaved);
              setMoreLikeLoading(false);
              return;
            }

            if (!anchorTitle) {
              setMoreLikeLoading(false);
              return;
            }
            prefetchLikeAnchor(anchorTitle);
            const payload =
              (await likePrefetchRef.current.get(anchorTitle.toLowerCase())) ??
              null;
            setMoreLikeFilms(
              pickGuestOnboardingMoreLikeFilms(payload?.films, likedFilmIds)
            );
            setMoreLikeLoading(false);
          })();
        }}
        onMore={() => {
          void (async () => {
            const pending = await persistLikedRatings();
            if (!pending) {
              return;
            }
            if (!auth && "id" in pending) {
              startGuestOnboardingScorePrecompute(pending);
            }
            if (!auth) {
              setOpen(false);
              openAuthModal(null, "onboarding");
              return;
            }

            const anchorTitle = moreLikeTitle?.trim() ?? "";
            const href = anchorTitle
              ? `/?like=${encodeURIComponent(anchorTitle)}`
              : "/";
            markScrollHomeToTop();
            resetFlow();
            router.push(href);
          })();
        }}
        onBack={() => {
          setStep("pick");
          setMoreLikeLoading(false);
        }}
        onClose={resetFlow}
      />
    </ArticleTasteOnboardingContext.Provider>
  );
}
