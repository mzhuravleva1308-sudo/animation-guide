import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  loadPublicScreen,
  publicPathFromSegments,
} from "@/lib/public-ondemand-screens";

/** Safety TTL. Catalog changes invalidate the `public-content` tag on demand. */
export const revalidate = 86400;
export const dynamicParams = true;

/**
 * Skip build-time catalog prerender. Vercel can serve Production runtime reads
 * while `next build` still gets Invalid API key; first request generates HTML,
 * later requests reuse the Full Route Cache.
 */
export function generateStaticParams() {
  return [];
}

type PublicCatchAllProps = {
  params: Promise<{ path?: string[] }>;
};

export async function generateMetadata({
  params,
}: PublicCatchAllProps): Promise<Metadata> {
  const pathname = publicPathFromSegments((await params).path);
  const screen = await loadPublicScreen(pathname);
  if (!screen) {
    return {};
  }
  if (screen.generateMetadata) {
    return screen.generateMetadata();
  }
  return screen.metadata ?? {};
}

export default async function PublicCatchAllPage({
  params,
}: PublicCatchAllProps) {
  const pathname = publicPathFromSegments((await params).path);
  const screen = await loadPublicScreen(pathname);
  if (!screen) {
    notFound();
  }

  const Screen = screen.default;
  return <Screen />;
}
