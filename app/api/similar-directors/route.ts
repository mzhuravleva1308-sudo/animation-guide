import { NextResponse } from "next/server";
import { getAuthUserSummary } from "@/lib/auth/session";
import { loadSimilarDirectorMatches } from "@/lib/load-similar-director-film-ids";
import { MEDIA_TYPE } from "@/lib/media-type";
import { getAdminSupabase } from "@/lib/supabase/admin";
import { canAccessSimilarDirectors } from "@/lib/similar-directors-access.mjs";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await getAuthUserSummary();
  if (!auth?.profile?.id || !canAccessSimilarDirectors(auth.email)) {
    return NextResponse.json({ filmIds: [], matchesByFilmId: {} });
  }

  const admin = getAdminSupabase();
  const { data, error } = await admin
    .from("film_ratings")
    .select("film_id, rating")
    .eq("profile_id", auth.profile.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const matches = await loadSimilarDirectorMatches({
    email: auth.email,
    mediaType: MEDIA_TYPE.animation,
    ratings: data ?? [],
  });

  return NextResponse.json(matches);
}
