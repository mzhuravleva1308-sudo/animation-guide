import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { ANIMATION_STYLES_GUIDE } from "@/lib/guides/animation-styles.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${ANIMATION_STYLES_GUIDE.slug}`;
const DESCRIPTION =
  ANIMATION_STYLES_GUIDE.metaDescription ?? ANIMATION_STYLES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: ANIMATION_STYLES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      ANIMATION_STYLES_GUIDE.documentTitle ?? ANIMATION_STYLES_GUIDE.h1,
  });
}

export default function AnimationStylesGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={ANIMATION_STYLES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
