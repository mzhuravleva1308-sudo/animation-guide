import type { Metadata } from "next";
import FilmsPageClient from "@/components/FilmsPageClient";
import { serializeJsonLd } from "@/lib/guides/guide-document-seo";
import { loadPublicFilmCatalog } from "@/lib/load-public-film-catalog";
import { PUBLIC_SITE_ORIGIN } from "@/lib/public-site-origin";
import {
  SITE_DESCRIPTION,
  SITE_OG_IMAGE_HEIGHT,
  SITE_OG_IMAGE_PATH,
  SITE_OG_IMAGE_WIDTH,
  SITE_TITLE,
  buildSiteJsonLd,
} from "@/lib/site-seo";

const siteJsonLd = buildSiteJsonLd();

/** Safety TTL. Catalog changes invalidate the `public-content` tag on demand. */
export const revalidate = 86400;

export const metadata: Metadata = {
  metadataBase: new URL(PUBLIC_SITE_ORIGIN),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: PUBLIC_SITE_ORIGIN,
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: PUBLIC_SITE_ORIGIN,
    siteName: "Resonale",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: SITE_OG_IMAGE_PATH,
        width: SITE_OG_IMAGE_WIDTH,
        height: SITE_OG_IMAGE_HEIGHT,
        alt: "Resonale — Indie & Festival Animation Guide",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [SITE_OG_IMAGE_PATH],
  },
  robots: {
    index: true,
    follow: true,
    "max-image-preview": "large" as const,
  },
};

export default async function HomePage() {
  // Guest catalog only. Session ranking, likes, and lists load on the client
  // through /api/catalog and /api/me/catalog-state so this HTML stays cacheable.
  const catalog = await loadPublicFilmCatalog({ reuseAuth: null });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(siteJsonLd),
        }}
      />
      <FilmsPageClient
        key="catalog-ready"
        auth={null}
        films={catalog.films}
        catalogTotalCount={catalog.catalogTotalCount}
        guestOnboardingFilms={catalog.guestOnboardingFilms}
        freshTastePicks={catalog.freshTastePicks}
        rankingMode={catalog.rankingMode}
        likeAnchor={catalog.likeAnchor}
        awardWinningFilmIds={catalog.awardWinningFilmIds}
        pageSize={catalog.pageSize}
        loadError={catalog.loadError}
        catalogUpdatedLabel={catalog.catalogUpdatedLabel}
        catalogUpdatedShortLabel={catalog.catalogUpdatedShortLabel}
        mediaType={catalog.mediaType}
        sortParam={catalog.sortParam}
        showLiveActionTab={false}
        similarDirectorFilmIds={[]}
        similarDirectorMatchesByFilmId={{}}
        showSubtitle
      />
    </>
  );
}
