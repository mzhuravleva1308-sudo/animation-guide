import type { Metadata } from "next";
import GuideDocumentPage from "@/components/guides/GuideDocumentPage";
import { CLAUDE_BARRAS_MOVIES_GUIDE } from "@/lib/guides/claude-barras-movies.mjs";
import { buildGuideRouteMetadata } from "@/lib/guides/guide-document-seo";

export const revalidate = 86400;

const PATH = `/guides/${CLAUDE_BARRAS_MOVIES_GUIDE.slug}`;
const DESCRIPTION =
  CLAUDE_BARRAS_MOVIES_GUIDE.metaDescription ??
  CLAUDE_BARRAS_MOVIES_GUIDE.intro[0];

export async function generateMetadata(): Promise<Metadata> {
  return buildGuideRouteMetadata({
    guide: CLAUDE_BARRAS_MOVIES_GUIDE,
    path: PATH,
    description: DESCRIPTION,
    titleH1:
      CLAUDE_BARRAS_MOVIES_GUIDE.documentTitle ?? CLAUDE_BARRAS_MOVIES_GUIDE.h1,
  });
}

export default function ClaudeBarrasMoviesGuidePage({
  viewer = false,
}: {
  viewer?: boolean;
} = {}) {
  return (
    <GuideDocumentPage
      viewer={viewer}
      guide={CLAUDE_BARRAS_MOVIES_GUIDE}
      path={PATH}
      description={DESCRIPTION}
    />
  );
}
