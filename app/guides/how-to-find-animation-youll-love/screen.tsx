import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE } from "@/lib/guides/how-to-find-animation-youll-love.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.slug}`;
const DESCRIPTION =
  HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.metaDescription ??
  HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.documentTitle ??
      HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE.h1,
  });
}

export default function HowToFindAnimationYoullLoveGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={HOW_TO_FIND_ANIMATION_YOULL_LOVE_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
