import { createCallbackClient } from "@/lib/supabase/callback";
import { applyPendingFilmActionWithClient } from "@/lib/apply-pending-film-action-callback";
import { applyPendingOnboardingRatingsWithClient } from "@/lib/apply-pending-onboarding-ratings-callback";
import {
  claimGuestOnboardingScoresForProfile,
  loadGuestOnboardingBindByEmail,
} from "@/lib/guest-onboarding-scores";
import { autoLinkE2eProfileForAuthUser } from "@/lib/e2e/auto-link-auth-profile";
import {
  formatAuthCallbackError,
  hasPkceVerifierCookie,
  logAuthCallbackError,
} from "@/lib/auth/callback-error";
import { resolveAuthOriginFromRequest } from "@/lib/auth/callback-origin";
import {
  AUTH_NEXT_PATH_COOKIE_NAME,
  resolveAuthCallbackNextPath,
} from "@/lib/auth/auth-next-path";
import {
  normalizeEmailOtpType,
  resolveCallbackMethod,
} from "@/lib/auth/callback-params";
import { ensureAuthProfileForUser } from "@/lib/auth/ensure-auth-profile";
import { notifyNewUserSignup } from "@/lib/auth/notify-new-user-signup.mjs";
import {
  appendAuthCallbackErrorToPath,
  resolvePostAuthRedirectPath,
} from "@/lib/auth/resolve-post-auth-redirect";
import {
  PENDING_FILM_ACTION_COOKIE_NAME,
  readPendingFilmActionFromCookies,
} from "@/lib/pending-film-action";
import {
  PENDING_ONBOARDING_RATINGS_COOKIE_NAME,
  readPendingOnboardingRatingsFromCookies,
} from "@/lib/pending-onboarding-ratings";
import {
  decodePendingFilmActionFromCallback,
  PENDING_FILM_ACTION_QUERY_PARAM,
} from "@/lib/pending-film-action-callback";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

type AuthCallbackFinalizeResult =
  | {
      kind: "success";
      redirectPath: string;
      clearPendingCookie: boolean;
      clearOnboardingCookie: boolean;
    }
  | {
      kind: "profile_error";
      redirectPath: string;
    }
  | {
      kind: "pending_apply_error";
      redirectPath: string;
    };

async function finalizeAuthenticatedCallback(
  request: NextRequest,
  requestUrl: URL,
  nextPath: string,
  authCallbackType: string | null,
  supabase: ReturnType<typeof createCallbackClient>
): Promise<AuthCallbackFinalizeResult | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  await autoLinkE2eProfileForAuthUser(user);

  let profile;
  let profileCreated = false;
  try {
    ({ profile, created: profileCreated } = await ensureAuthProfileForUser(
      supabase,
      user
    ));
  } catch (error) {
    const errorCode =
      error && typeof error === "object" && "code" in error
        ? String(error.code)
        : "profile_provision_failed";

    console.error("[auth/callback] failed to ensure auth profile", {
      userId: user.id,
      errorCode,
      message: error instanceof Error ? error.message : "unknown error",
    });

    return {
      kind: "profile_error",
      redirectPath: appendAuthCallbackErrorToPath(
        nextPath,
        "We signed you in, but couldn't set up your personal guide. Please try again.",
        "profile_provision_failed"
      ),
    };
  }

  if (!profile?.id || !profile.slug) {
    return {
      kind: "profile_error",
      redirectPath: appendAuthCallbackErrorToPath(
        nextPath,
        "We signed you in, but couldn't set up your personal guide. Please try again.",
        "profile_provision_failed"
      ),
    };
  }

  if (profileCreated) {
    await notifyNewUserSignup({ user, profile });
  }

  const cookiePendingOnboarding = readPendingOnboardingRatingsFromCookies(
    request.cookies.getAll()
  );
  let pendingOnboarding = cookiePendingOnboarding;
  if (!pendingOnboarding && profileCreated && user.email) {
    try {
      pendingOnboarding = await loadGuestOnboardingBindByEmail(user.email);
    } catch (error) {
      console.error("[auth/callback] failed to load onboarding email bind", {
        message:
          error instanceof Error
            ? error.message
            : error && typeof error === "object" && "message" in error
              ? String(error.message)
              : "unknown error",
      });
    }
  }
  const pendingAction =
    decodePendingFilmActionFromCallback(
      requestUrl.searchParams.get(PENDING_FILM_ACTION_QUERY_PARAM)
    ) ?? readPendingFilmActionFromCookies(request.cookies.getAll());
  const hadPendingAction = Boolean(pendingAction || pendingOnboarding);

  if (pendingOnboarding) {
    const onboardingResult = await applyPendingOnboardingRatingsWithClient(
      supabase,
      profile.id,
      pendingOnboarding
    );

    if (onboardingResult.error) {
      console.error("[auth/callback] failed to apply pending onboarding ratings", {
        pendingId: pendingOnboarding.id,
        filmCount: pendingOnboarding.filmIds.length,
        message: onboardingResult.error,
      });

      return {
        kind: "pending_apply_error",
        redirectPath: appendAuthCallbackErrorToPath(
          nextPath,
          "We signed you in, but couldn't save your film action. Please try again from the catalog.",
          "pending_action_failed"
        ),
      };
    }

    try {
      await claimGuestOnboardingScoresForProfile({
        jobId: pendingOnboarding.id,
        filmIds: pendingOnboarding.filmIds,
        profileId: profile.id,
      });
    } catch (error) {
      console.error("[auth/callback] failed to attach guest onboarding scores", {
        pendingId: pendingOnboarding.id,
        profileId: profile.id,
        message:
          error instanceof Error
            ? error.message
            : error && typeof error === "object" && "message" in error
              ? String(error.message)
              : "unknown error",
      });
    }
  }

  if (pendingAction) {
    const result = await applyPendingFilmActionWithClient(
      supabase,
      profile.id,
      pendingAction
    );

    if (result.error) {
      console.error("[auth/callback] failed to apply pending film action", {
        actionId: pendingAction.id,
        actionType: pendingAction.type,
        message: result.error,
      });

      return {
        kind: "pending_apply_error",
        redirectPath: appendAuthCallbackErrorToPath(
          nextPath,
          "We signed you in, but couldn't save your film action. Please try again from the catalog.",
          "pending_action_failed"
        ),
      };
    }
  }

  return {
    kind: "success",
    redirectPath: resolvePostAuthRedirectPath({
      nextPath,
      hadPendingAction,
      authCallbackType,
    }),
    clearPendingCookie: Boolean(pendingAction),
    clearOnboardingCookie: Boolean(cookiePendingOnboarding),
  };
}

