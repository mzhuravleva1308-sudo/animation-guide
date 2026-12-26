import { NextResponse } from "next/server";
import { requireActingProfileId } from "@/lib/auth/acting-context";
import { parseGuestOnboardingScoreJobId } from "@/lib/guest-onboarding-scores-core.mjs";
import { claimGuestOnboardingScoresForProfile } from "@/lib/guest-onboarding-scores";
import { getAdminSupabase } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const resolved = await requireActingProfileId();
  if (!resolved.ok) {
    return NextResponse.json(
      { error: resolved.error, ...(resolved.code ? { code: resolved.code } : {}) },
      { status: resolved.status }
    );
  }

  let body: { id?: unknown };
  try {
    body = (await request.json()) as { id?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const jobId = parseGuestOnboardingScoreJobId(body.id);
  if (!jobId) {
    return NextResponse.json({ error: "Invalid onboarding score job" }, { status: 400 });
  }

  const admin = getAdminSupabase();
  const { data: job, error } = await admin
    .from("guest_onboarding_score_jobs")
    .select("film_ids")
    .eq("id", jobId)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!job) {
    return NextResponse.json({ ok: true, attached: false, reason: "missing_job" });
  }

  try {
    const result = await claimGuestOnboardingScoresForProfile({
      jobId,
      filmIds: ((job.film_ids as string[] | null) ?? []).map((filmId) =>
        String(filmId)
      ),
      profileId: resolved.profileId,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (attachError) {
    console.error("[guest-onboarding-scores] attach failed", {
      message:
        attachError instanceof Error
          ? attachError.message
          : attachError &&
              typeof attachError === "object" &&
              "message" in attachError
            ? String(attachError.message)
            : "unknown error",
    });
    return NextResponse.json(
      { error: "Could not attach onboarding scores" },
      { status: 500 }
    );
  }
}
