import { cache } from "react";
import { findPublicFestivalAwardLinkBySlug } from "@/lib/festivals/public-festival-award-links.mjs";
import { isCatalogFilterGuide } from "@/lib/guides/catalog-filter-guide.mjs";
import { findPublicGuideLinkBySlug } from "@/lib/guides/public-guide-links.mjs";
import {
  listGuideRequiredCatalogTitles,
  resolveGuideFilms,
} from "@/lib/guides/resolve-guide-films.mjs";
import { resolveGuidePrimaryImage } from "@/lib/guides/resolve-guide-primary-image.mjs";
import { MEDIA_TYPE } from "@/lib/media-type";
import {
  applyPublicCatalogMediaTypeFilter,
  applyPublicCatalogVisibilityFilter,
} from "@/lib/public-catalog-films.mjs";
import { SITE_OG_IMAGE_PATH } from "@/lib/site-seo";
import { supabase } from "@/lib/supabase";

type GuideContent = Parameters<typeof resolveGuideFilms>[0];

export { listGuideRequiredCatalogTitles };

async function loadVisibleCatalogTitles(titles: string[]): Promise<{
  titles: string[];
  loadError: string | null;
}> {
  if (titles.length === 0) {
    return { titles: [], loadError: null };
  }

  const result = await applyPublicCatalogMediaTypeFilter(
    applyPublicCatalogVisibilityFilter(
      supabase.from("films").select("title").in("title", titles)
    ),
    MEDIA_TYPE.animation
  );

  if (result.error) {
    return {
      titles: [],
      loadError: result.error.message ?? "Film title load failed",
    };
  }

  const found: string[] = [];
  for (const row of (result.data as { title?: string | null }[] | null) ?? []) {
    const title = String(row?.title ?? "").trim();
    if (title) found.push(title);
  }
  return { titles: found, loadError: null };
}

/**
 * Catalog completeness for SEO robots — parity with GuideDocumentBody missingTitles.
 * No auth, ratings, or watchlists. Catalog-filter guides are always complete.
 */
export async function checkGuideCatalogCompletenessUncached(
  guide: GuideContent
): Promise<{ missingTitles: string[]; loadError: string | null }> {
  if (isCatalogFilterGuide(guide)) {
    return { missingTitles: [], loadError: null };
  }

  const requiredTitles = listGuideRequiredCatalogTitles(guide);
  const loaded = await loadVisibleCatalogTitles(requiredTitles);
  if (loaded.loadError) {
    return { missingTitles: [], loadError: loaded.loadError };
  }

  // Title presence only — resolveGuideFilms matches on `title`, not `id`.
  const stubFilms = loaded.titles.map((title) => ({
    id: title,
    title,
  }));
  const { missingTitles } = resolveGuideFilms(guide, stubFilms);
  return {
    missingTitles: missingTitles
      .map((title) => String(title ?? "").trim())
      .filter(Boolean),
    loadError: null,
  };
}

/** Per-request dedupe for generateMetadata. */
export const checkGuideCatalogCompleteness = cache(
  checkGuideCatalogCompletenessUncached
);

async function loadVisiblePosterForTitle(
  title: string
): Promise<string | null> {
  const exact = String(title ?? "").trim();
  if (!exact) return null;

  const result = await applyPublicCatalogMediaTypeFilter(
    applyPublicCatalogVisibilityFilter(
      supabase
        .from("films")
        .select("poster_url, image_url")
        .eq("title", exact)
        .limit(1)
    ),
    MEDIA_TYPE.animation
  );

  if (result.error || !result.data?.[0]) {
    return null;
  }

  const row = result.data[0] as {
    poster_url?: string | null;
    image_url?: string | null;
  };
  const poster =
    String(row.poster_url ?? "").trim() ||
    String(row.image_url ?? "").trim() ||
    "";
  return poster || null;
}

/**
 * Share image without full loadGuidePage / auth.
 * Prefers static seoImage / coverPosterPath; else coverTitle or anchor poster.
 */
export async function resolveEarlyGuideShareImage(guide: {
  slug?: string | null;
  anchorTitle?: string | null;
}): Promise<string> {
  const slug = String(guide?.slug ?? "").trim();
  const fromStatic = resolveGuidePrimaryImage({ groups: [] }, { slug });
  if (fromStatic) {
    return fromStatic;
  }

  const guideLink = slug ? findPublicGuideLinkBySlug(slug) : null;
  const festivalLink = slug ? findPublicFestivalAwardLinkBySlug(slug) : null;
  const coverTitle =
    String(guideLink?.coverTitle ?? festivalLink?.coverTitle ?? "").trim() ||
    String(guide?.anchorTitle ?? "").trim() ||
    null;

  if (coverTitle) {
    const poster = await loadVisiblePosterForTitle(coverTitle);
    if (poster) return poster;
  }

  return SITE_OG_IMAGE_PATH;
}
