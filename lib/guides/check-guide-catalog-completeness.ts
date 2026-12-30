import { cache } from "react";
import { unstable_cache } from "next/cache";
import { publicContentCacheOptions } from "@/lib/public-content-cache";
import { isCatalogFilterGuide } from "@/lib/guides/catalog-filter-guide.mjs";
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
import { getAdminSupabase } from "@/lib/supabase/admin";

type GuideContent = Parameters<typeof resolveGuideFilms>[0];

export { listGuideRequiredCatalogTitles };

function isLocalBuildInvalidApiKey(loadError: string | null) {
  return (
    process.env.ALLOW_LOCAL_STACK_ENV === "1" &&
    typeof loadError === "string" &&
    /invalid api key/i.test(loadError)
  );
}

async function loadVisibleCatalogTitles(titles: string[]): Promise<{
  titles: string[];
  loadError: string | null;
}> {
  if (titles.length === 0) {
    return { titles: [], loadError: null };
  }

  const result = await applyPublicCatalogMediaTypeFilter(
    applyPublicCatalogVisibilityFilter(
      getAdminSupabase().from("films").select("title").in("title", titles)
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
    if (isLocalBuildInvalidApiKey(loaded.loadError)) {
      // Local pre-release builds may run without hosted Supabase credentials.
      // Keep metadata generation non-fatal in that environment only.
      return { missingTitles: [], loadError: null };
    }
    throw new Error(loaded.loadError);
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

/** Per-request + ISR cache for generateMetadata. */
export const checkGuideCatalogCompleteness = cache(
  async (guide: GuideContent) => {
    const slug =
      String((guide as { slug?: string | null }).slug ?? "").trim() ||
      listGuideRequiredCatalogTitles(guide).join("|") ||
      "unknown";
    const load = unstable_cache(
      async () => checkGuideCatalogCompletenessUncached(guide),
      ["guide-catalog-completeness", slug, "v1"],
      publicContentCacheOptions()
    );
    return load();
  }
);

/**
 * Share image for generateMetadata without extra catalog round-trips.
 * Only static seoImage / coverPosterPath (or site OG). Fetching coverTitle
 * posters here raced the first </head> on heavier guides; body JSON-LD can
 * still use the richer resolveGuidePrimaryImage after loadGuidePage.
 */
export function resolveEarlyGuideShareImage(guide: {
  slug?: string | null;
}): string {
  const slug = String(guide?.slug ?? "").trim();
  return (
    resolveGuidePrimaryImage({ groups: [] }, { slug }) ?? SITE_OG_IMAGE_PATH
  );
}
