import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { SYLVAIN_CHOMET_MOVIES_GUIDE } from "@/lib/guides/sylvain-chomet-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${SYLVAIN_CHOMET_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  SYLVAIN_CHOMET_MOVIES_GUIDE.metaDescription ??
  SYLVAIN_CHOMET_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: SYLVAIN_CHOMET_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      SYLVAIN_CHOMET_MOVIES_GUIDE.documentTitle ??
      SYLVAIN_CHOMET_MOVIES_GUIDE.h1,
  });
}

export default function SylvainChometMoviesGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={SYLVAIN_CHOMET_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
