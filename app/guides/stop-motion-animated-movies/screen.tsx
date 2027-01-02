import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { STOP_MOTION_ANIMATED_MOVIES_GUIDE } from "@/lib/guides/stop-motion-animated-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

const guide = STOP_MOTION_ANIMATED_MOVIES_GUIDE;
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

export default function StopMotionAnimatedMoviesGuidePage({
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