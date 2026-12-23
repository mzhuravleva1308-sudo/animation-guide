import type { SupabaseClient } from "@supabase/supabase-js";
import type { PendingOnboardingRatings } from "@/lib/pending-onboarding-ratings";

export async function applyPendingOnboardingRatingsWithClient(
  supabase: SupabaseClient,
  profileId: string,
  pending: PendingOnboardingRatings
): Promise<{ error: string | null }> {
  const updatedAt = new Date().toISOString();
  const rows = pending.filmIds.map((filmId) => ({
    film_id: filmId,
    profile_id: profileId,
    rating: pending.rating,
    updated_at: updatedAt,
  }));

  const { error } = await supabase.from("film_ratings").upsert(rows, {
    onConflict: "film_id,profile_id",
  });

  return { error: error?.message ?? null };
}
