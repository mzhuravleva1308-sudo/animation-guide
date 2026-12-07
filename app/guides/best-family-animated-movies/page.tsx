import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { BEST_FAMILY_ANIMATED_MOVIES_GUIDE } from "@/lib/guides/best-family-animated-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PATH = `/guides/${BEST_FAMILY_ANIMATED_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  BEST_FAMILY_ANIMATED_MOVIES_GUIDE.metaDescription ??
  BEST_FAMILY_ANIMATED_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: BEST_FAMILY_ANIMATED_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
  });
}

export default function BestFamilyAnimatedMoviesGuidePage() {
  return (
    <GuideDocumentPage
      guide={BEST_FAMILY_ANIMATED_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
