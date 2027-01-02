import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import {
  ANIMATION_FILMMAKERS_GUIDE,
  getAnimationFilmmakersGuide,
} from "@/lib/guides/animation-filmmakers.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

const path = `/guides/${ANIMATION_FILMMAKERS_GUIDE.slug}`;
const description =
  ANIMATION_FILMMAKERS_GUIDE.metaDescription ?? ANIMATION_FILMMAKERS_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: ANIMATION_FILMMAKERS_GUIDE,
    path,
    description,
    titleH1:
      ANIMATION_FILMMAKERS_GUIDE.documentTitle ?? ANIMATION_FILMMAKERS_GUIDE.h1,
  });
}

export default function AnimationFilmmakersGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={getAnimationFilmmakersGuide()}
      path={path}
      description={description}
    />
  );
}