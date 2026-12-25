"use client";

import FilmCard from "@/components/FilmCard";
import FilmEngageTracker from "@/components/FilmEngageTracker";
import GuideGuideCard, {
  type GuideGuideCardItem,
} from "@/components/guides/GuideGuideCard";
import GuideGuidePreview, {
  type GuideGuidePreviewItem,
} from "@/components/guides/GuideGuidePreview";
import GuideProseText from "@/components/guides/GuideProseText";
import GuideShortFilmRow, {
  type GuideShortFilmItem,
} from "@/components/guides/GuideShortFilmRow";
import { GUIDE_DISPLAY_H2_CLASS } from "@/components/guides/guide-display-font";
import { getCatalogFilmStills } from "@/lib/catalog-film-stills.mjs";
import type { FilmCardStillSource } from "@/components/FilmCardStills";
import { GUIDE_PROSE_CLASS } from "@/lib/guides/guide-layout.mjs";
import { useRatingOnboarding } from "@/lib/use-rating-onboarding";
import { MEDIA_TYPE } from "@/lib/media-type";
import type { AuthRequiredAction } from "@/lib/auth/auth-modal-copy";
import { Film } from "@/types/film";
import { Fragment, type ReactNode } from "react";

export type GuideEditorialCatalogItem = {
  kind?: "catalog";
  film: Film;
  note?: string | null;
  awards?: string | null;
  stills?: string[];
};

export type GuideEditorialProseItem = {
  kind: "prose";
  text: string;
};

export type GuideEditorialItem =
  | GuideEditorialCatalogItem
  | GuideShortFilmItem
  | GuideEditorialProseItem
  | GuideGuidePreviewItem
  | GuideGuideCardItem;

export type GuideEditorialGroup = {
  heading: string;
  description?: string;
  items: GuideEditorialItem[];
};

/**
 * Catalog-layout guide cards use catalog stills. Otherwise keep curated stills.
 */
function guideItemStills(
  item: GuideEditorialItem,
  useCatalogCards: boolean
): FilmCardStillSource[] {
  if (
    item.kind === "prose" ||
    item.kind === "guidePreview" ||
    item.kind === "guideCard" ||
    item.kind === "short"
  ) {
    return [];
  }

  if (useCatalogCards) {
    return item.film?.id ? getCatalogFilmStills(item.film.id) : [];
  }

  return (item.stills ?? [])
    .map((src) => String(src ?? "").trim())
    .filter(Boolean)
    .slice(0, 3);
}

type GuideEditorialGroupsProps = {
  groups: GuideEditorialGroup[];
  profileId?: string;
  profileSlug?: string;
  savedFilmIds: Set<string>;
  filmRatings: Record<string, number | null>;
  ratingsReady: boolean;
  hideFestivalBadges?: boolean;
  hideSectionIndex?: boolean;
  /** Catalog browse FilmCard: left stills, compact poster, More like this. */
  useCatalogCards?: boolean;
  onSavedChange: (film: Film, saved: boolean) => void;
  onRatingChange: (
    filmId: string,
    rating: number | null,
    options?: { skipOrderUpdate?: boolean }
  ) => void;
  onAuthRequired?: (action: AuthRequiredAction) => void;
  currentGuidePath?: string;
  /** Insert a node after this 0-based group index. */
  afterGroupIndex?: number | null;
  /** When set, insert after this 0-based item inside `afterGroupIndex`. */
  afterItemIndex?: number | null;
  afterGroup?: ReactNode;
};

function isShortItem(item: GuideEditorialItem): item is GuideShortFilmItem {
  return item.kind === "short";
}

function isProseItem(item: GuideEditorialItem): item is GuideEditorialProseItem {
  return item.kind === "prose";
}

function isGuidePreviewItem(
  item: GuideEditorialItem
): item is GuideGuidePreviewItem {
  return item.kind === "guidePreview";
}

function isGuideCardItem(item: GuideEditorialItem): item is GuideGuideCardItem {
  return item.kind === "guideCard";
}

