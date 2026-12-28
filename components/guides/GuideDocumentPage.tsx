import GuidePageClient from "@/components/guides/GuidePageClient";
import type { FestivalYearOption } from "@/components/festivals/FestivalYearSwitcher";
import {
  buildGuideJsonLd,
  listGuideJsonLdFilms,
} from "@/lib/guides/build-guide-json-ld.mjs";
import {
  findPublicGuideLinkBySlug,
  GUIDES_INDEX_PATH,
} from "@/lib/guides/public-guide-links.mjs";
import { GUIDE_DOCUMENT_AUTHOR } from "@/lib/guides/guide-document-attribution.mjs";
import {
  assertGuideFilmsLoaded,
  serializeJsonLd,
} from "@/lib/guides/guide-document-seo";
import { resolveGuidePrimaryImage } from "@/lib/guides/resolve-guide-primary-image.mjs";
import { loadGuidePage } from "@/lib/load-guide-page";
import { PUBLIC_SITE_ORIGIN } from "@/lib/public-site-origin";

function guideAttribution(slug: string) {
  const indexMeta = findPublicGuideLinkBySlug(slug);
  if (!indexMeta) {
    return { authorName: null as string | null, updatedAt: null as string | null };
  }
  return {
    authorName: GUIDE_DOCUMENT_AUTHOR,
    updatedAt: indexMeta.updatedAt ?? null,
  };
}

type GuideContent = {
  slug: string;
  h1: string;
  documentTitle?: string;
  metaDescription?: string;
  intro: string[];
  personalNote: string;
  cta: { href: string; label: string };
  relatedGuides?: { href: string; label: string }[];
  anchorTitle?: string;
  careerTimeline?: {
    heading?: string;
    layout?: "chomet" | "barras" | "zilbalodis" | "generic";
    featuredShort?: { title: string; imageSrc: string };
    imageSrc?: string;
    imageAlt?: string;
    masthead?: {
      eyebrow: string;
      titleLines: string[];
      dek: string;
    };
    ticks?: number[];
    features?: {
      year: number;
      title: string;
      countries?: string;
      duration?: string;
      image: string;
    }[];
    other?: {
      year: number;
      end?: number;
      title: string;
      subtitle?: string;
      dates?: string;
      icon: string;
      type?: string;
    }[];
  };
  discoveryHero?: {
    deck: string | string[];
    prompt?: string;
    heroImageSrc?: string;
    heroImageAlt?: string;
    doors: {
      label: string;
      href: string;
      imageSrc: string;
      imageAlt: string;
    }[];
  };
  discoveryPromo?: {
    eyebrow: string;
    heading: string;
    body: string;
    ctaHref: string;
    ctaLabel: string;
    imageSrc: string;
    imageAlt: string;
  };
  catalogFilter?: {
    countries: string[];
    sort?: "year-desc" | "year-asc" | "title";
    groupHeading?: string;
  };
  groups: {
    heading: string;
    description?: string;
    films: (
      | { title: string; note?: string; kind?: "catalog" }
      | {
          kind: "short";
          title: string;
          year: number;
          runtimeLabel: string;
          watchUrl: string;
          posterUrl?: string;
          posterAspect?: "portrait" | "landscape";
          note?: string;
          awards?: string;
        }
      | { kind: "prose"; text: string }
      | {
          kind: "guidePreview";
          href: string;
          label: string;
          blurb?: string;
          titles: string[];
        }
      | {
          kind: "guideCard";
          href: string;
          label: string;
          blurb?: string;
          imageSrc: string;
          imageAlt: string;
          ctaLabel?: string;
        }
    )[];
  }[];
};

export type GuideDocumentPageProps = {
  guide: GuideContent;
  path: string;
  description: string;
  sectionLink?: { href: string; label: string };
  pageTestId?: string;
  yearSwitcher?: { years: FestivalYearOption[]; activeYear: number } | null;
  viewer?: boolean;
};

async function GuideDocumentBody({
  guide,
  path,
  description,
  sectionLink,
  pageTestId,
  yearSwitcher,
  viewer = false,
}: GuideDocumentPageProps) {
  const page = await loadGuidePage(guide, { viewer });
  assertGuideFilmsLoaded(page);
  const indexMeta = findPublicGuideLinkBySlug(guide.slug);
  const attribution = guideAttribution(guide.slug);
  const showJsonLd = page.missingTitles.length === 0;
  const primaryImageUrl = resolveGuidePrimaryImage(page, { slug: guide.slug });
  const jsonLd = showJsonLd
    ? buildGuideJsonLd({
        origin: PUBLIC_SITE_ORIGIN,
        path,
        name: guide.h1,
        description,
        films: listGuideJsonLdFilms(page.groups),
        primaryImageUrl,
        datePublished: indexMeta?.publishedAt ?? null,
        dateModified: indexMeta?.updatedAt ?? null,
        includeAuthor: Boolean(attribution.authorName),
      })
    : null;

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(jsonLd),
          }}
        />
      ) : null}
      <GuidePageClient
        key="guide-ready"
        auth={page.auth}
        groups={page.groups}
        missingTitles={page.missingTitles}
        loadError={page.loadError}
        content={{
          ...guide,
          personalNote: "",
          cta: { href: "/", label: "" },
          discoveryPromo: undefined,
        }}
        postAuthPath={path}
        sectionLink={sectionLink}
        pageTestId={pageTestId}
        anchorFilm={page.anchorFilm}
        yearSwitcher={yearSwitcher}
        initialFilmRatings={page.initialFilmRatings}
        initialSavedFilmIds={page.initialSavedFilmIds}
        initialRatingUpdatedAtMs={page.initialRatingUpdatedAtMs}
        initialSavedAtMs={page.initialSavedAtMs}
        catalogUpdatedLabel={page.catalogUpdatedLabel}
        awardWinningFilmIds={page.awardWinningFilmIds}
        authorName={attribution.authorName}
        updatedAt={attribution.updatedAt}
      />
    </>
  );
}

/**
 * Guide + festival award document.
 * Awaits catalog + auth in one pass so the initial HTML includes the full
 * editorial body (no Suspense/$RC hidden slot). Segment loading.tsx was
 * removed so async generateMetadata can land in the first </head> together
 * with a correct noindex completeness check — a loading boundary was
 * flushing an empty head before metadata resolved.
 */
export default async function GuideDocumentPage({
  guide,
  path,
  description,
  sectionLink = { href: GUIDES_INDEX_PATH, label: "Guides" },
  pageTestId = "guide-page",
  yearSwitcher = null,
  viewer = false,
}: GuideDocumentPageProps) {
  return (
    <GuideDocumentBody
      guide={guide}
      path={path}
      description={description}
      sectionLink={sectionLink}
      pageTestId={pageTestId}
      yearSwitcher={yearSwitcher}
      viewer={viewer}
    />
  );
}
