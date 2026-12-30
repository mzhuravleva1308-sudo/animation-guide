export type CareerTimelineLayoutId =
  | "chomet"
  | "barras"
  | "zilbalodis"
  | "nick-park"
  | "generic";

export type CareerTimelineFeatureLayout = {
  x: number;
  width: number;
  anchor: number;
  base: number;
  imageWidth: number;
};

export type CareerTimelineWorkLayout = {
  x: number;
  y: number;
  width: number;
  height: number;
  path: string;
};

export type CareerTimelinePhaseBar = {
  x: number;
  y: number;
  width: number;
  productionFraction: number;
  label: string;
};

export type CareerTimelinePhoneOther = {
  top: number;
  yearTop: number;
  commercial: boolean;
  type: string;
};

export type CareerTimelineFeaturedShort = {
  title: string;
  imageSrc: string;
  imageObjectPosition?: string;
};

export type CareerTimelineLayout = {
  id: CareerTimelineLayoutId;
  yearMarks: readonly number[];
  featureLayout: readonly CareerTimelineFeatureLayout[];
  workLayout: readonly CareerTimelineWorkLayout[];
  phaseBars: readonly CareerTimelinePhaseBar[];
  yearsPill: {
    x: number;
    y: number;
    width: number;
    height: number;
    label: string;
    tickX: number;
  } | null;
  decoration: {
    imageSrc: string;
    x: number;
    y: number;
    width: number;
    height: number;
    clip: string;
  } | null;
  phoneHeaderArt: string | null;
  phoneOther: readonly CareerTimelinePhoneOther[];
  phoneFeatures: readonly { top: number; yearTop: number }[];
  phoneTimelineHeight: number;
  featuresLabel: string;
  otherWorkLabel: string;
  desktopAria: string;
  phoneAria: string;
  showDevelopmentLegend: boolean;
  /** Shorts that get a character close-up on the plaque, like Chomet’s Old Lady. */
  featuredShorts: readonly CareerTimelineFeaturedShort[];
  trailingStemDot: { cx: number; cy: number } | null;
  /** Extra axis years that should read as other-work ticks even without a plaque. */
  otherTickYears?: readonly number[];
};

const CHOMET_IMG = "/guides/sylvain-chomet-movies/timeline";
const BARRAS_IMG = "/guides/claude-barras-movies/timeline";
const ZILBALODIS_IMG = "/guides/gints-zilbalodis-movies/timeline";
const CHOMET_YEAR_1997_X = 425;

