import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { GINTS_ZILBALODIS_MOVIES_GUIDE } from "@/lib/guides/gints-zilbalodis-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PATH = `/guides/${GINTS_ZILBALODIS_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  GINTS_ZILBALODIS_MOVIES_GUIDE.metaDescription ??
  GINTS_ZILBALODIS_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: GINTS_ZILBALODIS_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      GINTS_ZILBALODIS_MOVIES_GUIDE.documentTitle ??
      GINTS_ZILBALODIS_MOVIES_GUIDE.h1,
  });
}

export default function GintsZilbalodisMoviesGuidePage() {
  return (
    <GuideDocumentPage
      guide={GINTS_ZILBALODIS_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
