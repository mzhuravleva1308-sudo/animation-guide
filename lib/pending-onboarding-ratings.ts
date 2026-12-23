import {
  clearPendingOnboardingRatings,
  createPendingOnboardingRatings,
  markPendingOnboardingRatingsApplied,
  parsePendingOnboardingRatings,
  PENDING_ONBOARDING_RATINGS_COOKIE_NAME,
  readPendingOnboardingRatings,
  storePendingOnboardingRatings,
} from "@/lib/pending-onboarding-ratings-core.mjs";

export type PendingOnboardingRatings = {
  id: string;
  filmIds: string[];
  rating: number;
};

export {
  PENDING_ONBOARDING_RATINGS_COOKIE_NAME,
  parsePendingOnboardingRatings,
};

function getPendingOnboardingStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function storePendingOnboardingRatingsCookie(
  pending: PendingOnboardingRatings
): void {
  if (typeof document === "undefined") {
    return;
  }

  const value = encodeURIComponent(JSON.stringify(pending));
  document.cookie = `${PENDING_ONBOARDING_RATINGS_COOKIE_NAME}=${value}; Path=/; Max-Age=3600; SameSite=Lax`;
}

export function clearPendingOnboardingRatingsCookie(): void {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${PENDING_ONBOARDING_RATINGS_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function readPendingOnboardingRatingsFromCookies(
  cookies: Array<{ name: string; value: string }>
): PendingOnboardingRatings | null {
  const cookie = cookies.find(
    (entry) => entry.name === PENDING_ONBOARDING_RATINGS_COOKIE_NAME
  );

  if (!cookie?.value) {
    return null;
  }

  try {
    return parsePendingOnboardingRatings(
      JSON.parse(decodeURIComponent(cookie.value))
    );
  } catch {
    return null;
  }
}

export function storePendingOnboardingRatingsForSession(
  filmIds: Iterable<string>
): PendingOnboardingRatings | null {
  const pending = createPendingOnboardingRatings(filmIds);
  if (!pending) {
    return null;
  }

  storePendingOnboardingRatings(getPendingOnboardingStorage(), pending);
  storePendingOnboardingRatingsCookie(pending);
  return pending;
}

export function readPendingOnboardingRatingsFromSession(): PendingOnboardingRatings | null {
  return readPendingOnboardingRatings(getPendingOnboardingStorage());
}

export function clearPendingOnboardingRatingsFromSession(): void {
  clearPendingOnboardingRatings(getPendingOnboardingStorage());
  clearPendingOnboardingRatingsCookie();
}

export function markPendingOnboardingRatingsAppliedForSession(
  pendingId: string
): void {
  markPendingOnboardingRatingsApplied(getPendingOnboardingStorage(), pendingId);
  clearPendingOnboardingRatingsCookie();
}
