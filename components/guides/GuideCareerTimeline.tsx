"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "@/components/guides/GuideCareerTimeline.module.css";
import { guideShortFilmAnchorId } from "@/components/guides/GuideShortFilmRow";
import type { GuideEditorialGroup } from "@/components/guides/GuideEditorialGroups";
import { captureGuideClick } from "@/lib/guides/capture-guide-click";
import {
  resolveCareerTimelineLayout,
  type CareerTimelineLayoutId,
  type GenericCareerTimelineInput,
} from "@/components/guides/guide-career-timeline-layouts";

const PURPLE = "#780ab5";
const GREEN = "#118718";
const INK = "#2b194f";
const PREPRODUCTION = "#e5dcf2";
const PRODUCTION = "#8863c0";
const COMPACT_MAX = 900;
const PHASE_BAR_H = 31;

/** Duration chip: pill on the left, flat on the right so it meets the stem. */
function leftRoundedFlatRightPath(
  x: number,
  y: number,
  width: number,
  height: number,
  radius = height / 2,
) {
  const r = Math.min(radius, height / 2, width);
  return [
    `M${x + r} ${y}`,
    `H${x + width}`,
    `V${y + height}`,
    `H${x + r}`,
    `Q${x} ${y + height} ${x} ${y + height - r}`,
    `V${y + r}`,
    `Q${x} ${y} ${x + r} ${y}`,
    "Z",
  ].join(" ");
}

function buildFeatureStemPath(
  layout: { x: number; width: number; anchor: number; base: number },
  rounded: boolean,
) {
  const topX = layout.x + layout.width / 2;
  const axisY = 530;
  if (!rounded || Math.abs(topX - layout.anchor) < 2) {
    return `M${topX} ${layout.base}V${axisY}`;
  }

  const turnY = Math.min(axisY - 12, Math.max(layout.base + 26, axisY - 36));
  const maxRadius = Math.min(16, (turnY - layout.base) / 2);
  const radius = Math.max(6, maxRadius);
  const direction = topX < layout.anchor ? 1 : -1;
  const startCornerX = topX + direction * radius;
  const endCornerX = layout.anchor - direction * radius;

  return [
    `M${topX} ${layout.base}`,
    `V${turnY - radius}`,
    `Q${topX} ${turnY} ${startCornerX} ${turnY}`,
    `H${endCornerX}`,
    `Q${layout.anchor} ${turnY} ${layout.anchor} ${turnY + radius}`,
    `V${axisY}`,
  ].join("");
}

const ICONS: Record<string, string> = {
  megaphone: "M4 13h6l15-7v18l-15-6H4z M8 18l3 8h4l-3-7 M28 11l3-2 M28 16h4",
  tv: "M5 10h22v17H5z M10 3l6 7 6-7 M23 15v2m0 3v2",
  heart: "M16 28 5 17C-1 8 10 3 16 11c6-8 17-3 11 6z",
  music:
    "M10 24V8l16-4v16 M10 13l16-4 M10 24a4 3 0 1 1-8 0 4 3 0 1 1 8 0 M26 20a4 3 0 1 1-8 0 4 3 0 1 1 8 0",
  camera:
    "M4 15h18v13H4z M22 19l7-4v12l-7-4z M12 9a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M22 9a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  sparkle:
    "M18 5l2 7 7 2-7 2-2 7-2-7-7-2 7-2z M7 18l1 4 4 1-4 1-1 4-1-4-4-1 4-1z",
};

export type GuideCareerTimelineFeature = {
  year: number;
  title: string;
  /** Exact article/catalog title when it differs from the plaque label. */
  articleTitle?: string;
  countries?: string;
  duration?: string;
  /** Optional horizontal nudge for generic desktop layout, in SVG px. */
  xOffset?: number;
  /** Optional desktop height increase for this feature card, in SVG px. */
  baseOffset?: number;
  /** Year the feature work began, used for a generic timeline phase bar. */
  started?: number;
  /** Year production began, used to split a generic phase bar. */
  productionYear?: number;
  image: string;
};

