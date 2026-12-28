import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { FILMS_LIKE_CORALINE_GUIDE } from "@/lib/guides/films-like-coraline.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${FILMS_LIKE_CORALINE_GUIDE.slug}`;
const DESCRIPTION =
  FILMS_LIKE_CORALINE_GUIDE.metaDescription ??
  FILMS_LIKE_CORALINE_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: FILMS_LIKE_CORALINE_GUIDE,
    path: PATH,
    description: DESCRIPTION,
  });
}

export default function FilmsLikeCoralineGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={FILMS_LIKE_CORALINE_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
