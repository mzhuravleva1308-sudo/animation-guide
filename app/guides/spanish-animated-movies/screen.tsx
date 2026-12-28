import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { SPANISH_ANIMATED_MOVIES_GUIDE } from "@/lib/guides/spanish-animated-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${SPANISH_ANIMATED_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  SPANISH_ANIMATED_MOVIES_GUIDE.metaDescription ??
  SPANISH_ANIMATED_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: SPANISH_ANIMATED_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      SPANISH_ANIMATED_MOVIES_GUIDE.documentTitle ??
      SPANISH_ANIMATED_MOVIES_GUIDE.h1,
  });
}

export default function SpanishAnimatedMoviesGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={SPANISH_ANIMATED_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