export type GuideCareerTimelineOther = {
  year: number;
  end?: number;
  title: string;
  /** Optional horizontal nudge for generic desktop layout, in SVG px. */
  xOffset?: number;
  /** Exact article short/catalog title when it differs from the plaque label. */
  articleTitle?: string;
  /** In-page hash when the plaque links to a section, not a film row. */
  href?: string;
  subtitle?: string;
  dates?: string;
  icon: string;
  type?: string;
};

function phoneOtherHeading(item: GuideCareerTimelineOther) {
  if (item.title === "Commercials") {
    return item.subtitle ?? item.title;
  }
  if (item.subtitle) {
    return (
      <>
        {item.title} — <em>{item.subtitle}</em>
      </>
    );
  }
  const parts = item.title.split(" — ");
  if (parts.length === 2) {
    return (
      <>
        {parts[0]} — <em>{parts[1]}</em>
      </>
    );
  }
  return item.title;
}

export type GuideCareerTimelineContent = {
  heading?: string;
  layout?: CareerTimelineLayoutId;
  featuredShort?: {
    title: string;
    imageSrc: string;
    imageObjectPosition?: string;
  };
  /** @deprecated Prefer the programmatic reference layout. */
  imageSrc?: string;
  imageAlt?: string;
  masthead?: {
    eyebrow: string;
    titleLines: string[];
    dek: string;
  };
  ticks?: number[];
  features?: GuideCareerTimelineFeature[];
  other?: GuideCareerTimelineOther[];
};

function ForeignBox({
  x,
  y,
  width,
  height,
  children,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  children: ReactNode;
}) {
  return (
    <foreignObject x={x} y={y} width={width} height={height}>
      <div style={{ width: "100%", height: "100%" }}>{children}</div>
    </foreignObject>
  );
}

/** Map timeline plaque titles → in-page hash from resolved guide groups. */
export function buildCareerTimelineHrefs(
  groups: GuideEditorialGroup[],
  timeline: GuideCareerTimelineContent,
): Record<string, string> {
  const byArticleTitle = new Map<string, string>();
  for (const group of groups) {
    for (const item of group.items) {
      if (item.kind === "short") {
        byArticleTitle.set(
          item.title,
          `#${guideShortFilmAnchorId(item.title)}`,
        );
      } else if (
        item &&
        typeof item === "object" &&
        "film" in item &&
        item.film?.id &&
        item.film.title
      ) {
        byArticleTitle.set(item.film.title, `#guide-film-${item.film.id}`);
      }
    }
  }

  const hrefs: Record<string, string> = {};
  for (const feature of timeline.features ?? []) {
    const articleTitle = feature.articleTitle ?? feature.title;
    const href = byArticleTitle.get(articleTitle);
    if (href) hrefs[feature.title] = href;
  }
  for (const work of timeline.other ?? []) {
    if (work.href) {
      hrefs[work.title] = work.href;
      continue;
    }
    const articleTitle = work.articleTitle ?? work.title;
    const href = byArticleTitle.get(articleTitle);
    if (href) hrefs[work.title] = href;
  }
  return hrefs;
}