export const CHOMET_TIMELINE_LAYOUT: CareerTimelineLayout = {
  id: "chomet",
  yearMarks: [
    93, 181, 348, 425, 559, 707, 769, 847, 977, 1047, 1152, 1212, 1284, 1387,
    1510, 1589, 1659,
  ],
  featureLayout: [
    { x: 415, width: 363, anchor: 707, base: 388, imageWidth: 345 },
    { x: 794, width: 364, anchor: 977, base: 348, imageWidth: 364 },
    { x: 1241, width: 421, anchor: 1589, base: 348, imageWidth: 401 },
  ],
  workLayout: [
    { x: 40, y: 390, width: 210, height: 90, path: "M93 530V480" },
    {
      x: 140,
      y: 636,
      width: 319,
      height: 108,
      path: `M${CHOMET_YEAR_1997_X} 567V636`,
    },
    { x: 671, y: 615, width: 185, height: 86, path: "M848 567V591Q848 615 822 615" },
    {
      x: 850,
      y: 681,
      width: 193,
      height: 84,
      path: "M980 681V640C980 605 1010 595 1047 595V567",
    },
    { x: 1007, y: 612, width: 188, height: 84, path: "M1152 567V590Q1152 612 1144 614" },
    { x: 1200, y: 624, width: 142, height: 70, path: "M1207 567V602Q1207 624 1223 626" },
    { x: 1379, y: 615, width: 163, height: 108, path: "M1514 567V597Q1514 616 1499 618" },
    { x: 1552, y: 634, width: 192, height: 92, path: "M1659 576V635" },
  ],
  phaseBars: [
    { x: 452, y: 428, width: 255, productionFraction: 0, label: "6 years" },
    { x: 717, y: 451, width: 260, productionFraction: 4.5 / 7, label: "4.5 years" },
    { x: 1209, y: 449, width: 380, productionFraction: 3 / 8, label: "3 years" },
  ],
  yearsPill: {
    x: 142,
    y: 587,
    width: CHOMET_YEAR_1997_X - 142,
    height: 33,
    label: "≈ 10 years",
    tickX: CHOMET_YEAR_1997_X,
  },
  decoration: {
    imageSrc: `${CHOMET_IMG}/paris-rooftops.png`,
    x: 0,
    y: 590,
    width: 525,
    height: 271,
    clip: "0,590 115,590 115,670 140,673 188,688 525,688 525,861 0,861",
  },
  phoneHeaderArt: `${CHOMET_IMG}/phone-header-rooftop.png`,
  phoneOther: [
    { top: 4, yearTop: 12, commercial: true, type: "Commercials" },
    { top: 72, yearTop: 80, commercial: false, type: "Short film" },
    { top: 210, yearTop: 218, commercial: true, type: "Commercial" },
    { top: 350, yearTop: 358, commercial: true, type: "Commercial" },
    { top: 410, yearTop: 418, commercial: false, type: "Collaboration" },
    { top: 468, yearTop: 476, commercial: false, type: "Music video" },
    { top: 526, yearTop: 534, commercial: false, type: "Music video" },
    { top: 660, yearTop: 668, commercial: true, type: "Commercial" },
  ],
  phoneFeatures: [
    { top: 118, yearTop: 122 },
    { top: 250, yearTop: 254 },
    { top: 580, yearTop: 584 },
  ],
  phoneTimelineHeight: 700,
  featuresLabel: "Animated features",
  otherWorkLabel: "Other work",
  desktopAria: "Sylvain Chomet creative career timeline from 1987 to 2026",
  phoneAria: "Sylvain Chomet career timeline from 1987 to 2026",
  showDevelopmentLegend: true,
  featuredShorts: [
    {
      title: "The Old Lady and the Pigeons",
      imageSrc: `${CHOMET_IMG}/old-lady-face.png`,
    },
  ],
  trailingStemDot: { cx: 1659, cy: 576 },
  otherTickYears: [2017],
};

export const BARRAS_TIMELINE_LAYOUT: CareerTimelineLayout = {
  id: "barras",
  yearMarks: [200, 380, 530, 660, 800, 1040, 1260, 1520],
  featureLayout: [
    { x: 760, width: 400, anchor: 1040, base: 390, imageWidth: 380 },
    { x: 1220, width: 430, anchor: 1520, base: 350, imageWidth: 410 },
  ],
  workLayout: [
    { x: 48, y: 592, width: 262, height: 104, path: "M200 567V592" },
    { x: 48, y: 708, width: 348, height: 108, path: "M200 567V682Q200 708 220 710" },
    { x: 330, y: 615, width: 200, height: 84, path: "M380 567V615" },
    { x: 470, y: 718, width: 220, height: 84, path: "M530 567V640Q530 718 500 720" },
    { x: 600, y: 600, width: 240, height: 86, path: "M660 567V600" },
    { x: 760, y: 718, width: 180, height: 80, path: "M800 567V640Q800 718 830 720" },
    { x: 980, y: 708, width: 230, height: 86, path: "M1260 567V640Q1260 708 1210 710" },
  ],
  phaseBars: [
    { x: 800, y: 428, width: 240, productionFraction: 0, label: "10 years" },
    { x: 1280, y: 392, width: 240, productionFraction: 0, label: "8 years" },
  ],
  yearsPill: null,
  decoration: null,
  phoneHeaderArt: null,
  phoneOther: [
    { top: 6, yearTop: 14, commercial: false, type: "Short film" },
    { top: 58, yearTop: 66, commercial: false, type: "Short film" },
    { top: 110, yearTop: 118, commercial: false, type: "Short film" },
    { top: 162, yearTop: 170, commercial: false, type: "Short film" },
    { top: 214, yearTop: 222, commercial: false, type: "Pilot" },
    { top: 266, yearTop: 274, commercial: false, type: "Short film" },
    { top: 490, yearTop: 498, commercial: false, type: "Pilot" },
  ],
  phoneFeatures: [
    { top: 330, yearTop: 334 },
    { top: 548, yearTop: 552 },
  ],
  phoneTimelineHeight: 680,
  featuresLabel: "Animated features",
  otherWorkLabel: "Short films",
  desktopAria: "Claude Barras film timeline from 2005 to 2024",
  phoneAria: "Claude Barras film timeline from 2005 to 2024",
  showDevelopmentLegend: false,
  featuredShorts: [
    { title: "Banquise", imageSrc: `${BARRAS_IMG}/banquise-face.png` },
  ],
  trailingStemDot: null,
};