function buildLoginErrorRedirect(
  origin: string,
  userMessage: string,
  authErrorCode?: string | null
) {
  const loginUrl = new URL("/login", origin);
  loginUrl.searchParams.set("error", userMessage);

  if (authErrorCode) {
    loginUrl.searchParams.set("auth_error", authErrorCode);
  }

  return NextResponse.redirect(loginUrl);
}

function applyFinalizeResultToResponse(
  response: NextResponse,
  origin: string,
  nextPath: string,
  result: AuthCallbackFinalizeResult | null
) {
  const redirectPath = result?.redirectPath ?? nextPath;

  response.headers.set("Location", new URL(redirectPath, origin).toString());

  if (result?.kind === "success" && result.clearPendingCookie) {
    response.cookies.set(PENDING_FILM_ACTION_COOKIE_NAME, "", {
      path: "/",
      maxAge: 0,
    });
  }

  if (result?.kind === "success" && result.clearOnboardingCookie) {
    response.cookies.set(PENDING_ONBOARDING_RATINGS_COOKIE_NAME, "", {
      path: "/",
      maxAge: 0,
    });
  }
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const next = resolveAuthCallbackNextPath(
    requestUrl.searchParams.get("next"),
    request.cookies.getAll()
  );
  const origin = resolveAuthOriginFromRequest(
    request,
    process.env.NEXT_PUBLIC_SITE_URL
  );
  const callback = resolveCallbackMethod(requestUrl.searchParams);

  if (callback.method === "missing") {
    console.error("[auth/callback] missing callback parameters", {
      origin,
      callbackHost: requestUrl.host,
      hasTokenHash: requestUrl.searchParams.has("token_hash"),
      hasType: requestUrl.searchParams.has("type"),
      hasCode: requestUrl.searchParams.has("code"),
    });

    return buildLoginErrorRedirect(
      origin,
      "Missing authentication parameters.",
      "missing_callback_params"
    );
  }

  const successRedirect = NextResponse.redirect(new URL(next, origin));
  successRedirect.cookies.set(AUTH_NEXT_PATH_COOKIE_NAME, "", {
    path: "/",
    maxAge: 0,
  });
  const supabase = createCallbackClient(request, successRedirect);

  if (callback.method === "verify_otp") {
    const otpType = normalizeEmailOtpType(callback.otpType);

    if (!otpType) {
      return buildLoginErrorRedirect(
        origin,
        "Invalid sign-in link.",
        "invalid_otp_type"
      );
    }

    const { error } = await supabase.auth.verifyOtp({
      token_hash: callback.tokenHash,
      type: otpType as EmailOtpType,
    });

    if (error) {
      logAuthCallbackError(error, {
        origin,
        callbackHost: requestUrl.host,
        method: "verify_otp",
        otpType,
      });

      return buildLoginErrorRedirect(
        origin,
        formatAuthCallbackError(error),
        error.code
      );
    }

    const finalizeResult = await finalizeAuthenticatedCallback(
      request,
      requestUrl,
      next,
      otpType,
      supabase
    );
    applyFinalizeResultToResponse(successRedirect, origin, next, finalizeResult);

    return successRedirect;
  }

  const hasCodeVerifierCookie = hasPkceVerifierCookie(request);
  const { error } = await supabase.auth.exchangeCodeForSession(callback.code);

  if (error) {
    logAuthCallbackError(error, {
      origin,
      callbackHost: requestUrl.host,
      method: "exchange_code",
      hasCodeVerifierCookie,
    });

    return buildLoginErrorRedirect(
      origin,
      formatAuthCallbackError(error),
      error.code
    );
  }

  const finalizeResult = await finalizeAuthenticatedCallback(
    request,
    requestUrl,
    next,
    null,
    supabase
  );
  applyFinalizeResultToResponse(successRedirect, origin, next, finalizeResult);

  return successRedirect;
}
