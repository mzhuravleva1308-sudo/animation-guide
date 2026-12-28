import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE } from "@/lib/guides/michael-dudok-de-wit-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE.metaDescription ??
  MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE.documentTitle ?? MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE.h1,
  });
}

export default function MichaelDudokDeWitMoviesGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={MICHAEL_DUDOK_DE_WIT_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
