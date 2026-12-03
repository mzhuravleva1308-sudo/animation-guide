import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { FUNNY_ANIMATED_MOVIES_GUIDE } from "@/lib/guides/funny-animated-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PATH = `/guides/${FUNNY_ANIMATED_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  FUNNY_ANIMATED_MOVIES_GUIDE.metaDescription ??
  FUNNY_ANIMATED_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: FUNNY_ANIMATED_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
  });
}

export default function FunnyAnimatedMoviesGuidePage() {
  return (
    <GuideDocumentPage
      guide={FUNNY_ANIMATED_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
