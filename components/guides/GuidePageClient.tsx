"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import CatalogFilmCount from "@/components/CatalogFilmCount";
import EmailAuthModal from "@/components/EmailAuthModal";
import FestivalYearSwitcher, {
  type FestivalYearOption,
} from "@/components/festivals/FestivalYearSwitcher";
import GuideDiscoveryHero, {
  type GuideDiscoveryHeroContent,
} from "@/components/guides/GuideDiscoveryHero";
import GuideDiscoveryPromo, {
  type GuideDiscoveryPromoContent,
} from "@/components/guides/GuideDiscoveryPromo";
import {
  GUIDE_DISPLAY_H1_CLASS,
  GUIDE_DISPLAY_H1_COLLAGE_CLASS,
} from "@/components/guides/guide-display-font";
import GuideDocumentAttribution from "@/components/guides/GuideDocumentAttribution";
import GuideEditorialGroups, {
  type GuideEditorialGroup,
} from "@/components/guides/GuideEditorialGroups";
import GuideCareerTimeline, {
  buildCareerTimelineHrefs,
  type GuideCareerTimelineContent,
} from "@/components/guides/GuideCareerTimeline";
import GuideIntroPosterCollage from "@/components/guides/GuideIntroPosterCollage";
import GuideSectionHeader from "@/components/guides/GuideSectionHeader";
import GuideWatchFeedback from "@/components/guides/GuideWatchFeedback";
import QuickFilters, {
  type QuickFilter,
  type QuickFilterOption,
} from "@/components/QuickFilters";
import SiteFooter from "@/components/SiteFooter";
import { listTechniqueFiltersPresentOnFilms } from "@/lib/animation-technique-filters.mjs";
import { getAwardFestivalFiltersForFilms } from "@/lib/award-festival-filters.mjs";
import { getFilmPosterUrl } from "@/lib/film-poster";
import { captureGuideClick } from "@/lib/guides/capture-guide-click";
import {
  filterCatalogFilterGuideGroups,
  isCatalogFilterGuide,
  listAvailableCatalogFilterGuideQuickFilters,
} from "@/lib/guides/catalog-filter-guide.mjs";
import { GUIDES_INDEX_PATH } from "@/lib/guides/public-guide-links.mjs";
import { GUIDE_PROSE_CLASS } from "@/lib/guides/guide-layout.mjs";
import {
  QUICK_FILTER_DESCRIPTIONS,
  isAllowedQuickFilter,
} from "@/lib/quick-film-filters";
import { markScrollHomeToTop } from "@/lib/scroll-home-to-top";
import { useCatalogFilmInteraction } from "@/lib/use-catalog-film-interaction";
import type { AuthUserSummary } from "@/lib/auth/session";
import type { Film } from "@/types/film";

type GuidePortrait = {
  src: string;
  alt: string;
  credit?: string;
  creditHref?: string;
};

type GuideCollageUnderlay = {
  src: string;
  title: string;
};

type GuidePageContent = {
  h1: string;
  intro: string[];
  personalNote: string;
  cta: { href: string; label: string };
  relatedGuides?: { href: string; label: string }[];
  portrait?: GuidePortrait;
  collageUnderlay?: GuideCollageUnderlay;
  collageSize?: "default" | "compact";
  careerTimeline?: GuideCareerTimelineContent;
  hideFilmCardFestivalBadges?: boolean;
  /** Catalog browse FilmCard layout, same as the homepage. */
  useCatalogCards?: boolean;
  discoveryHero?: Omit<GuideDiscoveryHeroContent, "h1">;
  discoveryPromo?: GuideDiscoveryPromoContent;
  catalogFilter?: {
    countries?: string[];
    familyMinAges?: Array<3 | 5 | 7 | 9 | 12 | number>;
    sort?: "year-desc" | "year-asc" | "title";
    groupHeading?: string;
  };
};

