"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  pickGuestOnboardingPresavedMoreLikeFilms,
} from "@/lib/guest-onboarding";
import { MEDIA_TYPE } from "@/lib/media-type";
import { storePendingOnboardingRatingsForSession } from "@/lib/pending-onboarding-ratings";
import { markScrollHomeToTop } from "@/lib/scroll-home-to-top";
import type { Film } from "@/types/film";

type CatalogApiPayload = {
  films?: Film[];
};

type ArticleTasteOnboardingProps = {
  auth: AuthUserSummary | null;
  guidePath: string;
  modalOpen: boolean;
  autoLikeFilm?: Film | null;
  onRatingChange: (filmId: string, rating: number | null) => void;
  openAuthModal: (
    restoreFocus?: HTMLElement | null,
    reason?: AuthModalReason
  ) => void;
};

async function fetchAnimationCatalogFilms(): Promise<Film[]> {
  const response = await fetch(`/api/catalog?media=${MEDIA_TYPE.animation}`);
  if (!response.ok) {
    throw new Error(`catalog ${response.status}`);
  }
  const payload = (await response.json()) as CatalogApiPayload;
  return payload.films ?? [];
}

export default function ArticleTasteOnboarding({
  auth,
  guidePath,
  modalOpen,
  autoLikeFilm = null,
  onRatingChange,
  openAuthModal,
}: ArticleTasteOnboardingProps) {
  const router = useRouter();
  const [catalogFilms, setCatalogFilms] = useState<Film[]>([]);
  const [catalogReady, setCatalogReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [likedFilmIds, setLikedFilmIds] = useState<Set<string>>(
    () => new Set()
  );
  const [step, setStep] = useState<"pick" | "recommendations">("pick");
  const [moreLikeFilms, setMoreLikeFilms] = useState<Film[]>([]);
  const [moreLikeTitle, setMoreLikeTitle] = useState<string | null>(null);
  const [moreLikeLoading, setMoreLikeLoading] = useState(false);
  const neighborsRef = useRef<Record<string, string[]> | null>(null);
  const neighborsPromiseRef = useRef<Promise<Record<string, string[]>> | null>(
    null
  );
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

  const loadNeighbors = useCallback(() => {
    if (neighborsRef.current) {
      return Promise.resolve(neighborsRef.current);
    }
    if (!neighborsPromiseRef.current) {
      neighborsPromiseRef.current = import(
        "@/lib/guest-onboarding-more-like.json"
      ).then((mod) => {
        const neighbors = (mod.default?.neighbors ?? {}) as Record<
          string,
          string[]
        >;
        neighborsRef.current = neighbors;
        return neighbors;
      });
    }
    return neighborsPromiseRef.current;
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
    void loadNeighbors();
    return () => {
      cancelled = true;
    };
  }, [loadNeighbors]);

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

  return (
    <>
      <ArticleTasteCta
        disabled={!catalogReady || pickerFilms.length === 0}
        onGetStarted={() => {
          const autoLikeId = resolvedAutoLikeFilm?.id?.trim() ?? "";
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
          void loadNeighbors();
          if (autoLikeId) {
            const nextLiked = new Set(likedFilmIds);
            nextLiked.add(autoLikeId);
            void loadNeighbors().then((neighbors) => {
              const presaved = pickGuestOnboardingPresavedMoreLikeFilms(
                catalogFilms,
                autoLikeId,
                nextLiked,
                neighbors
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
          });
          captureAnalyticsEvent("guest_onboarding_started", {
            source: "article",
            guide_path: guidePath,
          });
        }}
      />

      <GuestOnboardingPicker
        open={open && !modalOpen}
        films={pickerFilms}
        likedFilmIds={likedFilmIds}
        analyticsSource="article"
        analyticsSourcePath={guidePath}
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
            void loadNeighbors().then((neighbors) => {
              const nextLiked = new Set(likedFilmIds);
              nextLiked.add(filmId);
              const presaved = pickGuestOnboardingPresavedMoreLikeFilms(
                catalogFilms,
                filmId,
                nextLiked,
                neighbors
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
            });

            const anchorId = pickGuestOnboardingMoreLikeAnchorId(likedFilmIds);
            const anchorFilm =
              catalogFilms.find((film) => film.id === anchorId) ??
              pickerFilms.find((film) => film.id === anchorId) ??
              null;
            const anchorTitle = anchorFilm?.title?.trim() ?? "";

            setStep("recommendations");
            setMoreLikeTitle(anchorTitle || null);

            const loadedNeighbors = neighborsRef.current;
            if (loadedNeighbors) {
              const presaved = pickGuestOnboardingPresavedMoreLikeFilms(
                catalogFilms,
                anchorId,
                likedFilmIds,
                loadedNeighbors
              );
              if (presaved.length >= GUEST_ONBOARDING_MORE_LIKE_COUNT) {
                setMoreLikeFilms(presaved);
                setMoreLikeLoading(false);
                return;
              }
            }

            setMoreLikeFilms([]);
            setMoreLikeLoading(true);

            const neighbors = await loadNeighbors();
            const presaved = pickGuestOnboardingPresavedMoreLikeFilms(
              catalogFilms,
              anchorId,
              likedFilmIds,
              neighbors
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
    </>
  );
}
