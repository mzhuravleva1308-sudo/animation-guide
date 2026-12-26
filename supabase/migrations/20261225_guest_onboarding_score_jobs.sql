-- Precompute catalog scores from guest onboarding likes before signup.
-- Jobs are keyed by the pending onboarding id and claimed after the profile exists.

CREATE TABLE IF NOT EXISTS public.guest_onboarding_score_jobs (
  id text PRIMARY KEY,
  film_ids uuid[] NOT NULL,
  rating integer NOT NULL DEFAULT 7
    CHECK (rating >= 1 AND rating <= 10),
  film_ids_key text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  generation bigint NOT NULL DEFAULT 1,
  attempts integer NOT NULL DEFAULT 0,
  claimed_profile_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  locked_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS guest_onboarding_score_jobs_status_idx
  ON public.guest_onboarding_score_jobs (status, updated_at);

CREATE TABLE IF NOT EXISTS public.guest_onboarding_film_scores (
  job_id text NOT NULL REFERENCES public.guest_onboarding_score_jobs (id) ON DELETE CASCADE,
  film_id uuid NOT NULL REFERENCES public.films (id) ON DELETE CASCADE,
  emotional_score numeric,
  material_score numeric,
  visual_world_score numeric NOT NULL DEFAULT 0,
  storytelling_score numeric NOT NULL DEFAULT 0,
  score_mode text NOT NULL DEFAULT 'native',
  source_media text NOT NULL DEFAULT 'animation',
  computed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (job_id, film_id, score_mode, source_media)
);

ALTER TABLE public.guest_onboarding_score_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_onboarding_film_scores ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.guest_onboarding_score_jobs FROM anon, authenticated;
REVOKE ALL ON TABLE public.guest_onboarding_film_scores FROM anon, authenticated;
GRANT ALL ON TABLE public.guest_onboarding_score_jobs TO service_role;
GRANT ALL ON TABLE public.guest_onboarding_film_scores TO service_role;

CREATE OR REPLACE FUNCTION public.claim_guest_onboarding_score_job(
  requested_id text DEFAULT NULL
)
RETURNS TABLE (
  id text,
  film_ids uuid[],
  rating integer,
  film_ids_key text,
  generation bigint,
  claimed_profile_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  WITH due_jobs AS (
    SELECT jobs.id
    FROM public.guest_onboarding_score_jobs AS jobs
    WHERE (requested_id IS NULL OR jobs.id = requested_id)
      AND (
        jobs.status = 'pending'
        OR (
          jobs.status = 'running'
          AND jobs.locked_at < now() - interval '10 minutes'
        )
        OR (
          jobs.status = 'failed'
          AND jobs.attempts < 3
        )
      )
    ORDER BY jobs.updated_at, jobs.id
    LIMIT 1
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.guest_onboarding_score_jobs AS jobs
  SET
    status = 'running',
    attempts = jobs.attempts + 1,
    locked_at = now(),
    last_error = NULL,
    updated_at = now()
  FROM due_jobs
  WHERE jobs.id = due_jobs.id
  RETURNING
    jobs.id,
    jobs.film_ids,
    jobs.rating,
    jobs.film_ids_key,
    jobs.generation,
    jobs.claimed_profile_id;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_guest_onboarding_score_job(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_guest_onboarding_score_job(text)
  TO service_role;
