import { FilmScore } from "@/lib/profile-film-scoring";
import { Film } from "@/types/film";
import Link from "next/link";
import { normalizeFilmTagList } from "@/lib/film-tags";
import { getFilmTechniquePills } from "@/lib/film-technique";
import { getMaterialFactPills } from "@/lib/film-material-fact";
import { MEDIA_TYPE, normalizeMediaType } from "@/lib/media-type";
import RatingButtons, {
  RatingOnboardingHintChip,
} from "@/components/RatingButtons";
import RatingDetailButton from "@/components/RatingDetailButton";
import WatchlistButton from "@/components/WatchlistButton";
import CatalogLikeAnchorButton from "@/components/CatalogLikeAnchorButton";
import SeenItButton from "@/components/SeenItButton";
import VibeHideButton from "@/components/VibeHideButton";
import { getFilmPosterUrl } from "@/lib/film-poster";
import {
  getFilmCardMood,
  getFilmCardSynopsis,
} from "@/lib/film-card-copy.mjs";
import type { AuthRequiredAction } from "@/lib/auth/auth-modal-copy";
import type { FilmRatingDetail } from "@/lib/rating-detail";
import type { RatingOnboardingHint } from "@/lib/rating-onboarding";
import { FestivalBadgeList } from "@/components/FestivalBadge";
import FilmWatchAvailability from "@/components/FilmWatchAvailability";
import FilmCardStills, {
  type FilmCardStillSource,
} from "@/components/FilmCardStills";
import FilmTrailerButton from "@/components/FilmTrailerButton";
import CopyableFilmTitle from "@/components/CopyableFilmTitle";
import {
  getCatalogCountryGuideLink,
  getCatalogGuideLink,
  listCatalogDirectorCreditParts,
} from "@/lib/guides/catalog-guide-links.mjs";
import { getFilmPrimaryCountry } from "@/lib/film-production-countries.mjs";
import { normalizeWatchAvailability } from "@/lib/film-watch-availability.mjs";
import {
  FOR_ADULTS_LABEL,
  isAnimationForAdults,
} from "@/lib/quick-film-filters.mjs";

type FilmCardBaseProps = {
  film: Film;
  score?: FilmScore | null;
  showDebugScores?: boolean;
  lazyLoadPoster?: boolean;
  /** Eager-load card stills on the first visible catalog card only. */
  eagerLoadStills?: boolean;
  /** Optional curated stills (e.g. guide pages), shown above synopsis. */
  stills?: FilmCardStillSource[];
  /**
   * Trailer open mode. Default is in-page modal; use `external` only when a
   * surface must force a new tab.
   */
  trailerOpenMode?: "modal" | "external";
};

type FilmCardProfileProps = FilmCardBaseProps & {
  mode?: "profile";
  profileId: string;
  profileSlug: string;
  initialRating: number | null;
  savedFilmIds: Set<string>;
  onSavedChange: (film: Film, saved: boolean) => void;
  onRatingChange: (
    filmId: string,
    rating: number | null,
    options?: { skipOrderUpdate?: boolean }
  ) => void;
  ratingOnboardingHint?: RatingOnboardingHint;
  onDismissRatingOnboarding?: () => void;
};

type FilmCardPublicProps = FilmCardBaseProps & {
  mode: "public";
};

type FilmCardCatalogProps = FilmCardBaseProps & {
  mode: "catalog";
  profileId?: string;
  profileSlug?: string;
  initialRating: number | null;
  savedFilmIds: Set<string>;
  onSavedChange: (film: Film, saved: boolean) => void;
  onRatingChange: (
    filmId: string,
    rating: number | null,
    options?: { skipOrderUpdate?: boolean }
  ) => void;
  onAuthRequired?: (action: AuthRequiredAction) => void;
  ratingOnboardingHint?: RatingOnboardingHint;
  onDismissRatingOnboarding?: () => void;
  currentGuidePath?: string;
  /**
   * Catalog browse card on guide pages: left stills, small poster,
   * More like this, while keeping guide path links.
   */
  catalogCardLayout?: boolean;
  /** Hide laurel festival chips (e.g. guide pages that list awards in copy). */
  hideFestivalBadges?: boolean;
  /** Signed-in: hide this title from catalog browse, filters, and search. */
  onVibeHide?: (filmId: string, note: string | null) => void;
  /** Allowlisted Watched: open visual / mood / plot detail scores. */
  showRatingDetail?: boolean;
  ratingDetail?: FilmRatingDetail | null;
  onRatingDetailChange?: (filmId: string, detail: FilmRatingDetail) => void;
  /** In-place catalog “More like this” (avoids full document navigation). */
  onSelectLikeAnchor?: (filmTitle: string) => void;
  onPrefetchLikeAnchor?: (filmTitle: string) => void;
  /** Similar directors filter: liked film and director this card refers to. */
  similarDirectorReason?: {
    likedDirectorName: string;
    likedFilmTitle: string;
  } | null;
};