type GuidePageClientProps = {
  auth: AuthUserSummary | null;
  groups: GuideEditorialGroup[];
  missingTitles: string[];
  loadError: string | null;
  content: GuidePageContent;
  postAuthPath: string;
  sectionLink?: { href: string; label: string };
  pageTestId?: string;
  anchorFilm?: Film | null;
  yearSwitcher?: { years: FestivalYearOption[]; activeYear: number } | null;
  initialFilmRatings?: Record<string, number>;
  initialSavedFilmIds?: string[];
  initialRatingUpdatedAtMs?: Record<string, number>;
  initialSavedAtMs?: Record<string, number>;
  catalogUpdatedLabel?: string | null;
  awardWinningFilmIds?: string[];
  authorName?: string | null;
  updatedAt?: string | null;
};

const introClassName =
  "font-sans text-[16px] font-normal leading-[1.65] text-[#4a4b5c] antialiased [font-synthesis:none]";
const relatedLinkClassName =
  "text-sm text-[#7a7b90] underline decoration-[#c5c2d6] underline-offset-2 hover:text-[#1A1B2E] hover:decoration-[#1A1B2E]";

export default function GuidePageClient({
  auth: initialAuth,
  groups,
  missingTitles,
  loadError,
  content,
  postAuthPath,
  sectionLink = { href: GUIDES_INDEX_PATH, label: "Guides" },
  pageTestId = "guide-page",
  anchorFilm = null,
  yearSwitcher = null,
  initialFilmRatings,
  initialSavedFilmIds,
  initialRatingUpdatedAtMs,
  initialSavedAtMs,
  catalogUpdatedLabel = null,
  awardWinningFilmIds = [],
  authorName = null,
  updatedAt = null,
}: GuidePageClientProps) {
  const {
    auth,
    profileId,
    profileSlug,
    savedFilmIds,
    filmRatings,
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
    modalLockScrollY,
    modalRestoreFocusElement,
    authTriggerRef,
  } = useCatalogFilmInteraction({
    initialAuth,
    initialFilmRatings,
    initialSavedFilmIds,
    initialRatingUpdatedAtMs,
    initialSavedAtMs,
    postAuthPath,
  });

  const showQuickFilters = isCatalogFilterGuide(content);
  const [activeQuickFilter, setActiveQuickFilter] = useState<QuickFilter>(null);
  const awardWinningFilmIdSet = useMemo(
    () => new Set(awardWinningFilmIds),
    [awardWinningFilmIds]
  );
  const guideCatalogFilms = useMemo(
    () =>
      groups.flatMap((group) =>
        group.items.flatMap((item) =>
          "film" in item && item.film ? [item.film] : []
        )
      ),
    [groups]
  );
  const availableQuickFilters = useMemo(
    () =>
      listAvailableCatalogFilterGuideQuickFilters(
        guideCatalogFilms,
        awardWinningFilmIdSet
      ) as QuickFilterOption[],
    [guideCatalogFilms, awardWinningFilmIdSet]
  );
  const availableAwardFestivals = useMemo(
    () =>
      getAwardFestivalFiltersForFilms(guideCatalogFilms, { presentOnly: true }),
    [guideCatalogFilms]
  );
  const availableTechniques = useMemo(
    () => listTechniqueFiltersPresentOnFilms(guideCatalogFilms),
    [guideCatalogFilms]
  );

  useEffect(() => {
    if (
      activeQuickFilter &&
      !isAllowedQuickFilter(activeQuickFilter, availableQuickFilters)
    ) {
      setActiveQuickFilter(null);
    }
  }, [activeQuickFilter, availableQuickFilters]);

  const visibleGroups = useMemo(() => {
    if (!showQuickFilters || !activeQuickFilter) {
      return groups;
    }
    if (!isAllowedQuickFilter(activeQuickFilter, availableQuickFilters)) {
      return groups;
    }
    return filterCatalogFilterGuideGroups(
      groups,
      activeQuickFilter,
      awardWinningFilmIdSet
    ) as GuideEditorialGroup[];
  }, [
    showQuickFilters,
    activeQuickFilter,
    availableQuickFilters,
    groups,
    awardWinningFilmIdSet,
  ]);
  const visibleFilmCount = useMemo(
    () =>
      visibleGroups.reduce(
        (count, group) =>
          count +
          group.items.filter(
            (item) =>
              !("kind" in item) ||
              item.kind === "catalog" ||
              item.kind === "short"
          ).length,
        0
      ),
    [visibleGroups]
  );

  const showGroups = groups.length > 0 && missingTitles.length === 0;
  const discoveryHero = content.discoveryHero
    ? { ...content.discoveryHero, h1: content.h1 }
    : null;
  const portrait = content.portrait ?? null;
  const collageFilms =
    !discoveryHero && showGroups && anchorFilm
      ? groups.flatMap((group) =>
          group.items.flatMap((item) => {
            if (
              "kind" in item &&
              (item.kind === "short" || item.kind === "prose")
            ) {
              return [];
            }
            const film = "film" in item ? item.film : null;
            if (!film) return [];
            const posterUrl = getFilmPosterUrl(film);
            if (!posterUrl) return [];
            return [{ id: film.id, title: film.title, posterUrl }];
          })
        )
      : [];
  const showCollage = collageFilms.length > 0;
  const collageUnderlayFromPoster =
    showCollage && anchorFilm
      ? (() => {
          const src = getFilmPosterUrl(anchorFilm);
          return src ? { src, title: anchorFilm.title } : null;
        })()
      : null;
  const collageUnderlay =
    showCollage && content.collageUnderlay
      ? content.collageUnderlay
      : collageUnderlayFromPoster;
  const anchorPosterUrl =
    !portrait && !showCollage && anchorFilm
      ? getFilmPosterUrl(anchorFilm)
      : null;
  const introImageUrl = portrait?.src ?? anchorPosterUrl;
  const introImageAlt = portrait?.alt ?? anchorFilm?.title ?? "Flow";
  const page = (
    <main
      className={`mx-auto w-full min-w-0 px-4 py-6 sm:p-8 ${
        discoveryHero ? "max-w-6xl sm:px-10 sm:py-9" : showCollage ? "max-w-6xl" : "max-w-5xl"
      }`}
      data-testid={pageTestId}
      data-ratings-ready={ratingsReady ? "true" : "false"}
    >
      <GuideSectionHeader
        auth={auth}
        authTriggerRef={authTriggerRef}
        openAuthModal={openAuthModal}
      />

      <div
        className={
          discoveryHero
            ? "mt-5 mb-8 sm:mt-6 sm:mb-10"
            : showQuickFilters
              ? "mt-8 mb-4 sm:mt-10 sm:mb-5"
              : showCollage
                ? "mt-10 mb-6 sm:mt-12 sm:mb-7"
                : "mt-10 mb-8 sm:mt-12 sm:mb-10"
        }
      >
        {discoveryHero ? (
          <GuideDiscoveryHero
            content={discoveryHero}
            sectionLink={sectionLink}
            guidePath={postAuthPath}
          />
        ) : showCollage ? (
          <div className="relative flex flex-col items-start gap-4 overflow-visible lg:flex-row lg:gap-5 xl:gap-6">
            <div
              data-testid="guide-intro-copy"
              className="guide-intro-copy relative z-20 min-w-0 w-full shrink-0 bg-white"
            >
              <Link
                href={sectionLink.href}
                data-testid="guide-section-link"
                onClick={() =>
                  captureGuideClick({
                    guidePath: postAuthPath,
                    target: "section_link",
                    href: sectionLink.href,
                    label: sectionLink.label,
                  })
                }
                className="text-sm text-[#7a7b90] transition hover:text-[#2f3040]"
              >
                {sectionLink.label}
              </Link>
              <h1 className={GUIDE_DISPLAY_H1_COLLAGE_CLASS}>{content.h1}</h1>
              {yearSwitcher ? (
                <FestivalYearSwitcher
                  years={yearSwitcher.years}
                  activeYear={yearSwitcher.activeYear}
                  guidePath={postAuthPath}
                />
              ) : null}
              <div className="mt-4 space-y-3">
                {content.intro.map((paragraph) => (
                  <p key={paragraph.slice(0, 24)} className={introClassName}>
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
            <GuideIntroPosterCollage
              films={collageFilms}
              underlay={collageUnderlay}
              size={content.collageSize ?? "default"}
              guidePath={postAuthPath}
            />
          </div>
        ) : (
          <>
            <Link
              href={sectionLink.href}
              data-testid="guide-section-link"
              onClick={() =>
                captureGuideClick({
                  guidePath: postAuthPath,
                  target: "section_link",
                  href: sectionLink.href,
                  label: sectionLink.label,
                })
              }
              className="text-sm text-[#7a7b90] transition hover:text-[#2f3040]"
            >
              {sectionLink.label}
            </Link>
            <h1 className={GUIDE_DISPLAY_H1_CLASS}>{content.h1}</h1>
            {yearSwitcher ? (
              <FestivalYearSwitcher
                years={yearSwitcher.years}
                activeYear={yearSwitcher.activeYear}
                guidePath={postAuthPath}
              />
            ) : null}
            <div
              className={`${showQuickFilters ? "mt-3 space-y-2.5" : "mt-4 space-y-3"} ${GUIDE_PROSE_CLASS}`}
            >
              {introImageUrl ? (
                <img
                  src={introImageUrl}
                  alt={introImageAlt}
                  data-testid={
                    portrait ? "guide-portrait" : "guide-anchor-poster"
                  }
                  width={104}
                  height={156}
                  decoding="async"
                  fetchPriority="high"
                  className="float-left mb-3 mr-5 aspect-[2/3] w-[104px] rounded-xl object-cover object-top"
                />
              ) : null}
              {content.intro.map((paragraph) => (
                <p key={paragraph.slice(0, 24)} className={introClassName}>
                  {paragraph}
                </p>
              ))}
              {introImageUrl ? (
                <div className="clear-both" aria-hidden="true" />
              ) : null}
            </div>
          </>
        )}
        {!discoveryHero && content.careerTimeline ? (
          <GuideCareerTimeline
            content={content.careerTimeline}
            hrefByTitle={buildCareerTimelineHrefs(
              groups,
              content.careerTimeline,
            )}
            guidePath={postAuthPath}
          />
        ) : null}
      </div>

      {loadError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {loadError}
        </div>
      ) : null}

      {!loadError && showGroups && showQuickFilters ? (
        <div
          className={`relative ${activeQuickFilter ? "mb-3" : "mb-4 sm:mb-5"}`}
          data-testid="guide-quick-filters"
        >
          <div className="relative flex min-w-0 flex-wrap items-end justify-between gap-x-3 gap-y-2">
            <div className="relative flex min-w-0 flex-wrap items-center gap-1.5">
              <QuickFilters
                activeFilter={activeQuickFilter}
                onFilterChange={setActiveQuickFilter}
                availableFilters={availableQuickFilters}
                availableAwardFestivals={availableAwardFestivals}
                availableTechniques={availableTechniques}
              />
            </div>
            {visibleFilmCount > 0 ? (
              <CatalogFilmCount count={visibleFilmCount} />
            ) : null}
          </div>
          {activeQuickFilter ? (
            <p
              data-testid="quick-filter-description"
              className="mt-2.5 max-w-xl font-sans text-[14px] font-normal leading-snug tracking-tight text-[#5c5d6e] antialiased [font-synthesis:none]"
            >
              {QUICK_FILTER_DESCRIPTIONS[activeQuickFilter]}
            </p>
          ) : null}
        </div>
      ) : null}

      {!loadError &&
      showGroups &&
      !(showQuickFilters && visibleFilmCount === 0) ? (
        <GuideEditorialGroups
          groups={visibleGroups}
          profileId={profileId}
          profileSlug={profileSlug}
          savedFilmIds={savedFilmIds}
          filmRatings={filmRatings}
          ratingsReady={ratingsReady}
          hideFestivalBadges={Boolean(content.hideFilmCardFestivalBadges)}
          hideSectionIndex={Boolean(discoveryHero) || showQuickFilters}
          useCatalogCards={true}
          onSavedChange={handleSavedChange}
          onRatingChange={handleRatingChange}
          onAuthRequired={auth ? undefined : handleAuthRequired}
          currentGuidePath={postAuthPath}
        />
      ) : null}

      {!loadError && showGroups && showQuickFilters && visibleFilmCount === 0 ? (
        <p
          className="rounded-2xl border border-dashed p-8 text-gray-500"
          data-testid="guide-quick-filter-empty"
        >
          No films matched this filter.
        </p>
      ) : null}

      {!loadError && !showGroups ? (
        <p className="rounded-2xl border border-dashed p-8 text-gray-500">
          This guide is temporarily unavailable.
        </p>
      ) : null}

      {content.discoveryPromo ? (
        <GuideDiscoveryPromo
          content={content.discoveryPromo}
          guidePath={postAuthPath}
        />
      ) : null}

      <div
        className={`${content.discoveryPromo ? "mt-10" : "mt-8"} ${GUIDE_PROSE_CLASS}`}
      >
        {!content.discoveryPromo ? (
          <>
            {content.personalNote.trim() ? (
              <p
                data-testid="guide-personal-note"
                className="font-sans text-[16px] font-normal leading-[1.65] text-[#4a4b5c] antialiased [font-synthesis:none]"
              >
                {content.personalNote}
              </p>
            ) : null}
            <Link
              href={content.cta.href}
              data-testid="guide-cta"
              scroll
              onClick={() => {
                captureGuideClick({
                  guidePath: postAuthPath,
                  target: "cta",
                  href: content.cta.href,
                  label: content.cta.label,
                });
                // Soft-nav into the Suspense catalog can keep the guide's scrollY
                // (or a prior / position) through the short pending shell — land at top.
                markScrollHomeToTop();
                window.scrollTo(0, 0);
              }}
              className="mt-5 inline-flex rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              {content.cta.label}
            </Link>
          </>
        ) : null}
        <GuideWatchFeedback guidePath={postAuthPath} />
        <div className="mt-8" data-testid="guide-related">
          <p className="font-sans text-[15px] font-medium leading-[1.65] text-[#1A1B2E] antialiased [font-synthesis:none]">
            More guides
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            <Link
              href={GUIDES_INDEX_PATH}
              data-testid="guide-related-index"
              onClick={() =>
                captureGuideClick({
                  guidePath: postAuthPath,
                  target: "related_index",
                  href: GUIDES_INDEX_PATH,
                  label: "Guides to Animated Films",
                })
              }
              className={relatedLinkClassName}
            >
              Guides to Animated Films
            </Link>
            {content.relatedGuides?.map((guide) => (
              <Link
                key={guide.href}
                href={guide.href}
                data-testid="guide-related-link"
                onClick={() =>
                  captureGuideClick({
                    guidePath: postAuthPath,
                    target: "related_guide",
                    href: guide.href,
                    label: guide.label,
                  })
                }
                className={relatedLinkClassName}
              >
                {guide.label}
              </Link>
            ))}
          </div>
        </div>
        {authorName || updatedAt ? (
          <GuideDocumentAttribution
            authorName={authorName}
            updatedAt={updatedAt}
          />
        ) : null}
      </div>

      <SiteFooter catalogUpdatedLabel={catalogUpdatedLabel} />

      <EmailAuthModal
        open={modalOpen}
        onClose={handleModalClose}
        postAuthPath={postAuthPath}
        reason={authModalReason}
        filmTitle={authModalFilmTitle}
        rating={authModalRating}
        lockScrollY={modalLockScrollY}
        restoreFocusElement={modalRestoreFocusElement}
      />
    </main>
  );

  if (!discoveryHero) {
    return page;
  }

  return <div className="min-h-full bg-[#f7f2ea]">{page}</div>;
}
