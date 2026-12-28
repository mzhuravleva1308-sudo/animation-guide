import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { SAD_ANIMATED_MOVIES_GUIDE } from "@/lib/guides/sad-animated-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${SAD_ANIMATED_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  SAD_ANIMATED_MOVIES_GUIDE.metaDescription ??
  SAD_ANIMATED_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: SAD_ANIMATED_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
  });
}

export default function SadAnimatedMoviesGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={SAD_ANIMATED_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
