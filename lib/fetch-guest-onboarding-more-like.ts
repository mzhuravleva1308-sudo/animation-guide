import type { Film } from "@/types/film";

export async function fetchGuestOnboardingMoreLikeFilms(
  filmId: string
): Promise<Film[]> {
  const id = filmId.trim();
  if (!id) {
    return [];
  }

  const response = await fetch(
    `/api/guest-onboarding-more-like?filmId=${encodeURIComponent(id)}`
  );
  if (!response.ok) {
    return [];
  }

  const payload = (await response.json()) as { films?: Film[] };
  return Array.isArray(payload.films) ? payload.films : [];
}
