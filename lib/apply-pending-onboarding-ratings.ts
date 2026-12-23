import { persistFilmRating } from "@/lib/film-profile-mutations";
import {
  markPendingOnboardingRatingsApplied,
  readPendingOnboardingRatings,
  shouldApplyPendingOnboardingRatings,
} from "@/lib/pending-onboarding-ratings-core.mjs";
import type { PendingOnboardingRatings } from "@/lib/pending-onboarding-ratings";
import {
  clearPendingOnboardingRatingsCookie,
  markPendingOnboardingRatingsAppliedForSession,
} from "@/lib/pending-onboarding-ratings";

export type ApplyPendingOnboardingRatingsResult =
  | { status: "none" }
  | { status: "already_applied"; pendingId: string }
  | { status: "applied"; pending: PendingOnboardingRatings }
  | {
      status: "error";
      pending: PendingOnboardingRatings;
      message: string;
    };

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export async function applyPendingOnboardingRatings({
  storage = getSessionStorage(),
}: {
  storage?: Storage | null;
} = {}): Promise<ApplyPendingOnboardingRatingsResult> {
  const pending = readPendingOnboardingRatings(storage);

  if (!pending) {
    return { status: "none" };
  }

  if (!shouldApplyPendingOnboardingRatings(storage, pending)) {
    clearPendingOnboardingRatingsCookie();
    return { status: "already_applied", pendingId: pending.id };
  }

  for (const filmId of pending.filmIds) {
    const mutationResult = await persistFilmRating({
      filmId,
      rating: pending.rating,
    });

    if (mutationResult.error) {
      return {
        status: "error",
        pending,
        message: mutationResult.error.message,
      };
    }
  }

  markPendingOnboardingRatingsApplied(storage, pending.id);
  markPendingOnboardingRatingsAppliedForSession(pending.id);

  return { status: "applied", pending };
}
