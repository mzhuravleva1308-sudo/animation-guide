import "server-only";

import {
  calculateAllProfileScoreArtifacts,
  getAllFilms,
} from "@/scripts/rebuild-profile-film-scores.mjs";
import { computeGuestOnboardingTasteCores } from "@/lib/guest-onboarding-taste-cores.mjs";
import {
  guestOnboardingFilmIdsMatch,
  parseGuestOnboardingScoreRequest,
} from "@/lib/guest-onboarding-scores-core.mjs";
import { getAdminSupabase } from "@/lib/supabase/admin";

const SCORE_INSERT_BATCH_SIZE = 200;
const GUEST_SCORE_PROFILE = {
  id: "00000000-0000-4000-8000-000000000000",
  slug: "guest-onboarding",
  name: "guest-onboarding",
};

const GUEST_ONBOARDING_EMAIL_BIND_TTL_MS = 60 * 60 * 1000;

type GuestScoreJobRow = {
  id: string;
  film_ids: string[] | null;
  rating: number;
  film_ids_key: string;
  status: string;
  generation: number;
  claimed_profile_id: string | null;
  signup_email?: string | null;
  signup_email_bound_at?: string | null;
};

function asFilmIds(value: string[] | null | undefined): string[] {
  return (value ?? []).map((filmId) => String(filmId).toLowerCase());
}

function formatGuestScoreError(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (error && typeof error === "object") {
    const record = error as {
      message?: unknown;
      details?: unknown;
      hint?: unknown;
      code?: unknown;
    };
    const parts = [
      typeof record.message === "string" ? record.message : null,
      typeof record.details === "string" ? record.details : null,
      typeof record.hint === "string" ? record.hint : null,
      typeof record.code === "string" ? `code=${record.code}` : null,
    ].filter(Boolean);
    if (parts.length > 0) {
      return parts.join(" | ");
    }
    try {
      return JSON.stringify(error);
    } catch {
      return "Unknown guest score error";
    }
  }
  return String(error);
}

async function loadJob(jobId: string): Promise<GuestScoreJobRow | null> {
  const admin = getAdminSupabase();
  const { data, error } = await admin
    .from("guest_onboarding_score_jobs")
    .select(
      "id, film_ids, rating, film_ids_key, status, generation, claimed_profile_id, signup_email, signup_email_bound_at"
    )
    .eq("id", jobId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data as GuestScoreJobRow | null) ?? null;
}

async function replaceGuestScoreRows(
  jobId: string,
  scoreRows: Array<{
    film_id: string;
    emotional_score: number;
    material_score: number;
    visual_world_score?: number;
    storytelling_score?: number;
    score_mode?: string;
    source_media?: string;
    computed_at?: string;
  }>
) {
  const admin = getAdminSupabase();
  const { error: deleteError } = await admin
    .from("guest_onboarding_film_scores")
    .delete()
    .eq("job_id", jobId);

  if (deleteError) {
    throw deleteError;
  }

  for (let index = 0; index < scoreRows.length; index += SCORE_INSERT_BATCH_SIZE) {
    const batch = scoreRows
      .slice(index, index + SCORE_INSERT_BATCH_SIZE)
      .map((row) => ({
        job_id: jobId,
        film_id: row.film_id,
        emotional_score: row.emotional_score,
        material_score: row.material_score,
        visual_world_score: row.visual_world_score ?? 0,
        storytelling_score: row.storytelling_score ?? 0,
        score_mode: row.score_mode ?? "native_3axis",
        source_media: row.source_media ?? "animation",
        computed_at: row.computed_at ?? new Date().toISOString(),
      }));

    const { error } = await admin.from("guest_onboarding_film_scores").insert(batch);
    if (error) {
      throw error;
    }
  }
}

async function countProfileScores(profileId: string): Promise<number> {
  const admin = getAdminSupabase();
  const { count, error } = await admin
    .from("profile_film_scores")
    .select("film_id", { count: "exact", head: true })
    .eq("profile_id", profileId);

  if (error) {
    throw error;
  }

  return count ?? 0;
}

async function loadGuestScoreRows(jobId: string) {
  const admin = getAdminSupabase();
  const pageSize = 1000;
  const rows: Array<{
    film_id: string;
    emotional_score: number;
    material_score: number;
    visual_world_score: number | null;
    storytelling_score: number | null;
    score_mode: string | null;
    source_media: string | null;
    computed_at: string | null;
  }> = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await admin
      .from("guest_onboarding_film_scores")
      .select(
        "film_id, emotional_score, material_score, visual_world_score, storytelling_score, score_mode, source_media, computed_at"
      )
      .eq("job_id", jobId)
      .order("film_id")
      .range(from, from + pageSize - 1);

    if (error) {
      throw error;
    }

    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) {
      break;
    }
  }

  return rows;
}

