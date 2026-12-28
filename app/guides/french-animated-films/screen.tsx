import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { FRENCH_ANIMATED_FILMS_GUIDE } from "@/lib/guides/french-animated-films.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${FRENCH_ANIMATED_FILMS_GUIDE.slug}`;
const DESCRIPTION =
  FRENCH_ANIMATED_FILMS_GUIDE.metaDescription ??
  FRENCH_ANIMATED_FILMS_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: FRENCH_ANIMATED_FILMS_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      FRENCH_ANIMATED_FILMS_GUIDE.documentTitle ?? FRENCH_ANIMATED_FILMS_GUIDE.h1,
  });
}

export default function FrenchAnimatedFilmsGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={FRENCH_ANIMATED_FILMS_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