function scrollToHash(hash: string) {
  const id = hash.startsWith("#") ? hash.slice(1) : hash;
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function PlaqueLink({
  href,
  filmTitle,
  guidePath,
  children,
}: {
  href?: string;
  filmTitle?: string;
  guidePath?: string;
  children: ReactNode;
}) {
  if (!href) return <>{children}</>;
  // Use <button> inside foreignObject — <a> + opacity hover reflows/janks the SVG raster.
  return (
    <button
      type="button"
      className={styles.plaqueLink}
      onClick={() => {
        if (guidePath) {
          captureGuideClick({
            guidePath,
            target: "career_timeline",
            href,
            label: filmTitle,
            filmTitle,
          });
        }
        scrollToHash(href);
      }}
    >
      {children}
    </button>
  );
}

/**
 * Editorial career timeline under a guide intro.
 * Layout coordinates match the Sylvain Chomet reference artwork (1755 × 896).
 */
export default function GuideCareerTimeline({
  content,
  hrefByTitle = {},
  guidePath = "",
}: {
  content: GuideCareerTimelineContent;
  hrefByTitle?: Record<string, string>;
  guidePath?: string;
  posterByTitle?: Record<string, string | null | undefined>;
}) {
  const features = content.features ?? [];
  const other = content.other ?? [];
  const ticks = content.ticks ?? [];
  const masthead = content.masthead;
  const timelineLayout = resolveCareerTimelineLayout(content.layout, {
    ticks: content.ticks,
    features: content.features,
    other: content.other,
    featuredShort: content.featuredShort,
    masthead: content.masthead,
  } satisfies GenericCareerTimelineInput);
  const featureYears = new Set(features.map((item) => item.year));
  const otherYears = new Set([
    ...other.flatMap((item) => (item.end ? [item.year, item.end] : [item.year])),
    ...(timelineLayout.otherTickYears ?? []),
  ]);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState<number | null>(null);
  /** null until mounted — avoids briefly painting desktop SVG (lavender FO) on phones. */
  const [isPhone, setIsPhone] = useState<boolean | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 600px)");
    const syncPhone = () => setIsPhone(media.matches);
    syncPhone();
    media.addEventListener("change", syncPhone);
    return () => media.removeEventListener("change", syncPhone);
  }, []);

  useEffect(() => {
    if (isPhone !== false) return;
    const node = stageRef.current;
    if (!node) return;
    const update = () => setStageWidth(node.getBoundingClientRect().width);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [isPhone]);

  if (features.length === 0 && other.length === 0 && !content.imageSrc) {
    return null;
  }

  if (content.imageSrc && features.length === 0) {
    return (
      <section
        data-testid="guide-career-timeline"
        aria-label={content.heading ?? "Career timeline"}
        className="mt-8 border-t border-[#e8e7ef] pt-6 sm:mt-9"
      >
        <figure>
          <img
            src={content.imageSrc}
            alt={content.imageAlt ?? "Career filmography timeline"}
            width={1755}
            height={896}
            decoding="async"
            loading="lazy"
            className="h-auto w-full rounded-xl border border-[#ebe9f2] bg-[#faf9f7]"
          />
        </figure>
      </section>
    );
  }

  const compact = stageWidth != null && stageWidth <= COMPACT_MAX;

  if (isPhone == null) {
    return (
      <section
        data-testid="guide-career-timeline"
        aria-label={content.heading ?? "Career timeline"}
        className={`${styles.root} mt-8 border-t border-[#e8e7ef] pt-6 sm:mt-9`}
      />
    );
  }

  return (
    <section
      data-testid="guide-career-timeline"
      aria-label={content.heading ?? "Career timeline"}
      className={`${styles.root} mt-8 border-t border-[#e8e7ef] pt-6 sm:mt-9`}
    >
      {isPhone ? (
      <div className={styles.phone}>
        {masthead ? (
          <header className={styles.phoneHeader}>
            {timelineLayout.phoneHeaderArt ? (
              <img
                className={styles.phoneHeaderArt}
                src={timelineLayout.phoneHeaderArt}
                alt=""
                width={140}
                height={92}
                decoding="async"
              />
            ) : null}
            <p className={styles.phoneKicker}>{masthead.eyebrow}</p>
            <h2 className={styles.phoneTitle}>
              {masthead.titleLines.map((line) => (
                <span key={line}>
                  {line}
                  <br />
                </span>
              ))}
            </h2>
            <div className={styles.phoneRule} aria-hidden="true" />
            <div className={styles.phoneIntro}>
              <p>{masthead.dek}</p>
              <span className={styles.phoneScrollCue}>
                Scroll
                <br />
                through time ↓
              </span>
            </div>
          </header>
        ) : null}

        <div className={styles.phoneLabels} aria-hidden="true">
          <span>{timelineLayout.featuresLabel}</span>
          <i />
          <span>{timelineLayout.otherWorkLabel}</span>
        </div>

        <div
          className={styles.phoneTimeline}
          style={{ height: timelineLayout.phoneTimelineHeight }}
          role="img"
          aria-label={timelineLayout.phoneAria}
        >
          <div className={styles.phoneAxis} aria-hidden="true" />

          {features.map((item, index) => {
            const layout = timelineLayout.phoneFeatures[index];
            const duration = timelineLayout.phaseBars[index];
            if (!layout) return null;
            return (
              <div key={`phone-feature-${item.year}-${item.title}`}>
                <span
                  className={`${styles.phoneYear} ${styles.phoneYearFeature}`}
                  style={{ top: layout.yearTop }}
                >
                  {item.year}
                </span>
                <div
                  className={`${styles.phoneCard} ${styles.phoneCardLeft}`}
                  style={{ top: layout.top }}
                >
                  <div className={styles.phoneFeature}>
                    <img
                      className={styles.phoneFeatureArt}
                      src={item.image}
                      alt=""
                      width={160}
                      height={48}
                      decoding="async"
                      loading="lazy"
                    />
                    <div className={styles.phoneFeatureCopy}>
                      <span className={styles.phoneFeatureDate}>{item.year}</span>
                      <h3 className={styles.phoneFeatureTitle}>{item.title}</h3>
                      {duration?.label ? (
                        <span className={styles.phoneFeatureMeta}>
                          {duration.label}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {other.map((item, index) => {
            const layout = timelineLayout.phoneOther[index];
            if (!layout) return null;
            const yearLabel = item.end ?? item.year;
            const prev = other[index - 1];
            const showYear = !prev || (prev.end ?? prev.year) !== yearLabel;
            return (
              <div key={`phone-other-${item.year}-${item.title}`}>
                {showYear ? (
                  <span
                    className={styles.phoneYear}
                    style={{ top: layout.yearTop }}
                  >
                    {yearLabel}
                  </span>
                ) : null}
                <span
                  className={styles.phoneDot}
                  style={{ top: layout.yearTop }}
                  aria-hidden="true"
                />
                <div
                  className={`${styles.phoneCard} ${styles.phoneCardRight}`}
                  style={{ top: layout.top }}
                >
                  <div
                    className={`${styles.phoneOther}${
                      layout.commercial ? ` ${styles.phoneOtherCommercial}` : ""
                    }`}
                  >
                    <span className={styles.phoneOtherType}>
                      {item.type ?? layout.type}
                    </span>
                    <h3 className={styles.phoneOtherTitle}>
                      {phoneOtherHeading(item)}
                    </h3>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className={styles.phoneLegend} aria-label="Timeline legend">
          <span>
            <i className={`${styles.phoneKey} ${styles.phoneKeyRelease}`} />
            Feature release
          </span>
          <span>
            <i className={`${styles.phoneKey} ${styles.phoneKeyWork}`} />
            {timelineLayout.otherWorkLabel}
          </span>
        </aside>
        <p className={styles.phoneNote}>
          Time is compressed between events so the full career fits into a short
          mobile read.
        </p>
      </div>
      ) : (
      <div className={styles.viewport}>
        <div
          ref={stageRef}
          className={styles.stage}
          data-compact={compact ? "true" : undefined}
        >
          {masthead ? (
            <div className={styles.mastheadLayer}>
              <div className={styles.masthead}>
                <p className={styles.eyebrow}>{masthead.eyebrow}</p>
                <h2 className={styles.title}>
                  {masthead.titleLines.map((line) => (
                    <span key={line}>
                      {line}
                      <br />
                    </span>
                  ))}
                </h2>
                <div className={styles.rule} aria-hidden="true" />
                <p className={styles.dek}>{masthead.dek}</p>
              </div>
            </div>
          ) : null}

          <svg
            viewBox="0 0 1755 896"
            className={styles.reference}
            role="img"
            aria-labelledby={`${timelineLayout.id}-timeline-title`}
          >
            <title id={`${timelineLayout.id}-timeline-title`}>
              {timelineLayout.desktopAria}
            </title>

            {timelineLayout.decoration ? (
              <>
                <defs>
                  <clipPath id={`${timelineLayout.id}-roof-only`}>
                    <polygon points={timelineLayout.decoration.clip} />
                  </clipPath>
                </defs>
                <image
                  href={timelineLayout.decoration.imageSrc}
                  x={timelineLayout.decoration.x}
                  y={timelineLayout.decoration.y}
                  width={timelineLayout.decoration.width}
                  height={timelineLayout.decoration.height}
                  clipPath={`url(#${timelineLayout.id}-roof-only)`}
                />
              </>
            ) : null}

            {features.map((item, index) => {
            const layout = timelineLayout.featureLayout[index];
            if (!layout) return null;
            const stemPath = buildFeatureStemPath(
              layout,
              timelineLayout.id === "generic",
            );
            return (
              <g key={`feature-${item.year}-${item.title}`}>
                <ForeignBox
                  x={layout.x}
                  y={45}
                  width={layout.width}
                  height={layout.base - 45}
                >
                  <PlaqueLink
                    href={hrefByTitle[item.title]}
                    filmTitle={item.title}
                    guidePath={guidePath}
                  >
                    <article className={styles.feature}>
                      <img
                        className={styles.featureImg}
                        src={item.image}
                        alt=""
                        style={{ width: layout.imageWidth }}
                        width={layout.imageWidth}
                        height={180}
                      />
                      <div
                        className={styles.copy}
                        style={{ height: layout.base - 224 }}
                      >
                        <div className={styles.copyYear}>{item.year}</div>
                        <h3 className={styles.copyTitle}>{item.title}</h3>
                        {item.countries ? (
                          <p className={styles.countries}>{item.countries}</p>
                        ) : null}
                        {item.duration ? <p>{item.duration}</p> : null}
                      </div>
                    </article>
                  </PlaqueLink>
                </ForeignBox>
                <path
                  d={stemPath}
                  stroke={PURPLE}
                  fill="none"
                  strokeWidth={2}
                />
              </g>
            );
          })}

          {timelineLayout.phaseBars.map((bar, index) => {
            const darkWidth = bar.width * bar.productionFraction;
            const start = bar.x + bar.width - darkWidth;
            const hasProduction = bar.productionFraction > 0;
            return (
              <g key={`phase-${index}`}>
                <path
                  d={leftRoundedFlatRightPath(
                    bar.x,
                    bar.y,
                    bar.width,
                    PHASE_BAR_H,
                  )}
                  fill={PREPRODUCTION}
                />
                {hasProduction ? (
                  <rect
                    x={start}
                    y={bar.y}
                    width={darkWidth}
                    height={PHASE_BAR_H}
                    fill={PRODUCTION}
                  />
                ) : null}
                {bar.label ? (
                  <text
                    className={styles.phaseLabel}
                    x={
                      hasProduction && timelineLayout.id !== "generic"
                        ? start + darkWidth / 2
                        : bar.x + bar.width / 2
                    }
                    y={bar.y + 22}
                    textAnchor="middle"
                    fill={
                      hasProduction && timelineLayout.id !== "generic"
                        ? "#fff"
                        : PURPLE
                    }
                    fontFamily="Georgia, serif"
                    fontWeight="bold"
                    fontSize={21}
                  >
                    {bar.label}
                  </text>
                ) : null}
              </g>
            );
          })}

          <path d="M59 530.5H1715" stroke={INK} fill="none" strokeWidth={2} />

          {ticks.map((year, index) => {
            const x = timelineLayout.yearMarks[index];
            if (x == null) return null;
            const isFeature = featureYears.has(year);
            const isOther = otherYears.has(year);
            const r = isFeature ? 12 : isOther ? 6 : 4.5;
            const fill = isFeature ? PURPLE : isOther ? GREEN : INK;
            return (
              <g key={`tick-${year}`}>
                <circle cx={x} cy={530.5} r={r} fill={fill} />
                <text
                  className={styles.axisYear}
                  x={x}
                  y={562}
                  textAnchor="middle"
                  fill={INK}
                  fontFamily="Georgia, serif"
                  fontWeight="bold"
                  fontSize={22}
                >
                  {year}
                </text>
              </g>
            );
          })}

          {/* Stems first so plaques (e.g. Simpsons) can cover lines underneath. */}
          {other.map((item, index) => {
            const layout = timelineLayout.workLayout[index];
            if (!layout) return null;
            return (
              <path
                key={`other-stem-${item.year}-${item.title}`}
                className={styles.workStem}
                d={layout.path}
                stroke={GREEN}
                fill="none"
                strokeWidth={2}
              />
            );
          })}
          {timelineLayout.trailingStemDot ? (
            <circle
              className={styles.workStem}
              cx={timelineLayout.trailingStemDot.cx}
              cy={timelineLayout.trailingStemDot.cy}
              r={5.5}
              fill={GREEN}
            />
          ) : null}

          {timelineLayout.yearsPill ? (
            <>
              <path
                className={styles.yearsPill}
                d={leftRoundedFlatRightPath(
                  timelineLayout.yearsPill.x,
                  timelineLayout.yearsPill.y,
                  timelineLayout.yearsPill.width,
                  timelineLayout.yearsPill.height,
                )}
                fill="#e4f1db"
              />
              <text
                className={styles.yearsPillLabel}
                x={
                  timelineLayout.yearsPill.x +
                  timelineLayout.yearsPill.width / 2
                }
                y={609}
                textAnchor="middle"
                fill={GREEN}
                fontFamily="Georgia, serif"
                fontWeight="bold"
                fontSize={24}
              >
                {timelineLayout.yearsPill.label}
              </text>
            </>
          ) : null}

          {other.map((item, index) => {
            const layout = timelineLayout.workLayout[index];
            if (!layout) return null;
            const featuredShort = timelineLayout.featuredShorts.find(
              (entry) =>
                entry.title === (item.articleTitle ?? item.title) ||
                entry.title === item.title
            );
            const isOld = featuredShort != null;
            // On tablet: face/fill gone — pull text up into the empty gap under the axis.
            const lift = isOld && compact ? 48 : 0;
            return (
              <ForeignBox
                key={`other-plaque-${item.year}-${item.title}`}
                x={layout.x}
                y={layout.y - lift}
                width={layout.width}
                height={layout.height}
              >
                <PlaqueLink
                  href={hrefByTitle[item.title]}
                  filmTitle={item.title}
                  guidePath={guidePath}
                >
                  <article
                    className={`${styles.work}${isOld ? ` ${styles.workOld}` : ""}`}
                  >
                    {featuredShort ? (
                      <img
                        className={styles.workOldImg}
                        src={featuredShort.imageSrc}
                        alt=""
                        style={
                          featuredShort.imageObjectPosition
                            ? { objectPosition: featuredShort.imageObjectPosition }
                            : undefined
                        }
                        width={100}
                        height={84}
                      />
                    ) : (
                      <svg
                        className={styles.icon}
                        viewBox="0 0 32 32"
                        aria-hidden="true"
                      >
                        <path
                          d={ICONS[item.icon] ?? ICONS.sparkle}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.3}
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                    <div>
                      <p>{item.end ?? item.year}</p>
                      <h3 className={styles.workTitle}>{item.title}</h3>
                      {!isOld && item.subtitle ? (
                        <p>
                          <em>— {item.subtitle}</em>
                        </p>
                      ) : null}
                    </div>
                  </article>
                </PlaqueLink>
              </ForeignBox>
            );
          })}

          {timelineLayout.showDevelopmentLegend ? (
            <>
              <rect x={576} y={820} width={59} height={19} rx={9.5} fill={PREPRODUCTION} />
              <rect x={850} y={820} width={56} height={19} rx={9.5} fill={PRODUCTION} />
            </>
          ) : null}
          <circle
            cx={timelineLayout.showDevelopmentLegend ? 1070 : 620}
            cy={829.5}
            r={12}
            fill={PURPLE}
          />
          <circle
            cx={timelineLayout.showDevelopmentLegend ? 1289 : 920}
            cy={829.5}
            r={10.5}
            fill={GREEN}
          />
          {(timelineLayout.showDevelopmentLegend
            ? ([
                [648, "Project development"],
                [917, "Production"],
                [1096, "Feature release"],
                [1311, "Other work (short, commercial, collaboration)"],
              ] as const)
            : ([
                [646, "Feature release"],
                [946, "Short films"],
              ] as const)
          ).map(([x, label]) => (
            <text
              key={label}
              className={styles.legendLabel}
              x={x}
              y={835}
              fill={INK}
              fontFamily="Georgia, serif"
              fontStyle="italic"
              fontSize={20}
            >
              {label}
            </text>
          ))}
          </svg>
        </div>
      </div>
      )}
    </section>
  );
}