async function loadProfileRatingFilmIds(profileId: string): Promise<string[]> {
  const admin = getAdminSupabase();
  const { data, error } = await admin
    .from("film_ratings")
    .select("film_id")
    .eq("profile_id", profileId);

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => String(row.film_id).toLowerCase());
}

export async function attachGuestOnboardingScoresToProfile({
  jobId,
  profileId,
}: {
  jobId: string;
  profileId: string;
}): Promise<{ attached: boolean; reason: string }> {
  const job = await loadJob(jobId);
  if (!job) {
    return { attached: false, reason: "missing_job" };
  }

  if (job.status !== "completed") {
    return { attached: false, reason: "not_ready" };
  }

  const jobFilmIds = asFilmIds(job.film_ids);
  const profileFilmIds = await loadProfileRatingFilmIds(profileId);
  if (!guestOnboardingFilmIdsMatch(jobFilmIds, profileFilmIds)) {
    return { attached: false, reason: "ratings_mismatch" };
  }

  const scoreRows = await loadGuestScoreRows(jobId);
  if (!scoreRows.length) {
    return { attached: false, reason: "empty_scores" };
  }

  if ((await countProfileScores(profileId)) >= scoreRows.length) {
    return { attached: false, reason: "profile_already_scored" };
  }

  const admin = getAdminSupabase();
  for (let index = 0; index < scoreRows.length; index += SCORE_INSERT_BATCH_SIZE) {
    const batch = scoreRows.slice(index, index + SCORE_INSERT_BATCH_SIZE).map((row) => ({
      profile_id: profileId,
      film_id: row.film_id,
      emotional_score: row.emotional_score,
      material_score: row.material_score,
      visual_world_score: row.visual_world_score ?? 0,
      storytelling_score: row.storytelling_score ?? 0,
      score_mode: row.score_mode ?? "native_3axis",
      source_media: row.source_media ?? "animation",
      computed_at: row.computed_at,
    }));

    const { error: upsertError } = await admin
      .from("profile_film_scores")
      .upsert(batch, {
        onConflict: "profile_id,film_id,score_mode,source_media",
      });
    if (upsertError) {
      throw upsertError;
    }
  }

  return { attached: true, reason: "attached" };
}

