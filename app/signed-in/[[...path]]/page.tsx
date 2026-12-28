import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  loadPublicScreen,
  publicPathFromSegments,
} from "@/lib/public-ondemand-screens";
import type { PublicScreenSearchParams } from "@/lib/public-screen-props";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type ViewerCatchAllProps = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<PublicScreenSearchParams>;
};

export async function generateMetadata({
  params,
}: ViewerCatchAllProps): Promise<Metadata> {
  const pathname = publicPathFromSegments((await params).path);
  const screen = await loadPublicScreen(pathname);
  if (!screen) {
    return { robots: { index: false, follow: false } };
  }
  const metadata = screen.generateMetadata
    ? await screen.generateMetadata()
    : (screen.metadata ?? {});
  return {
    ...metadata,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ViewerCatchAllPage({
  params,
  searchParams,
}: ViewerCatchAllProps) {
  const pathname = publicPathFromSegments((await params).path);
  const screen = await loadPublicScreen(pathname);
  if (!screen) {
    notFound();
  }

  const Screen = screen.default;
  return <Screen viewer searchParams={await searchParams} />;
}
