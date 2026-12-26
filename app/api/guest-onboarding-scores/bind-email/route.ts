import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  isValidAuthEmail,
  normalizeAuthEmail,
} from "@/lib/auth/magic-link-auth";
import { bindGuestOnboardingToNewSignupEmail } from "@/lib/guest-onboarding-scores";
import { readPendingOnboardingRatingsFromCookies } from "@/lib/pending-onboarding-ratings";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { email?: unknown };
  try {
    body = (await request.json()) as { email?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const email =
    typeof body.email === "string" ? normalizeAuthEmail(body.email) : "";
  if (!isValidAuthEmail(email)) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }

  const pending = readPendingOnboardingRatingsFromCookies(
    (await cookies()).getAll()
  );
  if (!pending) {
    return NextResponse.json({ ok: true, bound: false });
  }

  try {
    const result = await bindGuestOnboardingToNewSignupEmail({
      pending,
      email,
    });
    return NextResponse.json({ ok: true, bound: result.bound });
  } catch (error) {
    console.error("[guest-onboarding-scores] email bind failed", {
      message:
        error instanceof Error
          ? error.message
          : error && typeof error === "object" && "message" in error
            ? String(error.message)
            : "unknown error",
    });
    return NextResponse.json(
      { error: "Could not save onboarding likes" },
      { status: 500 }
    );
  }
}