export type FilmCardProps =
  | FilmCardProfileProps
  | FilmCardPublicProps
  | FilmCardCatalogProps;

export default function FilmCard(props: FilmCardProps) {
  const {
    film,
    score = null,
    showDebugScores = false,
    lazyLoadPoster = false,
    eagerLoadStills = false,
    stills = [],
    trailerOpenMode = "modal",
  } = props;

  const catalogCardLayout =
    props.mode === "catalog" && Boolean(props.catalogCardLayout);
  const similarDirectorReason =
    props.mode === "catalog" ? props.similarDirectorReason ?? null : null;
  const cardStills = stills.slice(0, 3);
  // Catalog browse: left column on desktop; mobile/tablet use the strip.
  // Guide pages opt in via catalogCardLayout.
  const catalogBrowseStills =
    cardStills.length > 0 &&
    (props.mode === "catalog" || props.mode === "public") &&
    (!(props.mode === "catalog" && props.currentGuidePath) ||
      catalogCardLayout)
      ? cardStills.slice(0, 2)
      : [];
  const leftSideStills = catalogBrowseStills;
  const inlineStills =
    catalogBrowseStills.length > 0 ? catalogBrowseStills : cardStills;
  const hasCatalogBrowseStills = catalogBrowseStills.length > 0;
  const moods = normalizeFilmTagList(film.moods);
  const aestheticTags = normalizeFilmTagList(film.aesthetic_tags);
  const narrativeTags = normalizeFilmTagList(film.narrative_tags);
  const posterUrl = getFilmPosterUrl(film);
  const synopsis = getFilmCardSynopsis(film);
  const mood = getFilmCardMood(film);
  const isLiveAction =
    normalizeMediaType(film.media_type, MEDIA_TYPE.animation) ===
    MEDIA_TYPE.liveAction;
  const headerPills = isLiveAction
    ? getMaterialFactPills(film.material_fact)
    : getFilmTechniquePills(film.technique);
  const forAdults = isAnimationForAdults(film);
  const primaryCountry = getFilmPrimaryCountry(film);
  const metadataParts = [
    film.director,
    film.year,
    primaryCountry,
    film.duration_minutes ? `${film.duration_minutes} min` : null,
  ].filter(Boolean);
  const showInteractionControls =
    props.mode === "profile" || props.mode === "catalog";
  const showCatalogLikeAnchor =
    props.mode === "catalog" &&
    (!props.currentGuidePath || catalogCardLayout) &&
    !isLiveAction;
  // Compact card (small poster + circle controls): guide stills, catalog browse, or profile.
  // Guide classic entries without stills keep the wide poster layout.
  const compactPoster =
    cardStills.length > 0 ||
    catalogCardLayout ||
    (showInteractionControls &&
      (props.mode === "profile" ||
        (props.mode === "catalog" && !props.currentGuidePath)));
  // Homepage catalog cards share the hero column; guide cards keep the narrower cap.
  const matchCatalogColumnWidth =
    compactPoster &&
    (props.mode === "public" ||
      (props.mode === "catalog" && !props.currentGuidePath));
  const compactCardWidthClass = matchCatalogColumnWidth
    ? "max-w-none"
    : hasCatalogBrowseStills
      ? "max-w-[44rem] min-[900px]:max-w-[58rem]"
      : "max-w-[44rem]";
  const catalogGuideLink =
    props.mode === "catalog" ? getCatalogGuideLink(film.title) : null;
  const showCatalogGuideLink = Boolean(
    catalogGuideLink &&
      (props.mode !== "catalog" ||
        catalogGuideLink.href !== props.currentGuidePath)
  );
  const currentGuidePath =
    props.mode === "catalog" ? props.currentGuidePath : undefined;
  const directorCreditParts = listCatalogDirectorCreditParts(
    film.director,
    currentGuidePath
  );
  const countryGuideLink = getCatalogCountryGuideLink(
    primaryCountry,
    currentGuidePath
  );
  const showWatchButton = Boolean(
    normalizeWatchAvailability(film.watch_availability)?.offers.length
  );
  const showMediaActions = Boolean(film.trailer_url || showWatchButton);

  const trailerLink = (variant: "overlay" | "inline") =>
    film.trailer_url ? (
      <FilmTrailerButton
        filmId={film.id}
        filmTitle={film.title}
        trailerUrl={film.trailer_url}
        trailerVideoId={film.trailer_video_id}
        variant={variant}
        openMode={trailerOpenMode}
      />
    ) : null;

  const cardBody = (
    <div
      className={
        compactPoster
          ? "flex min-h-0 flex-col pt-2.5"
          : "col-span-2 flex min-h-0 flex-col pt-3 min-[900px]:col-span-1 min-[900px]:col-start-2 min-[900px]:px-5 min-[900px]:pb-5 min-[900px]:pt-2.5"
      }
    >
      {inlineStills.length > 0 ? (
        <FilmCardStills
          title={film.title}
          stills={inlineStills}
          eagerLoad={eagerLoadStills}
          className={[
            showMediaActions || synopsis || mood ? "mb-2.5" : "",
            // Mobile: full-width strip. Tablet: fixed mid size between phone and desktop.
            // Desktop catalog: hidden (left stack takes over).
            hasCatalogBrowseStills
              ? "min-[900px]:hidden min-[640px]:max-[899px]:w-[min(100%,26rem)]"
              : "",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      ) : null}

      {showMediaActions || showCatalogLikeAnchor ? (
        <div
          className={`flex flex-wrap gap-2 ${
            synopsis || mood ? "mb-2.5" : ""
          }`}
        >
          {trailerLink("inline")}
          {showWatchButton ? <FilmWatchAvailability film={film} /> : null}
          {showCatalogLikeAnchor ? (
            <CatalogLikeAnchorButton
              filmTitle={film.title}
              onSelectLike={
                props.mode === "catalog"
                  ? props.onSelectLikeAnchor
                  : undefined
              }
              onPrefetchLike={
                props.mode === "catalog"
                  ? props.onPrefetchLikeAnchor
                  : undefined
              }
            />
          ) : null}
        </div>
      ) : null}

      {(synopsis || mood) && (
        <div className="space-y-2">
          {synopsis && (
            <p className="text-sm leading-6 text-gray-900">{synopsis}</p>
          )}

          {mood && (
            <div className="border-l-2 border-[#ead8c7] pl-4">
              <p className="text-sm italic leading-6 text-[#8a5b2d] [font-style:oblique_7deg]">
                {mood}
              </p>
            </div>
          )}
        </div>
      )}

      {showDebugScores && (
        <div className="mt-4 space-y-3">
          {moods.length ? (
            <div>
              <div className="flex flex-wrap gap-2">
                {moods.map((moodTag) => (
                  <span
                    key={moodTag}
                    className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700"
                  >
                    {moodTag}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {aestheticTags.length ? (
            <div>
              <div className="flex flex-wrap gap-2">
                {aestheticTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-stone-100 px-3 py-1 text-sm text-stone-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {narrativeTags.length ? (
            <div>
              <div className="flex flex-wrap gap-2">
                {narrativeTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-amber-50 px-3 py-1 text-sm text-amber-800"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {film.technique && (
            <div>
              <span className="inline-flex rounded-full bg-gray-50 px-3 py-1 text-sm text-gray-500">
                {film.technique}
              </span>
            </div>
          )}

          {film.material_fact && (
            <div>
              <span className="inline-flex rounded-full bg-stone-50 px-3 py-1 text-sm text-stone-600">
                {film.material_fact}
              </span>
            </div>
          )}
        </div>
      )}

      {showInteractionControls && !compactPoster ? (
        <div className="mt-auto flex flex-col gap-2 pt-4">
          <RatingOnboardingHintChip
            hint={props.ratingOnboardingHint}
            onDismiss={props.onDismissRatingOnboarding}
          />
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 sm:gap-x-6">
            <RatingButtons
              filmId={film.id}
              filmTitle={film.title}
              profileId={props.profileId}
              initialRating={props.initialRating}
              onRatingChange={props.onRatingChange}
              onAuthRequired={
                props.mode === "catalog" ? props.onAuthRequired : undefined
              }
            />
            <div className="flex shrink-0 items-center gap-2">
              {props.mode === "catalog" &&
              props.showRatingDetail &&
              typeof props.initialRating === "number" ? (
                <RatingDetailButton
                  filmId={film.id}
                  filmTitle={film.title}
                  overallRating={props.initialRating}
                  initialDetail={props.ratingDetail ?? null}
                  onDetailChange={props.onRatingDetailChange}
                />
              ) : null}
              <WatchlistButton
                filmId={film.id}
                filmTitle={film.title}
                profileSlug={props.profileSlug}
                profileId={props.profileId}
                isSaved={props.savedFilmIds.has(film.id)}
                onSavedChange={(saved) => props.onSavedChange(film, saved)}
                onAuthRequired={
                  props.mode === "catalog" ? props.onAuthRequired : undefined
                }
              />
              {props.mode === "catalog" && props.onVibeHide ? (
                <VibeHideButton
                  filmId={film.id}
                  filmTitle={film.title}
                  onHidden={props.onVibeHide}
                />
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <article
      data-testid="film-card"
      data-film-id={film.id}
      className={
        compactPoster
          ? hasCatalogBrowseStills
            ? `mr-auto grid w-full ${compactCardWidthClass} grid-cols-1 gap-0 overflow-hidden rounded-2xl border border-stone-300 p-3 min-[900px]:grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)] min-[900px]:gap-x-4 min-[900px]:gap-y-0 min-[900px]:px-5 min-[900px]:py-4`
            : `mr-auto grid w-full ${compactCardWidthClass} grid-cols-1 gap-0 overflow-hidden rounded-2xl border border-stone-300 p-3 min-[900px]:px-5 min-[900px]:py-4`
          : "mx-auto grid w-full max-w-[1520px] grid-cols-[96px_minmax(0,1fr)] gap-x-3 overflow-hidden rounded-2xl border border-stone-300 p-3 min-[900px]:grid-cols-[140px_minmax(0,1fr)] min-[900px]:gap-x-0 min-[900px]:p-0 min-[1100px]:grid-cols-[190px_minmax(0,1fr)]"
      }
    >
      {leftSideStills.length > 0 ? (
        <FilmCardStills
          title={film.title}
          stills={leftSideStills}
          layout="stack"
          eagerLoad={eagerLoadStills}
          className="hidden self-start min-[900px]:grid"
        />
      ) : null}

      {compactPoster ? null : (
        <div
          data-testid="film-poster"
          data-guide-click="poster"
          className="relative aspect-[2/3] w-full self-start overflow-hidden rounded-xl bg-gray-100 min-[900px]:row-span-2 min-[900px]:aspect-auto min-[900px]:h-full min-[900px]:min-h-full min-[900px]:self-stretch min-[900px]:rounded-none min-[900px]:overflow-visible"
        >
          {posterUrl ? (
            <img
              src={posterUrl}
              alt={film.title}
              loading={lazyLoadPoster ? "lazy" : "eager"}
              decoding="async"
              fetchPriority={lazyLoadPoster ? "auto" : "high"}
              className="relative z-10 h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gray-400">
              No image
            </div>
          )}

        </div>
      )}

      <div
        className={
          compactPoster
            ? hasCatalogBrowseStills
              ? "flex min-w-0 flex-col self-start"
              : "min-w-0 self-start"
            : "min-w-0 self-start min-[900px]:px-5 min-[900px]:pt-5"
        }
      >
        <div
          className={
            compactPoster
              ? "flex items-start gap-2.5"
              : "flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3"
          }
        >
          {compactPoster ? (
            <div
              data-testid="film-poster"
              data-guide-click="poster"
              className="relative aspect-[2/3] w-[60px] shrink-0 overflow-hidden rounded-md bg-gray-100"
            >
              {posterUrl ? (
                <img
                  src={posterUrl}
                  alt={film.title}
                  loading={lazyLoadPoster ? "lazy" : "eager"}
                  decoding="async"
                  fetchPriority={lazyLoadPoster ? "auto" : "high"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-[10px] text-gray-400">
                  —
                </div>
              )}
            </div>
          ) : null}

          <div
            className={
              compactPoster
                ? "flex min-w-0 flex-1 flex-col gap-1"
                : "contents"
            }
          >
            <div
              className={
                compactPoster
                  ? "order-2 min-w-0 w-full"
                  : "order-2 min-w-0 w-full sm:order-1 sm:flex-1"
              }
            >
              {headerPills.length > 0 || forAdults ? (
                <div
                  className={
                    compactPoster
                      ? "mb-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5"
                      : "mb-1 flex flex-wrap items-center gap-2"
                  }
                  data-testid={
                    headerPills.length > 0
                      ? isLiveAction
                        ? "film-material-fact-pills"
                        : "film-technique-pills"
                      : undefined
                  }
                >
                  {headerPills.map((pill) => (
                    <span
                      key={pill}
                      data-testid={
                        isLiveAction
                          ? "film-material-fact-pill"
                          : "film-technique-pill"
                      }
                      className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#8a5b2d]"
                    >
                      {pill}
                    </span>
                  ))}
                  {forAdults ? (
                    <span
                      data-testid="film-audience-pill"
                      className="rounded-full bg-[#f0edf8] px-2 py-0.5 text-[10px] font-medium text-[#514388]"
                    >
                      {FOR_ADULTS_LABEL}
                    </span>
                  ) : null}
                </div>
              ) : null}

              <CopyableFilmTitle
                title={film.title}
                className={
                  compactPoster
                    ? "text-base font-medium leading-snug"
                    : "text-xl font-medium"
                }
              />

              {metadataParts.length > 0 ? (
                <p
                  className={
                    compactPoster
                      ? "mt-0.5 text-xs leading-snug text-gray-500"
                      : "mt-1 text-sm text-gray-500"
                  }
                >
                  {metadataParts.map((part, index) => {
                    const isDirectorCredit =
                      Boolean(film.director) && part === film.director;
                    const isPrimaryCountry =
                      Boolean(primaryCountry) && part === primaryCountry;
                    return (
                      <span key={`${String(part)}-${index}`}>
                        {index > 0 ? " · " : null}
                        {isDirectorCredit
                          ? directorCreditParts.map((credit, creditIndex) => (
                              <span key={`${credit.name}-${creditIndex}`}>
                                {creditIndex > 0 ? ", " : null}
                                {credit.href && credit.label ? (
                                  <Link
                                    href={credit.href}
                                    data-testid="film-card-director-guide-link"
                                    data-guide-click="director_guide"
                                    aria-label={credit.label}
                                    className="underline underline-offset-2 transition-colors hover:text-gray-700 focus-visible:text-gray-700"
                                  >
                                    {credit.name}
                                  </Link>
                                ) : (
                                  credit.name
                                )}
                              </span>
                            ))
                          : isPrimaryCountry && countryGuideLink ? (
                              <Link
                                href={countryGuideLink.href}
                                data-testid="film-card-country-guide-link"
                                data-guide-click="country_guide"
                                aria-label={countryGuideLink.label}
                                className="underline underline-offset-2 transition-colors hover:text-gray-700 focus-visible:text-gray-700"
                              >
                                {primaryCountry}
                              </Link>
                            )
                          : part}
                      </span>
                    );
                  })}
                </p>
              ) : null}

              {similarDirectorReason?.likedFilmTitle &&
              similarDirectorReason.likedDirectorName ? (
                <p
                  data-testid="similar-director-reason"
                  className={
                    compactPoster
                      ? "mt-0.5 text-[11px] leading-snug text-[#6b5ea8]"
                      : "mt-1 text-xs text-[#6b5ea8]"
                  }
                >
                  Similar to {similarDirectorReason.likedFilmTitle} ·{" "}
                  {similarDirectorReason.likedDirectorName}
                </p>
              ) : null}

              {showCatalogGuideLink && catalogGuideLink ? (
                <p
                  className={
                    compactPoster
                      ? "mt-0.5 text-[11px] leading-snug text-gray-500"
                      : "mt-1 text-xs text-gray-500"
                  }
                >
                  in{" "}
                  <Link
                    href={catalogGuideLink.href}
                    data-testid="film-card-guide-link"
                    data-guide-click="catalog_guide"
                    className="underline-offset-2 transition-colors hover:text-[#8a5b2d] hover:underline focus-visible:text-[#8a5b2d] focus-visible:underline"
                  >
                    {catalogGuideLink.label}
                  </Link>
                </p>
              ) : null}

              {showDebugScores && score && (
                <div className="mt-2 space-y-0.5 text-xs text-gray-400">
                  <p>total_score: {score.balanced.toFixed(4)}</p>
                  <p>
                    mood_score:{" "}
                    {(score.mood_score ?? score.emotional).toFixed(4)}
                  </p>
                  {score.visual_world_score != null ||
                  score.visual_world != null ? (
                    <p>
                      visual_world_score:{" "}
                      {(
                        score.visual_world_score ??
                        score.visual_world ??
                        0
                      ).toFixed(4)}
                    </p>
                  ) : null}
                  {score.storytelling_score != null ||
                  score.storytelling != null ? (
                    <p>
                      storytelling_score:{" "}
                      {(
                        score.storytelling_score ??
                        score.storytelling ??
                        0
                      ).toFixed(4)}
                    </p>
                  ) : null}
                  <p>Raw material (legacy): {score.material.toFixed(4)}</p>
                </div>
              )}
            </div>

            {props.mode === "catalog" && props.hideFestivalBadges ? null : film
                .festival_badges?.length ? (
              <div
                className={
                  compactPoster
                    ? "order-1 w-full"
                    : "order-1 w-full sm:order-2 sm:-mt-1.5 sm:w-auto sm:shrink-0"
                }
              >
                <FestivalBadgeList badges={film.festival_badges} />
              </div>
            ) : null}

            {film.availability && film.availability !== "unknown" && (
              <span className="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                {film.availability}
              </span>
            )}
          </div>

          {compactPoster && showInteractionControls ? (
            <div className="ml-auto flex shrink-0 items-start gap-1.5 self-start">
              <SeenItButton
                filmId={film.id}
                filmTitle={film.title}
                profileId={props.profileId}
                initialRating={props.initialRating}
                onRatingChange={props.onRatingChange}
                onAuthRequired={
                  props.mode === "catalog" ? props.onAuthRequired : undefined
                }
                ratingOnboardingHint={props.ratingOnboardingHint}
                onDismissRatingOnboarding={props.onDismissRatingOnboarding}
              />
              <WatchlistButton
                filmId={film.id}
                filmTitle={film.title}
                profileSlug={props.profileSlug}
                profileId={props.profileId}
                isSaved={props.savedFilmIds.has(film.id)}
                onSavedChange={(saved) => props.onSavedChange(film, saved)}
                onAuthRequired={
                  props.mode === "catalog" ? props.onAuthRequired : undefined
                }
              />
              {props.mode === "catalog" &&
              props.showRatingDetail &&
              typeof props.initialRating === "number" ? (
                <RatingDetailButton
                  filmId={film.id}
                  filmTitle={film.title}
                  overallRating={props.initialRating}
                  initialDetail={props.ratingDetail ?? null}
                  onDetailChange={props.onRatingDetailChange}
                />
              ) : null}
              {props.mode === "catalog" && props.onVibeHide ? (
                <VibeHideButton
                  filmId={film.id}
                  filmTitle={film.title}
                  onHidden={props.onVibeHide}
                />
              ) : null}
            </div>
          ) : null}
        </div>

        {compactPoster ? cardBody : null}
      </div>

      {compactPoster ? null : cardBody}
    </article>
  );
}
