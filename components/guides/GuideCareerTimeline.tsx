"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "@/components/guides/GuideCareerTimeline.module.css";
import { guideShortFilmAnchorId } from "@/components/guides/GuideShortFilmRow";
import type { GuideEditorialGroup } from "@/components/guides/GuideEditorialGroups";
import { captureGuideClick } from "@/lib/guides/capture-guide-click";

const PURPLE = "#780ab5";
const GREEN = "#118718";
const INK = "#2b194f";
const PREPRODUCTION = "#e5dcf2";
const PRODUCTION = "#8863c0";
const IMG = "/guides/sylvain-chomet-movies/timeline";
const COMPACT_MAX = 900;

const YEAR_MARKS = [
  93, 181, 348, 425, 559, 707, 769, 847, 977, 1047, 1152, 1212, 1284, 1387,
  1510, 1589, 1659,
] as const;

const FEATURE_LAYOUT = [
  {
    x: 415,
    width: 363,
    anchor: 707,
    base: 388,
    imageWidth: 345,
  },
  {
    x: 794,
    width: 364,
    anchor: 977,
    base: 348,
    imageWidth: 364,
  },
  {
    x: 1241,
    width: 421,
    anchor: 1589,
    base: 348,
    imageWidth: 401,
  },
] as const;

/** Rooftops sit near the legend baseline. */
const ROOF = {
  x: 0,
  y: 590,
  width: 525,
  height: 271,
  clip: "0,590 115,590 115,670 140,673 188,688 525,688 525,861 0,861",
} as const;

const PHASE_BARS = [
  {
    x: 452,
    y: 428,
    width: 255,
    productionFraction: 0,
    label: "6 years",
  },
  { x: 717, y: 451, width: 260, productionFraction: 4.5 / 7, label: "4.5 years" },
  { x: 1209, y: 449, width: 380, productionFraction: 3 / 8, label: "3 years" },
] as const;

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

/** 1997 tick — release year for Old Lady / ≈10 years chip. */
const YEAR_1997_X = 425;

const YEARS_PILL = {
  x: 142,
  y: 587,
  width: YEAR_1997_X - 142,
  height: 33,
} as const;

const WORK_LAYOUT = [
  {
    // Commercials career start → 1987, above the axis (stem from axis, not below years)
    x: 40,
    y: 390,
    width: 210,
    height: 90,
    path: "M93 530V480",
  },
  {
    // Old Lady: only release-year stem (1997); plaque unmoved
    x: 140,
    y: 636,
    width: 319,
    height: 108,
    path: `M${YEAR_1997_X} 567V636`,
  },
  {
    x: 671,
    y: 615,
    width: 185,
    height: 86,
    path: "M848 567V591Q848 615 822 615",
  },
  {
    // Lake District → 2011: vertical up, smooth bend above Simpsons (y=612)
    x: 850,
    y: 681,
    width: 193,
    height: 84,
    path: "M980 681V640C980 605 1010 595 1047 595V567",
  },
  {
    // Simpsons → 2014 (1152)
    x: 1007,
    y: 612,
    width: 188,
    height: 84,
    path: "M1152 567V590Q1152 612 1144 614",
  },
  {
    x: 1200,
    y: 624,
    width: 142,
    height: 70,
    path: "M1207 567V602Q1207 624 1223 626",
  },
  {
    x: 1379,
    y: 615,
    width: 163,
    height: 108,
    path: "M1514 567V597Q1514 616 1499 618",
  },
  {
    x: 1552,
    y: 634,
    width: 192,
    height: 92,
    path: "M1659 576V635",
  },
] as const;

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

const FEATURE_YEARS = new Set([2003, 2010, 2025]);
const OTHER_YEARS = new Set([
  1987, 1997, 2007, 2011, 2014, 2015, 2017, 2024, 2026,
]);

/**
 * Phone vertical layout — spaced for taller feature cards
 * (year + title + duration), so lavender plaques don’t overlap.
 */
const PHONE_OTHER = [
  { top: 4, yearTop: 12, commercial: true, type: "Commercials" },
  { top: 72, yearTop: 80, commercial: false, type: "Short film" },
  { top: 210, yearTop: 218, commercial: true, type: "Commercial" },
  { top: 350, yearTop: 358, commercial: true, type: "Commercial" },
  { top: 410, yearTop: 418, commercial: false, type: "Collaboration" },
  { top: 468, yearTop: 476, commercial: false, type: "Music video" },
  { top: 526, yearTop: 534, commercial: false, type: "Music video" },
  { top: 660, yearTop: 668, commercial: true, type: "Commercial" },
] as const;

/** yearTop centers the date pill on the card stem (stem at top + 14). */
const PHONE_FEATURES = [
  { top: 118, yearTop: 122 },
  { top: 250, yearTop: 254 },
  { top: 580, yearTop: 584 },
] as const;

