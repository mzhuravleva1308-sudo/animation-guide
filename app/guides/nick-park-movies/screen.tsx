import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { NICK_PARK_MOVIES_GUIDE } from "@/lib/guides/nick-park-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

const PATH = `/guides/${NICK_PARK_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  NICK_PARK_MOVIES_GUIDE.metaDescription ??
  NICK_PARK_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: NICK_PARK_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      NICK_PARK_MOVIES_GUIDE.documentTitle ?? NICK_PARK_MOVIES_GUIDE.h1,
  });
}

export default function NickParkMoviesGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={NICK_PARK_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
