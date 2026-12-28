import type { Metadata } from "next";
import { Suspense } from "react";
import FilmsCatalogPendingShell from "@/components/FilmsCatalogPendingShell";
import FilmsPageClient from "@/components/FilmsPageClient";
import { getAuthUserSummary } from "@/lib/auth/session";
import { parseCatalogQuickFilter } from "@/lib/catalog-url";
import { serializeJsonLd } from "@/lib/guides/guide-document-seo";
import {
  loadPublicFilmCatalog,
  resolveCatalogRankingForViewer,
} from "@/lib/load-public-film-catalog";
import type { PublicScreenProps } from "@/lib/public-screen-props";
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

function firstSearchParam(
  value: string | string[] | undefined
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function GuestHomePage() {
  // Guest catalog only. Session ranking, likes, and lists load on the client
  // through /api/catalog and /api/me/catalog-state so this HTML stays cacheable.
  const catalog = await loadPublicFilmCatalog({ reuseAuth: null });

  return (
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
  );
}

async function ViewerHomeCatalog({
  searchParams,
  auth,
}: {
  searchParams: PublicScreenProps["searchParams"];
  auth: Awaited<ReturnType<typeof getAuthUserSummary>>;
}) {
  const catalog = await loadPublicFilmCatalog({
    media: firstSearchParam(searchParams?.media),
    sort: firstSearchParam(searchParams?.sort),
    like: firstSearchParam(searchParams?.like),
    reuseAuth: auth,
  });

  return (
    <FilmsPageClient
      key="catalog-ready"
      auth={catalog.auth}
      films={catalog.films}
      catalogTotalCount={catalog.catalogTotalCount}
      guestOnboardingFilms={catalog.guestOnboardingFilms}
      freshTastePicks={catalog.freshTastePicks}
      rankingMode={catalog.rankingMode}
      likeAnchor={catalog.likeAnchor}
      awardWinningFilmIds={catalog.awardWinningFilmIds}
      pageSize={catalog.pageSize}
      loadError={catalog.loadError}
      initialFilmRatings={catalog.initialFilmRatings}
      initialSavedFilmIds={catalog.initialSavedFilmIds}
      initialRatingUpdatedAtMs={catalog.initialRatingUpdatedAtMs}
      initialSavedAtMs={catalog.initialSavedAtMs}
      scoresLastComputedAt={catalog.scoresLastComputedAt}
      scoreRebuildPending={catalog.scoreRebuildPending}
      singleLikeRankingReady={catalog.singleLikeRankingReady}
      catalogUpdatedLabel={catalog.catalogUpdatedLabel}
      catalogUpdatedShortLabel={catalog.catalogUpdatedShortLabel}
      mediaType={catalog.mediaType}
      sortParam={catalog.sortParam}
      showLiveActionTab={catalog.showLiveActionTab}
      similarDirectorFilmIds={catalog.similarDirectorFilmIds}
      similarDirectorMatchesByFilmId={catalog.similarDirectorMatchesByFilmId}
      initialQuickFilter={parseCatalogQuickFilter(
        firstSearchParam(searchParams?.filter),
        catalog.mediaType
      )}
      showSubtitle
    />
  );
}

async function ViewerHomePage({
  searchParams,
}: {
  searchParams: PublicScreenProps["searchParams"];
}) {
  const auth = await getAuthUserSummary();
  const ranking = resolveCatalogRankingForViewer(
    {
      media: firstSearchParam(searchParams?.media),
      sort: firstSearchParam(searchParams?.sort),
    },
    auth?.email
  );
  const initialQuickFilter = parseCatalogQuickFilter(
    firstSearchParam(searchParams?.filter),
    ranking.mediaType
  );

  return (
    <Suspense
      fallback={
        <FilmsCatalogPendingShell
          auth={auth}
          showLiveActionTab={ranking.showLiveActionTab}
          mediaType={ranking.mediaType}
          initialQuickFilter={initialQuickFilter}
          showSubtitle
        />
      }
    >
      <ViewerHomeCatalog searchParams={searchParams} auth={auth} />
    </Suspense>
  );
}

export default async function HomePage({
  viewer = false,
  searchParams,
}: PublicScreenProps = {}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(siteJsonLd),
        }}
      />
      {viewer ? (
        <ViewerHomePage searchParams={searchParams} />
      ) : (
        <GuestHomePage />
      )}
    </>
  );
}
