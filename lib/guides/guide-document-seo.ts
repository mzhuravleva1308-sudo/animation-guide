import type { Metadata } from "next";
import {
  GUIDE_DOCUMENT_AUTHOR,
} from "@/lib/guides/guide-document-attribution.mjs";
import {
  checkGuideCatalogCompleteness,
  resolveEarlyGuideShareImage,
} from "@/lib/guides/check-guide-catalog-completeness";
import { findPublicGuideLinkBySlug } from "@/lib/guides/public-guide-links.mjs";
import { resolveGuidePrimaryImage } from "@/lib/guides/resolve-guide-primary-image.mjs";
import { PUBLIC_SITE_ORIGIN } from "@/lib/public-site-origin";
import { SITE_OG_IMAGE_PATH } from "@/lib/site-seo";
import type { Film } from "@/types/film";

export {
  GUIDE_DOCUMENT_AUTHOR,
  GUIDE_DOCUMENT_AUTHOR_ID_FRAGMENT,
  buildGuideDocumentAuthorNode,
  formatGuideEditorialDate,
  guideDocumentAuthorId,
} from "@/lib/guides/guide-document-attribution.mjs";

/** Thrown when guide film data cannot be loaded (transient DB/query failure). */
export class GuideDataLoadError extends Error {
  constructor(message = "Guide data temporarily unavailable") {
    super(message);
    this.name = "GuideDataLoadError";
  }
}

/**
 * Fail the request on transient load errors so crawlers see a 5xx and retry,
 * instead of indexing an empty page. Next App Router has no serviceUnavailable();
 * throwing surfaces as HTTP 500, which Google also treats as temporary.
 */
export function assertGuideFilmsLoaded(page: { loadError: string | null }) {
  if (page.loadError) {
    throw new GuideDataLoadError(page.loadError);
  }
}

export function guideDocumentTitle(h1: string) {
  return `${h1} | Resonale`;
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/**
 * Share / OG image for a guide or festival award page.
 * Prefers `seoImage`, then cover / list fallbacks (see resolveGuidePrimaryImage).
 */
export function resolveGuideShareImage(
  page: {
    anchorFilm?: Film | null;
    groups: { items: Array<{ film?: Film | null } | Record<string, unknown>> }[];
  },
  options: { slug?: string | null } = {}
): string | null {
  return resolveGuidePrimaryImage(page, options);
}

export function buildGuideDocumentMetadata({
  h1,
  description,
  path,
  indexable,
  imageUrl,
  publishedTime,
  modifiedTime,
  authors,
}: {
  h1: string;
  description: string;
  path: string;
  indexable: boolean;
  imageUrl?: string | null;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  authors?: string[];
}): Metadata {
  const title = guideDocumentTitle(h1);
  const resolvedImage = imageUrl || SITE_OG_IMAGE_PATH;
  const authorList =
    authors && authors.length > 0 ? authors : [GUIDE_DOCUMENT_AUTHOR];

  return {
    metadataBase: new URL(PUBLIC_SITE_ORIGIN),
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "Resonale",
      locale: "en_US",
      type: "article",
      images: [{ url: resolvedImage }],
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
      authors: authorList,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [resolvedImage],
    },
    robots: {
      index: indexable,
      follow: true,
      "max-image-preview": "large" as const,
    },
  };
}

type GuideRouteContent = {
  slug: string;
  h1: string;
  anchorTitle?: string;
  catalogFilter?: unknown;
  groups: unknown[];
};

/**
 * Guide/festival metadata without full loadGuidePage (no auth/ratings/watchlists).
 * Uses a lightweight catalog title check so incomplete guides stay noindex.
 * Transient title-query failures throw → 5xx (same contract as body).
 */
export async function buildGuideRouteMetadata({
  guide,
  path,
  description,
  titleH1,
}: {
  guide: GuideRouteContent;
  path: string;
  description: string;
  titleH1?: string;
}): Promise<Metadata> {
  const completeness = await checkGuideCatalogCompleteness(
    guide as Parameters<typeof checkGuideCatalogCompleteness>[0]
  );
  assertGuideFilmsLoaded(completeness);

  const indexable = completeness.missingTitles.length === 0;
  const imageUrl = await resolveEarlyGuideShareImage(guide);
  const indexMeta = findPublicGuideLinkBySlug(guide.slug);

  return buildGuideDocumentMetadata({
    h1: titleH1 ?? guide.h1,
    description,
    path,
    indexable,
    imageUrl,
    publishedTime: indexMeta?.publishedAt ?? null,
    modifiedTime: indexMeta?.updatedAt ?? null,
  });
}
