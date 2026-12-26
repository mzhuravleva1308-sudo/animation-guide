import {
  clearPendingOnboardingRatings,
  createPendingOnboardingRatings,
  markPendingOnboardingRatingsApplied,
  parsePendingOnboardingRatings,
  PENDING_ONBOARDING_RATINGS_COOKIE_NAME,
  readAppliedPendingOnboardingRatingsId,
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

function samePendingFilmIds(
  left: readonly string[],
  right: readonly string[]
): boolean {
  if (left.length !== right.length) {
    return false;
  }

  const rightIds = new Set(right);
  return left.every((filmId) => rightIds.has(filmId));
}

export function storePendingOnboardingRatingsForSession(
  filmIds: Iterable<string>
): PendingOnboardingRatings | null {
  const nextPending = createPendingOnboardingRatings(filmIds);
  if (!nextPending) {
    return null;
  }

  const existing = readPendingOnboardingRatings(getPendingOnboardingStorage());
  const pending =
    existing &&
    existing.rating === nextPending.rating &&
    samePendingFilmIds(existing.filmIds, nextPending.filmIds)
      ? existing
      : nextPending;

  storePendingOnboardingRatings(getPendingOnboardingStorage(), pending);
  storePendingOnboardingRatingsCookie(pending);
  return pending;
}

export function readPendingOnboardingRatingsFromSession(): PendingOnboardingRatings | null {
  return readPendingOnboardingRatings(getPendingOnboardingStorage());
}

export function readAppliedPendingOnboardingRatingsIdFromSession(): string | null {
  return readAppliedPendingOnboardingRatingsId(getPendingOnboardingStorage());
}

export function readGuestOnboardingScoreJobIdFromSession(): string | null {
  return (
    readPendingOnboardingRatingsFromSession()?.id ??
    readAppliedPendingOnboardingRatingsIdFromSession()
  );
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
