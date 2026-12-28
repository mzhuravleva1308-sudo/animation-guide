import { NextResponse } from "next/server";
import {
  isGuestOnboardingFilmId,
  loadGuestOnboardingMoreLikeFilms,
} from "@/lib/load-guest-onboarding-more-like";

export const dynamic = "force-dynamic";

/**
 * Neighbor posters for one guest-onboarding like.
 * The full pre-saved neighbor map stays on the server.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const filmId = searchParams.get("filmId")?.trim() ?? "";

    if (!isGuestOnboardingFilmId(filmId)) {
      return NextResponse.json({ error: "Invalid filmId" }, { status: 400 });
    }

    const films = await loadGuestOnboardingMoreLikeFilms(filmId);
    return NextResponse.json({ films });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
