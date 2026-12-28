import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE } from "@/lib/guides/films-like-fantastic-mr-fox.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PATH = `/guides/${FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE.slug}`;
const DESCRIPTION =
  FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE.metaDescription ??
  FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE,
    path: PATH,
    description: DESCRIPTION,
  });
}

export default function FilmsLikeFantasticMrFoxGuidePage() {
  return (
    <GuideDocumentPage
      guide={FILMS_LIKE_FANTASTIC_MR_FOX_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
