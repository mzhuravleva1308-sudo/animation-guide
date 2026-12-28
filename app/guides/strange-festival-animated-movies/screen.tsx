import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE } from "@/lib/guides/strange-festival-animated-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.metaDescription ??
  STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.documentTitle ??
      STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE.h1,
  });
}

export default function StrangeFestivalAnimatedMoviesGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={STRANGE_FESTIVAL_ANIMATED_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
