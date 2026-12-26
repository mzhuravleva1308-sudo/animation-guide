import { after, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  enqueueGuestOnboardingScoreJob,
  processGuestOnboardingScoreJob,
} from "@/lib/guest-onboarding-scores";
import {
  guestOnboardingFilmIdsMatch,
  parseGuestOnboardingScoreRequest,
} from "@/lib/guest-onboarding-scores-core.mjs";
import { readPendingOnboardingRatingsFromCookies } from "@/lib/pending-onboarding-ratings";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = parseGuestOnboardingScoreRequest(body);
  if (!parsed) {
    return NextResponse.json(
      { error: "Invalid onboarding scores request" },
      { status: 400 }
    );
  }

  const pending = readPendingOnboardingRatingsFromCookies(
    (await cookies()).getAll()
  );
  if (
    !pending ||
    pending.id !== parsed.id ||
    pending.rating !== parsed.rating ||
    !guestOnboardingFilmIdsMatch(pending.filmIds, parsed.filmIds)
  ) {
    return NextResponse.json(
      { error: "Onboarding likes are missing" },
      { status: 403 }
    );
  }

  try {
    const result = await enqueueGuestOnboardingScoreJob(parsed);
    if (!result.ok || !result.id) {
      return NextResponse.json(
        { error: result.error ?? "Could not start onboarding scores" },
        { status: 400 }
      );
    }

    const jobId = result.id;
    after(async () => {
      try {
        await processGuestOnboardingScoreJob(jobId);
      } catch (error) {
        console.error("[guest-onboarding-scores] precompute failed", {
          jobId,
          error,
        });
      }
    });

    return NextResponse.json({ ok: true, status: result.status, id: result.id });
  } catch (error) {
    console.error("[guest-onboarding-scores] enqueue failed", error);
    return NextResponse.json(
      { error: "Could not start onboarding scores" },
      { status: 500 }
    );
  }
}