export const ZILBALODIS_TIMELINE_LAYOUT: CareerTimelineLayout = {
  id: "zilbalodis",
  yearMarks: [220, 500, 740, 1120, 1520],
  featureLayout: [
    { x: 860, width: 380, anchor: 1120, base: 390, imageWidth: 360 },
    { x: 1270, width: 420, anchor: 1520, base: 350, imageWidth: 400 },
  ],
  workLayout: [
    { x: 40, y: 592, width: 250, height: 108, path: "M220 567V592" },
    { x: 310, y: 615, width: 210, height: 86, path: "M500 567V615" },
    { x: 310, y: 718, width: 210, height: 84, path: "M500 567V640Q500 718 480 720" },
    { x: 545, y: 620, width: 230, height: 86, path: "M740 567V620" },
  ],
  phaseBars: [
    { x: 860, y: 428, width: 260, productionFraction: 0, label: "3.5 years" },
    { x: 1280, y: 392, width: 240, productionFraction: 0, label: "5.5 years" },
  ],
  yearsPill: null,
  decoration: null,
  phoneHeaderArt: null,
  phoneOther: [
    { top: 6, yearTop: 14, commercial: false, type: "Short film" },
    { top: 58, yearTop: 66, commercial: false, type: "Short film" },
    { top: 110, yearTop: 118, commercial: false, type: "Short film" },
    { top: 162, yearTop: 170, commercial: false, type: "Short film" },
  ],
  phoneFeatures: [
    { top: 230, yearTop: 234 },
    { top: 470, yearTop: 474 },
  ],
  phoneTimelineHeight: 620,
  featuresLabel: "Animated features",
  otherWorkLabel: "Short films",
  desktopAria: "Gints Zilbalodis film timeline from 2012 to 2024",
  phoneAria: "Gints Zilbalodis film timeline from 2012 to 2024",
  showDevelopmentLegend: false,
  featuredShorts: [
    { title: "Aqua", imageSrc: `${ZILBALODIS_IMG}/aqua-face.png` },
  ],
  trailingStemDot: null,
};