const PHONE_TIMELINE_HEIGHT = 700;

export type GuideCareerTimelineFeature = {
  year: number;
  title: string;
  countries?: string;
  duration?: string;
  image: string;
};

export type GuideCareerTimelineOther = {
  year: number;
  end?: number;
  title: string;
  /** Exact article short/catalog title when it differs from the plaque label. */
  articleTitle?: string;
  /** In-page hash when the plaque links to a section, not a film row. */
  href?: string;
  subtitle?: string;
  dates?: string;
  icon: string;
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
    const href = byArticleTitle.get(feature.title);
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
            <img
              className={styles.phoneHeaderArt}
              src={`${IMG}/phone-header-rooftop.png`}
              alt=""
              width={140}
              height={92}
              decoding="async"
            />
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
          <span>Animated features</span>
          <i />
          <span>Other work</span>
        </div>

        <div
          className={styles.phoneTimeline}
          style={{ height: PHONE_TIMELINE_HEIGHT }}
          role="img"
          aria-label="Sylvain Chomet career timeline from 1987 to 2026"
        >
          <div className={styles.phoneAxis} aria-hidden="true" />

          {features.map((item, index) => {
            const layout = PHONE_FEATURES[index];
            const duration = PHASE_BARS[index];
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
            const layout = PHONE_OTHER[index];
            if (!layout) return null;
            const yearLabel = item.end ?? item.year;
            return (
              <div key={`phone-other-${item.year}-${item.title}`}>
                <span
                  className={styles.phoneYear}
                  style={{ top: layout.yearTop }}
                >
                  {yearLabel}
                </span>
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
                    <span className={styles.phoneOtherType}>{layout.type}</span>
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
            Other work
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
            aria-labelledby="chomet-timeline-title"
          >
            <title id="chomet-timeline-title">
              Sylvain Chomet creative career timeline from 1987 to 2026
            </title>

            <defs>
              <clipPath id="chomet-roof-only">
                <polygon points={ROOF.clip} />
              </clipPath>
            </defs>

            <image
              href={`${IMG}/paris-rooftops.png`}
              x={ROOF.x}
              y={ROOF.y}
              width={ROOF.width}
              height={ROOF.height}
              clipPath="url(#chomet-roof-only)"
            />

            {features.map((item, index) => {
            const layout = FEATURE_LAYOUT[index];
            if (!layout) return null;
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
                  d={`M${layout.anchor} ${layout.base}V530`}
                  stroke={PURPLE}
                  fill="none"
                  strokeWidth={2}
                />
              </g>
            );
          })}

          {PHASE_BARS.map((bar, index) => {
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
                      hasProduction
                        ? start + darkWidth / 2
                        : bar.x + bar.width / 2
                    }
                    y={bar.y + 22}
                    textAnchor="middle"
                    fill={hasProduction ? "#fff" : PURPLE}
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
            const x = YEAR_MARKS[index];
            if (x == null) return null;
            const isFeature = FEATURE_YEARS.has(year);
            const isOther = OTHER_YEARS.has(year);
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
            const layout = WORK_LAYOUT[index];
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
          <circle
            className={styles.workStem}
            cx={1659}
            cy={576}
            r={5.5}
            fill={GREEN}
          />

          <path
            className={styles.yearsPill}
            d={leftRoundedFlatRightPath(
              YEARS_PILL.x,
              YEARS_PILL.y,
              YEARS_PILL.width,
              YEARS_PILL.height,
            )}
            fill="#e4f1db"
          />
          <text
            className={styles.yearsPillLabel}
            x={YEARS_PILL.x + YEARS_PILL.width / 2}
            y={609}
            textAnchor="middle"
            fill={GREEN}
            fontFamily="Georgia, serif"
            fontWeight="bold"
            fontSize={24}
          >
            ≈ 10 years
          </text>

          {other.map((item, index) => {
            const layout = WORK_LAYOUT[index];
            if (!layout) return null;
            const isOld =
              (item.articleTitle ?? item.title) ===
              "The Old Lady and the Pigeons";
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
                    {isOld ? (
                      <img
                        className={styles.workOldImg}
                        src={`${IMG}/old-lady-face.png`}
                        alt=""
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

          <rect x={576} y={820} width={59} height={19} rx={9.5} fill={PREPRODUCTION} />
          <rect x={850} y={820} width={56} height={19} rx={9.5} fill={PRODUCTION} />
          <circle cx={1070} cy={829.5} r={12} fill={PURPLE} />
          <circle cx={1289} cy={829.5} r={10.5} fill={GREEN} />
          {(
            [
              [648, "Project development"],
              [917, "Production"],
              [1096, "Feature release"],
              [1311, "Other work (short, commercial, collaboration)"],
            ] as const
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
