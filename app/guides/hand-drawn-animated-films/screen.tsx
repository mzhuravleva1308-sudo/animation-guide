import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { HAND_DRAWN_ANIMATED_FILMS_GUIDE } from "@/lib/guides/hand-drawn-animated-films.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

const guide = HAND_DRAWN_ANIMATED_FILMS_GUIDE;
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

export default function HandDrawnAnimatedFilmsGuidePage({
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
    />
  );
}