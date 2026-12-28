import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { ADAM_ELLIOT_MOVIES_GUIDE } from "@/lib/guides/adam-elliot-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${ADAM_ELLIOT_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  ADAM_ELLIOT_MOVIES_GUIDE.metaDescription ?? ADAM_ELLIOT_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: ADAM_ELLIOT_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      ADAM_ELLIOT_MOVIES_GUIDE.documentTitle ?? ADAM_ELLIOT_MOVIES_GUIDE.h1,
  });
}

export default function AdamElliotMoviesGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={ADAM_ELLIOT_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