function sectionIdFromHeading(heading: string) {
  return heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Morning card width: md 1/3, lg 1/4 (`md:grid-cols-3 lg:grid-cols-4`).
 * Five cards keep that size and wrap as left-aligned 3+2.
 */
function guideCardGridClass(count: number) {
  const base =
    "grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4 sm:gap-y-6 lg:gap-x-5";
  if (count >= 5) {
    return `${base} md:grid-cols-6 lg:grid-cols-12`;
  }
  return `${base} md:grid-cols-3 lg:grid-cols-4`;
}

function guideCardCellClass(count: number, index: number) {
  if (count < 5) return undefined;
  // md span-2/6 = 1/3 (3 fill a row). lg span-3/12 = 1/4 morning size,
  // but force a break after 3 so the top row stays 3 (not 4+1).
  if (index === 3) return "md:col-span-2 lg:col-span-3 lg:col-start-1";
  return "md:col-span-2 lg:col-span-3";
}

export default function GuideEditorialGroups({
  groups,
  profileId,
  profileSlug,
  savedFilmIds,
  filmRatings,
  ratingsReady,
  hideFestivalBadges = false,
  hideSectionIndex = false,
  useCatalogCards = false,
  onSavedChange,
  onRatingChange,
  onAuthRequired,
  currentGuidePath,
  afterGroupIndex = null,
  afterItemIndex = null,
  afterGroup = null,
}: GuideEditorialGroupsProps) {
  // Taste unlock is account-wide: do not scope to films on this page only,
  // or logged-in users with an existing profile still see "start shaping…".
  const { getHintForIndex, onDismissRatingOnboarding } = useRatingOnboarding(
    filmRatings,
    {
      enabled: true,
      ratingsReady,
      mediaType: MEDIA_TYPE.animation,
    }
  );

  let cardIndex = 0;

  return (
    <div
      data-testid="film-list"
      className={`grid ${hideSectionIndex ? "gap-10 sm:gap-12" : "gap-16"}`}
    >
      {groups.map((group, groupIndex) => {
        const heading = group.heading?.trim() ?? "";
        const description = group.description?.trim() ?? "";
        const showGroupHeader = Boolean(heading);
        /** @type {ReactNode[]} */
        const rendered: ReactNode[] = [];
        /** @type {GuideGuideCardItem[]} */
        let pendingCards: GuideGuideCardItem[] = [];

        const flushCards = () => {
          if (pendingCards.length === 0) return;
          const batch = pendingCards;
          pendingCards = [];
          rendered.push(
            <div
              key={`guide-cards-${batch.map((card) => card.href).join("-")}`}
              data-testid="guide-guide-card-grid"
              className={guideCardGridClass(batch.length)}
            >
              {batch.map((item, index) => {
                const cellClass = guideCardCellClass(batch.length, index);
                if (!cellClass) {
                  return (
                    <GuideGuideCard
                      key={`guide-card-${item.href}`}
                      item={item}
                      guidePath={currentGuidePath}
                    />
                  );
                }
                return (
                  <div
                    key={`guide-card-${item.href}`}
                    className={cellClass}
                  >
                    <GuideGuideCard
                      item={item}
                      guidePath={currentGuidePath}
                    />
                  </div>
                );
              })}
            </div>
          );
        };

        const insertAfterItem = (itemIndex: number) => {
          if (
            !afterGroup ||
            afterGroupIndex !== groupIndex ||
            afterItemIndex !== itemIndex
          ) {
            return;
          }
          flushCards();
          rendered.push(
            <div key={`after-item-${groupIndex}-${itemIndex}`}>{afterGroup}</div>
          );
        };

        group.items.forEach((item, itemIndex) => {
          if (isGuideCardItem(item)) {
            pendingCards.push(item);
            insertAfterItem(itemIndex);
            return;
          }

          flushCards();

          if (isProseItem(item)) {
            rendered.push(
              <div
                key={`prose-${itemIndex}-${item.text.slice(0, 24)}`}
                data-testid="guide-prose-block"
                className={`space-y-3 ${GUIDE_PROSE_CLASS}`}
              >
                {item.text.split(/\n\n+/).map((paragraph) => (
                  <p
                    key={paragraph.slice(0, 24)}
                    className="font-sans text-[16px] font-normal leading-[1.65] text-[#4a4b5c] antialiased [font-synthesis:none]"
                  >
                    <GuideProseText
                      text={paragraph}
                      guidePath={currentGuidePath}
                    />
                  </p>
                ))}
              </div>
            );
            insertAfterItem(itemIndex);
            return;
          }

          if (isShortItem(item)) {
            rendered.push(
              <GuideShortFilmRow
                key={`${item.title}-${item.year}`}
                item={item}
              />
            );
            insertAfterItem(itemIndex);
            return;
          }

          if (isGuidePreviewItem(item)) {
            rendered.push(
              <GuideGuidePreview
                key={`guide-preview-${item.href}`}
                item={item}
                guidePath={currentGuidePath}
              />
            );
            insertAfterItem(itemIndex);
            return;
          }

          const index = cardIndex;
          cardIndex += 1;
          const stills = guideItemStills(item, useCatalogCards);
          const hideDuplicateFilmHeading =
            Boolean(heading) && item.film.title.trim() === heading;
          const card = (
            <FilmEngageTracker
              filmId={item.film.id}
              filmTitle={item.film.title}
              surface="guide"
              sourcePath={currentGuidePath ?? ""}
            >
              <FilmCard
                mode="catalog"
                film={item.film}
                lazyLoadPoster={index >= 1}
                stills={stills}
                profileId={profileId}
                profileSlug={profileSlug}
                initialRating={filmRatings[item.film.id] ?? null}
                savedFilmIds={savedFilmIds}
                onSavedChange={onSavedChange}
                onRatingChange={onRatingChange}
                onAuthRequired={onAuthRequired}
                currentGuidePath={currentGuidePath}
                catalogCardLayout={useCatalogCards}
                hideFestivalBadges={hideFestivalBadges}
                ratingOnboardingHint={getHintForIndex(index)}
                onDismissRatingOnboarding={onDismissRatingOnboarding}
              />
            </FilmEngageTracker>
          );

          if (!item.note && !item.awards) {
            rendered.push(
              <div
                key={item.film.id}
                id={`guide-film-${item.film.id}`}
                className="scroll-mt-24"
              >
                {card}
              </div>
            );
            insertAfterItem(itemIndex);
            return;
          }

          rendered.push(
            <div
              key={item.film.id}
              id={`guide-film-${item.film.id}`}
              className="grid scroll-mt-24 gap-2.5"
            >
              <div className="grid gap-1.5">
                {hideDuplicateFilmHeading ? null : (
                  <h3
                    data-testid="guide-film-heading"
                    className="font-sans text-[16px] font-medium leading-snug tracking-tight text-[#B1A9D9] antialiased [font-synthesis:none]"
                  >
                    {item.film.title}
                  </h3>
                )}
                {item.note ? (
                  <div
                    data-testid="guide-film-note"
                    className={`space-y-3 ${GUIDE_PROSE_CLASS}`}
                  >
                    {item.note.split(/\n\n+/).map((paragraph) => (
                      <p
                        key={paragraph.slice(0, 24)}
                        className="font-sans text-[16px] font-normal leading-[1.65] text-[#4a4b5c] antialiased [font-synthesis:none]"
                      >
                        <GuideProseText
                          text={paragraph}
                          guidePath={currentGuidePath}
                        />
                      </p>
                    ))}
                  </div>
                ) : null}
                {item.awards ? (
                  <p
                    data-testid="guide-film-awards"
                    className={`flex items-start gap-1.5 text-[14px] leading-[1.5] text-[#8a5b2d] ${GUIDE_PROSE_CLASS}`}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="mt-[0.2em] h-[1em] w-[1em] shrink-0 fill-current"
                    >
                      <path d="M7 3h10v2h2.5a1.5 1.5 0 0 1 1.5 1.5V8a5.5 5.5 0 0 1-4.3 5.36A4.5 4.5 0 0 1 13 16.9V18h3v2H8v-2h3v-1.1a4.5 4.5 0 0 1-3.7-3.54A5.5 5.5 0 0 1 3 8V6.5A1.5 1.5 0 0 1 4.5 5H7V3Zm0 4H5v1a3.5 3.5 0 0 0 2.3 3.28A4.49 4.49 0 0 1 7 10V7Zm10 0v3c0 .78-.16 1.52-.46 2.18A3.5 3.5 0 0 0 19 8V7h-2ZM9 5v5a2.5 2.5 0 0 0 5 0V5H9Z" />
                    </svg>
                    <span>{item.awards}</span>
                  </p>
                ) : null}
              </div>
              {card}
            </div>
          );
          insertAfterItem(itemIndex);
        });

        flushCards();

        return (
          <Fragment key={heading || `group-${groupIndex}`}>
            <section
              id={heading ? sectionIdFromHeading(heading) : undefined}
              className={
                showGroupHeader
                  ? `grid scroll-mt-8 ${hideSectionIndex ? "gap-4" : "gap-6"}`
                  : "grid"
              }
            >
              {showGroupHeader ? (
                <div>
                  {hideSectionIndex ? null : (
                    <p className="mb-2 text-[11px] font-semibold tracking-[0.22em] text-[#B1A9D9]">
                      {String(groupIndex + 1).padStart(2, "0")}
                    </p>
                  )}
                  <h2
                    className={
                      hideSectionIndex
                        ? `${GUIDE_DISPLAY_H2_CLASS} !text-[#1c1916]`
                        : GUIDE_DISPLAY_H2_CLASS
                    }
                  >
                    {heading}
                  </h2>
                  {description ? (
                    <div
                      className={`${hideSectionIndex ? "mt-2 max-w-[58rem] space-y-3" : `mt-3 space-y-3 ${GUIDE_PROSE_CLASS}`}`}
                    >
                      {description.split(/\n\n+/).map((paragraph) => (
                        <p
                          key={paragraph.slice(0, 24)}
                          className="font-sans text-[16px] font-normal leading-[1.65] text-[#4a4b5c] antialiased [font-synthesis:none]"
                        >
                          <GuideProseText
                            text={paragraph}
                            guidePath={currentGuidePath}
                          />
                        </p>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {rendered.length > 0 ? (
                <div className={`grid ${hideSectionIndex ? "gap-5" : "gap-8"}`}>
                  {rendered}
                </div>
              ) : null}
            </section>
            {afterGroup &&
            afterGroupIndex === groupIndex &&
            afterItemIndex == null
              ? afterGroup
              : null}
          </Fragment>
        );
      })}
    </div>
  );
}
