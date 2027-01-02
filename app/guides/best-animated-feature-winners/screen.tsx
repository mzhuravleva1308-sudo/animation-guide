import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { BEST_ANIMATED_FEATURE_WINNERS_GUIDE } from "@/lib/guides/best-animated-feature-winners.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";
import { FESTIVALS_INDEX_PATH } from "@/lib/festivals/public-festival-paths.mjs";

const guide = BEST_ANIMATED_FEATURE_WINNERS_GUIDE;
const path = `/guides/${guide.slug}`;
const description = guide.metaDescription ?? guide.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide,
    path,
    description,
    titleH1: guide.documentTitle ?? guide.h1,
  });
}

export default function BestAnimatedFeatureWinnersGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={guide}
      path={path}
      description={description}
      sectionLink={{ href: FESTIVALS_INDEX_PATH, label: "Festivals" }}
    />
  );
}