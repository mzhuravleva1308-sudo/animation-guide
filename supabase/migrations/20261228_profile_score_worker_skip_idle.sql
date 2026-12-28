-- Keep the minute cron, but call the Vercel worker only when a rebuild is due.
-- Idle ticks stay inside Postgres and no longer spend Fluid CPU.

CREATE OR REPLACE FUNCTION public.profile_score_worker_has_due_jobs()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  has_profile_jobs boolean := false;
  has_guest_jobs boolean := false;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM public.profile_score_rebuild_jobs AS jobs
    WHERE (
      jobs.status = 'pending'
      AND jobs.scheduled_at <= now()
    )
    OR (
      jobs.status = 'running'
      AND jobs.locked_at < now() - interval '10 minutes'
    )
  )
  INTO has_profile_jobs;

  IF to_regclass('public.guest_onboarding_score_jobs') IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.guest_onboarding_score_jobs AS jobs
      WHERE jobs.status = 'pending'
      OR (
        jobs.status = 'running'
        AND jobs.locked_at < now() - interval '10 minutes'
      )
      OR (
        jobs.status = 'failed'
        AND jobs.attempts < 3
      )
    )
    INTO has_guest_jobs;
  END IF;

  RETURN has_profile_jobs OR has_guest_jobs;
END;
$$;

CREATE OR REPLACE FUNCTION public.invoke_profile_score_worker()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault
AS $$
DECLARE
  worker_url text;
  worker_secret text;
  request_id bigint;
BEGIN
  IF NOT public.profile_score_worker_has_due_jobs() THEN
    RETURN NULL;
  END IF;

  SELECT decrypted_secret
  INTO worker_url
  FROM vault.decrypted_secrets
  WHERE name = 'animationpre_profile_score_worker_url';

  SELECT decrypted_secret
  INTO worker_secret
  FROM vault.decrypted_secrets
  WHERE name = 'animationpre_profile_score_worker_secret';

  IF worker_url IS NULL OR worker_secret IS NULL THEN
    RAISE EXCEPTION
      'Profile score worker Vault secrets are not configured';
  END IF;

  SELECT net.http_get(
    url := worker_url,
    headers := jsonb_build_object(
      'Authorization',
      format('Bearer %s', worker_secret)
    ),
    timeout_milliseconds := 5000
  )
  INTO request_id;

  RETURN request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.profile_score_worker_has_due_jobs()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.invoke_profile_score_worker()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.profile_score_worker_has_due_jobs()
  TO service_role;
GRANT EXECUTE ON FUNCTION public.invoke_profile_score_worker()
  TO service_role;
