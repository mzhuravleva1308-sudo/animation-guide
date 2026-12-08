import { NextResponse } from "next/server";
import {
  parseMubiFilmSlug,
  resolveMubiTrailerMedia,
} from "@/lib/mubi-trailer-media.mjs";

export const dynamic = "force-dynamic";

/**
 * Resolve a public trailer URL to in-modal playback media.
 * Currently supports Mubi film trailer pages → direct MP4 + poster.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get("url")?.trim() ?? "";
    if (!url) {
      return NextResponse.json({ error: "url is required" }, { status: 400 });
    }

    const slug = parseMubiFilmSlug(url);
    if (!slug) {
      return NextResponse.json(
        { error: "Unsupported trailer URL" },
        { status: 400 }
      );
    }

    const media = await resolveMubiTrailerMedia(slug);
    if (!media) {
      return NextResponse.json(
        { error: "Trailer media unavailable" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        provider: "html5",
        pageUrl: media.pageUrl,
        mediaUrl: media.mediaUrl,
        posterUrl: media.posterUrl,
      },
      {
        headers: {
          // Mubi CDN URLs are stable enough to cache briefly at the edge.
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  } catch (error) {
    console.error("[trailer-media]", error);
    return NextResponse.json(
      { error: "Trailer media lookup failed" },
      { status: 500 }
    );
  }
}