export async function claimGuestOnboardingScoresForProfile({
  jobId,
  filmIds,
  profileId,
}: {
  jobId: string;
  filmIds: string[];
  profileId: string;
}): Promise<{ attached: boolean; reason: string }> {
  const admin = getAdminSupabase();
  const job = await loadJob(jobId);
  if (!job) {
    return { attached: false, reason: "missing_job" };
  }

  if (!guestOnboardingFilmIdsMatch(asFilmIds(job.film_ids), filmIds)) {
    return { attached: false, reason: "job_mismatch" };
  }

  const { error } = await admin
    .from("guest_onboarding_score_jobs")
    .update({
      claimed_profile_id: profileId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", jobId);

  if (error) {
    throw error;
  }

  return attachGuestOnboardingScoresToProfile({ jobId, profileId });
}

export async function bindGuestOnboardingToNewSignupEmail(input: {
  pending: {
    id: string;
    filmIds: string[];
    rating: number;
  };
  email: string;
}): Promise<{ bound: boolean }> {
  const email = input.email.trim().toLowerCase();
  if (!email) {
    return { bound: false };
  }

  const admin = getAdminSupabase();
  const { data: hasProfile, error: profileError } = await admin.rpc(
    "auth_email_has_profile",
    { check_email: email }
  );
  if (profileError) {
    throw profileError;
  }
  if (hasProfile) {
    return { bound: false };
  }

  const enqueueResult = await enqueueGuestOnboardingScoreJob({
    id: input.pending.id,
    filmIds: input.pending.filmIds,
    rating: input.pending.rating,
  });
  if (!enqueueResult.ok || !enqueueResult.id) {
    throw new Error(enqueueResult.error ?? "Could not bind onboarding likes");
  }

  const { error: clearError } = await admin
    .from("guest_onboarding_score_jobs")
    .update({
      signup_email: null,
      signup_email_bound_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("signup_email", email)
    .neq("id", enqueueResult.id);
  if (clearError) {
    throw clearError;
  }

  const { error: bindError } = await admin
    .from("guest_onboarding_score_jobs")
    .update({
      signup_email: email,
      signup_email_bound_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", enqueueResult.id);
  if (bindError) {
    throw bindError;
  }

  return { bound: true };
}

export async function loadGuestOnboardingBindByEmail(
  email: string
): Promise<{ id: string; filmIds: string[]; rating: number } | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  const admin = getAdminSupabase();
  const { data, error } = await admin
    .from("guest_onboarding_score_jobs")
    .select("id, film_ids, rating, signup_email_bound_at")
    .eq("signup_email", normalized)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data?.id || !data.signup_email_bound_at) {
    return null;
  }

  const boundAt = Date.parse(String(data.signup_email_bound_at));
  if (
    !Number.isFinite(boundAt) ||
    Date.now() - boundAt > GUEST_ONBOARDING_EMAIL_BIND_TTL_MS
  ) {
    return null;
  }

  const filmIds = asFilmIds(data.film_ids as string[] | null);
  if (!filmIds.length) {
    return null;
  }

  return {
    id: String(data.id),
    filmIds,
    rating: Number(data.rating) || 7,
  };
}

export async function enqueueGuestOnboardingScoreJob(input: unknown): Promise<{
  ok: boolean;
  status: string;
  id?: string;
  error?: string;
}> {
  const parsed = parseGuestOnboardingScoreRequest(input);
  if (!parsed) {
    return { ok: false, status: "invalid", error: "Invalid onboarding scores request" };
  }

  const admin = getAdminSupabase();
  const { data: films, error: filmsError } = await admin
    .from("films")
    .select("id")
    .in("id", parsed.filmIds);

  if (filmsError) {
    throw filmsError;
  }

  if ((films ?? []).length !== parsed.filmIds.length) {
    return { ok: false, status: "invalid", error: "Unknown film in onboarding likes" };
  }

  const existing = await loadJob(parsed.id);
  if (existing) {
    if (
      existing.film_ids_key === parsed.filmIdsKey &&
      (existing.status === "completed" ||
        existing.status === "running" ||
        existing.status === "pending")
    ) {
      return { ok: true, status: existing.status, id: parsed.id };
    }
  }

  const now = new Date().toISOString();
  const { error } = await admin.from("guest_onboarding_score_jobs").upsert(
    {
      id: parsed.id,
      film_ids: parsed.filmIds,
      rating: parsed.rating,
      film_ids_key: parsed.filmIdsKey,
      status: "pending",
      generation: (existing?.generation ?? 0) + 1,
      attempts: 0,
      locked_at: null,
      last_error: null,
      updated_at: now,
      completed_at: null,
    },
    { onConflict: "id" }
  );

  if (error) {
    throw error;
  }

  return { ok: true, status: "pending", id: parsed.id };
}

export async function processGuestOnboardingScoreJob(
  requestedId: string | null = null
): Promise<{ processed: boolean; jobId?: string }> {
  const admin = getAdminSupabase();
  const { data: claimed, error: claimError } = await admin.rpc(
    "claim_guest_onboarding_score_job",
    { requested_id: requestedId }
  );

  if (claimError) {
    throw claimError;
  }

  const job = Array.isArray(claimed) ? claimed[0] : claimed;
  if (!job?.id) {
    return { processed: false };
  }

  const filmIds = asFilmIds(job.film_ids);
  const rating = Number(job.rating);
  const generation = Number(job.generation);

  try {
    const ratings = filmIds.map((filmId) => ({ film_id: filmId, rating }));
    const [allFilms, tasteCoresByMedia] = await Promise.all([
      getAllFilms(),
      computeGuestOnboardingTasteCores(admin, { filmIds, rating }),
    ]);

    const scoreRows = await calculateAllProfileScoreArtifacts(
      GUEST_SCORE_PROFILE,
      allFilms,
      {
        quiet: true,
        ratings,
        tasteCoresByMedia,
      }
    );

    const { data: current, error: currentError } = await admin
      .from("guest_onboarding_score_jobs")
      .select("generation, status")
      .eq("id", job.id)
      .maybeSingle();

    if (currentError) {
      throw currentError;
    }

    if (
      !current ||
      Number(current.generation) !== generation ||
      current.status !== "running"
    ) {
      return { processed: false, jobId: job.id };
    }

    await replaceGuestScoreRows(job.id, scoreRows);

    const completedAt = new Date().toISOString();
    const { error: completeError } = await admin
      .from("guest_onboarding_score_jobs")
      .update({
        status: "completed",
        locked_at: null,
        last_error: null,
        completed_at: completedAt,
        updated_at: completedAt,
      })
      .eq("id", job.id)
      .eq("generation", generation)
      .eq("status", "running");

    if (completeError) {
      throw completeError;
    }

    const latest = await loadJob(job.id);
    if (latest?.claimed_profile_id) {
      await attachGuestOnboardingScoresToProfile({
        jobId: job.id,
        profileId: latest.claimed_profile_id,
      });
    }

    return { processed: true, jobId: job.id };
  } catch (error) {
    const message = formatGuestScoreError(error);
    await admin
      .from("guest_onboarding_score_jobs")
      .update({
        status: "failed",
        locked_at: null,
        last_error: message.slice(0, 2000),
        updated_at: new Date().toISOString(),
      })
      .eq("id", job.id)
      .eq("generation", generation);

    throw error;
  }
}
