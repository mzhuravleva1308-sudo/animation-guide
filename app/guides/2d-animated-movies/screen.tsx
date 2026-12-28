import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { TWO_D_ANIMATED_MOVIES_GUIDE } from "@/lib/guides/2d-animated-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${TWO_D_ANIMATED_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  TWO_D_ANIMATED_MOVIES_GUIDE.metaDescription ??
  TWO_D_ANIMATED_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: TWO_D_ANIMATED_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
  });
}

export default function TwoDAnimatedMoviesGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={TWO_D_ANIMATED_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
