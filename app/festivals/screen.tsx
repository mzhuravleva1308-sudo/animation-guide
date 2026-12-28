import type { Metadata } from "next";
import FestivalsIndexClient from "@/components/festivals/FestivalsIndexClient";
import { getAuthUserSummary } from "@/lib/auth/session";
import { getFilmPosterUrl } from "@/lib/film-poster";
import { PUBLIC_FESTIVAL_AWARD_LINKS } from "@/lib/festivals/public-festival-award-links.mjs";
import { FESTIVALS_INDEX_PATH } from "@/lib/festivals/public-festival-paths.mjs";
import { absolutizeJsonLdUrl } from "@/lib/guides/build-guide-json-ld.mjs";
import { serializeJsonLd } from "@/lib/guides/guide-document-seo";
import { findGuideFilmByTitle } from "@/lib/guides/resolve-guide-films.mjs";
import { loadCatalogUpdatedLabel } from "@/lib/load-catalog-last-updated";
import { loadGuideCoverFilms } from "@/lib/load-guide-page";
import type { PublicScreenProps } from "@/lib/public-screen-props";
import { PUBLIC_SITE_ORIGIN } from "@/lib/public-site-origin";

const TITLE = "Animation Festival Winners | Resonale";
const DESCRIPTION =
  "Feature film winners from major animation festivals — Annecy, Ottawa, and more Resonale tracks.";

export const metadata: Metadata = {
  metadataBase: new URL(PUBLIC_SITE_ORIGIN),
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: FESTIVALS_INDEX_PATH,
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: FESTIVALS_INDEX_PATH,
    siteName: "Resonale",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: TITLE,
    description: DESCRIPTION,
  },
};

function buildFestivalsIndexJsonLd(
  festivals: {
    href: string;
    title: string;
    description: string;
    coverPosterUrl: string | null;
  }[]
) {
  const primaryImage = absolutizeJsonLdUrl(
    PUBLIC_SITE_ORIGIN,
    festivals.find((festival) => festival.coverPosterUrl)?.coverPosterUrl ??
      null
  );
  /** @type {Record<string, unknown>} */
  const webpage: Record<string, unknown> = {
    "@type": "CollectionPage",
    "@id": `${PUBLIC_SITE_ORIGIN}${FESTIVALS_INDEX_PATH}#webpage`,
    url: `${PUBLIC_SITE_ORIGIN}${FESTIVALS_INDEX_PATH}`,
    name: "Animation Festival Winners",
    description: DESCRIPTION,
    inLanguage: "en",
    isPartOf: { "@id": `${PUBLIC_SITE_ORIGIN}/#website` },
    mainEntity: {
      "@id": `${PUBLIC_SITE_ORIGIN}${FESTIVALS_INDEX_PATH}#itemlist`,
    },
  };
  if (primaryImage) {
    webpage.primaryImageOfPage = primaryImage;
    webpage.image = primaryImage;
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      webpage,
      {
        "@type": "ItemList",
        "@id": `${PUBLIC_SITE_ORIGIN}${FESTIVALS_INDEX_PATH}#itemlist`,
        name: "Animation Festival Winners",
        numberOfItems: festivals.length,
        itemListOrder: "https://schema.org/ItemListOrderAscending",
        itemListElement: festivals.map((festival, index) => {
          const url = `${PUBLIC_SITE_ORIGIN}${festival.href}`;
          const image = absolutizeJsonLdUrl(
            PUBLIC_SITE_ORIGIN,
            festival.coverPosterUrl
          );
          /** @type {Record<string, unknown>} */
          const item: Record<string, unknown> = {
            "@type": "CollectionPage",
            "@id": `${url}#webpage`,
            url,
            name: festival.title,
            description: festival.description,
          };
          if (image) {
            item.primaryImageOfPage = image;
            item.image = image;
          }
          return {
            "@type": "ListItem",
            position: index + 1,
            url,
            name: festival.title,
            item,
          };
        }),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${PUBLIC_SITE_ORIGIN}${FESTIVALS_INDEX_PATH}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: `${PUBLIC_SITE_ORIGIN}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Festivals",
            item: `${PUBLIC_SITE_ORIGIN}${FESTIVALS_INDEX_PATH}`,
          },
        ],
      },
    ],
  };
}

export const revalidate = 86400;

export default async function FestivalsIndexPage({
  viewer = false,
}: PublicScreenProps = {}) {
  const [covers, catalogUpdatedLabel, auth] = await Promise.all([
    loadGuideCoverFilms(
      PUBLIC_FESTIVAL_AWARD_LINKS.map((festival) => festival.coverTitle)
    ),
    loadCatalogUpdatedLabel(),
    viewer ? getAuthUserSummary() : Promise.resolve(null),
  ]);

  const festivals = PUBLIC_FESTIVAL_AWARD_LINKS.map((festival) => {
    const film = findGuideFilmByTitle(covers.films, festival.coverTitle);

    return {
      slug: festival.slug,
      href: festival.href,
      title: festival.title,
      description: festival.description,
      country: festival.country,
      coverPosterUrl: film ? getFilmPosterUrl(film) : null,
    };
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildFestivalsIndexJsonLd(festivals)),
        }}
      />
      <FestivalsIndexClient
        auth={auth}
        festivals={festivals}
        catalogUpdatedLabel={catalogUpdatedLabel}
      />
    </>
  );
}
