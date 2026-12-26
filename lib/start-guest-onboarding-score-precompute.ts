import type { PendingOnboardingRatings } from "@/lib/pending-onboarding-ratings";

export function startGuestOnboardingScorePrecompute(
  pending: PendingOnboardingRatings | null | undefined
): void {
  if (!pending?.id || !pending.filmIds.length) {
    return;
  }

  void fetch("/api/guest-onboarding-scores", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: pending.id,
      filmIds: pending.filmIds,
      rating: pending.rating,
    }),
    keepalive: true,
  }).catch((error) => {
    console.error("[guest-onboarding] score precompute failed to start", error);
  });
}

export async function bindGuestOnboardingEmailForSession(
  email: string
): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return;
  }

  try {
    const response = await fetch("/api/guest-onboarding-scores/bind-email", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: normalized }),
    });
    if (!response.ok) {
      console.error("[guest-onboarding] email bind failed", {
        status: response.status,
      });
    }
  } catch (error) {
    console.error("[guest-onboarding] email bind failed", error);
  }
}

export function attachGuestOnboardingScoresForSession(jobId: string): void {
  if (!jobId) {
    return;
  }

  void fetch("/api/guest-onboarding-scores/attach", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ id: jobId }),
  }).catch((error) => {
    console.error("[guest-onboarding] score attach failed", error);
  });
}
