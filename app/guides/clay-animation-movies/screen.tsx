import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { CLAY_ANIMATION_MOVIES_GUIDE } from "@/lib/guides/clay-animation-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${CLAY_ANIMATION_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  CLAY_ANIMATION_MOVIES_GUIDE.metaDescription ??
  CLAY_ANIMATION_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: CLAY_ANIMATION_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      CLAY_ANIMATION_MOVIES_GUIDE.documentTitle ?? CLAY_ANIMATION_MOVIES_GUIDE.h1,
  });
}

export default function ClayAnimationMoviesGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={CLAY_ANIMATION_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
