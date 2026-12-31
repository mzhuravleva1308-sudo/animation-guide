import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE } from "@/lib/guides/animated-movies-for-ages-7-8.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

const guide = ANIMATED_MOVIES_FOR_AGES_7_8_GUIDE;
const path = `/guides/${guide.slug}`;
const description = guide.metaDescription ?? guide.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({ guide, path, description });
}

export default function AnimatedMoviesForAges78GuidePage({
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