export type GenericCareerTimelineInput = {
  ticks?: number[];
  features?: {
    year: number;
    title: string;
    duration?: string;
    xOffset?: number;
    baseOffset?: number;
    started?: number;
    productionYear?: number;
  }[];
  other?: {
    year: number;
    end?: number;
    title: string;
    type?: string;
    xOffset?: number;
  }[];
  featuredShort?: {
    title: string;
    imageSrc: string;
    imageObjectPosition?: string;
  };
  masthead?: { eyebrow: string };
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function tickIndexForYear(ticks: number[], year: number) {
  const exact = ticks.indexOf(year);
  if (exact >= 0) return exact;
  let best = 0;
  let bestDelta = Number.POSITIVE_INFINITY;
  ticks.forEach((tick, index) => {
    const delta = Math.abs(tick - year);
    if (delta < bestDelta) {
      best = index;
      bestDelta = delta;
    }
  });
  return best;
}

export function buildGenericCareerTimelineLayout(
  input: GenericCareerTimelineInput,
): CareerTimelineLayout {
  const ticks = input.ticks?.length ? input.ticks : [2000];
  const features = input.features ?? [];
  const other = input.other ?? [];
  const left = 150;
  const right = 1620;
  const yearMarks = ticks.map((_, index) =>
    ticks.length === 1
      ? 885
      : Math.round(left + ((right - left) * index) / (ticks.length - 1)),
  );

  const featureCount = Math.max(features.length, 1);
  const featureWidth = clamp(
    Math.floor(1280 / featureCount) - 16,
    210,
    380,
  );

  const featureLayout = features.map((feature, index) => {
    const tick = tickIndexForYear(ticks, feature.year);
    const anchor = yearMarks[tick] ?? 885;
    const x = clamp(
      anchor - Math.round(featureWidth * 0.42) + (feature.xOffset ?? 0),
      70,
      1755 - featureWidth - 40,
    );
    const base = clamp((index % 2 === 0 ? 390 : 348) + (feature.baseOffset ?? 0), 330, 520);
    return {
      x,
      width: featureWidth,
      anchor,
      base,
      imageWidth: Math.max(featureWidth - 18, 180),
    };
  });

  const workWidth = 230;
  const workLayout = other.map((item, index) => {
    const year = item.end ?? item.year;
    const tick = tickIndexForYear(ticks, year);
    const anchor = yearMarks[tick] ?? 200;
    const row = index % 2;
    const y = row === 0 ? 600 : 718;
    const x = clamp(anchor - 36 + (item.xOffset ?? 0), 40, 1755 - workWidth - 24);
    const path =
      row === 0
        ? `M${anchor} 567V${y}`
        : `M${anchor} 567V640Q${anchor} ${y} ${anchor + (x + workWidth / 2 < anchor ? -28 : 28)} ${y + 2}`;
    return { x, y, width: workWidth, height: 92, path };
  });

  const phaseBars = features.flatMap((feature) => {
    if (!feature.started || !feature.duration) return [];
    const startTick = tickIndexForYear(ticks, feature.started);
    const endTick = tickIndexForYear(ticks, feature.year);
    const x1 = yearMarks[startTick] ?? 0;
    const x2 = yearMarks[endTick] ?? 0;
    const x = Math.min(x1, x2);
    const width = Math.max(Math.abs(x2 - x1), 96);
    const span = feature.year - feature.started;
    const productionFraction =
      feature.productionYear && span > 0
        ? Math.min(
            1,
            Math.max(0, (feature.year - feature.productionYear) / span),
          )
        : 0;
    return [
      {
        x,
        y: 478,
        width,
        productionFraction,
        label: feature.duration,
      },
    ];
  });
  const showDevelopmentLegend = phaseBars.some(
    (bar) => bar.productionFraction > 0,
  );

  const phoneOther = other.map((item, index) => ({
    top: 8 + index * 52,
    yearTop: 16 + index * 52,
    commercial: false,
    type: item.type ?? "Short film",
  }));
  const otherBlock = other.length * 52 + 24;
  const phoneFeatures = features.map((_, index) => ({
    top: otherBlock + 16 + index * 118,
    yearTop: otherBlock + 20 + index * 118,
  }));
  const phoneTimelineHeight = Math.max(
    420,
    otherBlock + features.length * 118 + 40,
  );

  const firstYear = ticks[0];
  const lastYear = ticks[ticks.length - 1];
  const name = input.masthead?.eyebrow ?? "Director";
  const aria = `${name} film timeline from ${firstYear} to ${lastYear}`;

  return {
    id: "generic",
    yearMarks,
    featureLayout,
    workLayout,
    phaseBars,
    yearsPill: null,
    decoration: null,
    phoneHeaderArt: null,
    phoneOther,
    phoneFeatures,
    phoneTimelineHeight,
    featuresLabel: "Animated features",
    otherWorkLabel: showDevelopmentLegend ? "Other work" : "Short films",
    desktopAria: aria,
    phoneAria: aria,
    showDevelopmentLegend,
    featuredShorts: input.featuredShort ? [input.featuredShort] : [],
    trailingStemDot: null,
  };
}

export function resolveCareerTimelineLayout(
  layoutId?: string,
  content?: GenericCareerTimelineInput,
): CareerTimelineLayout {
  if (layoutId === "barras") return BARRAS_TIMELINE_LAYOUT;
  if (layoutId === "zilbalodis") return ZILBALODIS_TIMELINE_LAYOUT;
  if (layoutId === "generic") {
    return buildGenericCareerTimelineLayout(content ?? {});
  }
  return CHOMET_TIMELINE_LAYOUT;
}
