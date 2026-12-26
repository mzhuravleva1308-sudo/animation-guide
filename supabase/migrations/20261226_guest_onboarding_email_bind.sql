-- Bind a guest onboarding batch to a new signup email so the magic link
-- can restore likes and draft scores in another browser.
-- A returning client already has a profiles row; OTP send may create auth.users
-- before the bind request, so "new" means no linked profile yet.

ALTER TABLE public.guest_onboarding_score_jobs
  ADD COLUMN IF NOT EXISTS signup_email text,
  ADD COLUMN IF NOT EXISTS signup_email_bound_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS guest_onboarding_score_jobs_signup_email_uidx
  ON public.guest_onboarding_score_jobs (signup_email)
  WHERE signup_email IS NOT NULL;

CREATE OR REPLACE FUNCTION public.auth_email_has_profile(check_email text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users AS u
    JOIN public.profiles AS p ON p.user_id = u.id
    WHERE lower(u.email) = lower(trim(check_email))
  );
$$;

REVOKE ALL ON FUNCTION public.auth_email_has_profile(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.auth_email_has_profile(text)
  TO service_role;
