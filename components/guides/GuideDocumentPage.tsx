import GuidePageClient from "@/components/guides/GuidePageClient";
import type { FestivalYearOption } from "@/components/festivals/FestivalYearSwitcher";
import {
  buildGuideJsonLd,
  listGuideJsonLdFilms,
} from "@/lib/guides/build-guide-json-ld.mjs";
import {
  filmmakerGuideCurrentCrumb,
  filmmakerGuideParentCrumbs,
  isFilmmakerGuide,
} from "@/lib/guides/filmmaker-guide-breadcrumbs.mjs";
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

type GuideContent = Parameters<typeof loadGuidePage>[0];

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
        breadcrumbTrail: isFilmmakerGuide(guide)
          ? filmmakerGuideParentCrumbs().map((crumb) => ({
              name: crumb.label,
              path: crumb.href,
            }))
          : undefined,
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
        auth={null}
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
        breadcrumbs={
          isFilmmakerGuide(guide)
            ? {
                items: filmmakerGuideParentCrumbs(),
                current: filmmakerGuideCurrentCrumb(guide),
              }
            : null
        }
        pageTestId={pageTestId}
        anchorFilm={page.anchorFilm}
        yearSwitcher={yearSwitcher}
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
 * Public film payload only — auth, ratings, and saves hydrate on the client.
 * Awaits catalog in one pass so the initial HTML includes the full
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
