-- Event-driven public cache invalidation.
-- Catalog writes bump a revision counter. Cron calls Vercel only when a newer
-- revision is pending, then confirms success from the pg_net response.

CREATE TABLE IF NOT EXISTS public.public_content_cache_state (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  revision bigint NOT NULL DEFAULT 0,
  invalidated_revision bigint NOT NULL DEFAULT 0,
  last_public_change_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  in_flight_request_id bigint,
  in_flight_revision bigint,
  in_flight_started_at timestamptz
);

INSERT INTO public.public_content_cache_state (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.public_content_cache_state ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.public_content_cache_state FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.public_content_cache_state TO service_role;

CREATE OR REPLACE FUNCTION public.bump_public_content_revision()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.public_content_cache_state
  SET
    revision = revision + 1,
    last_public_change_at = now()
  WHERE id = 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.films_public_card_changed(
  old_row public.films,
  new_row public.films
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT
    old_row.catalog_visible IS DISTINCT FROM new_row.catalog_visible
    OR old_row.title IS DISTINCT FROM new_row.title
    OR old_row.director IS DISTINCT FROM new_row.director
    OR old_row.year IS DISTINCT FROM new_row.year
    OR old_row.country IS DISTINCT FROM new_row.country
    OR old_row.production_countries IS DISTINCT FROM new_row.production_countries
    OR old_row.primary_country IS DISTINCT FROM new_row.primary_country
    OR old_row.duration_minutes IS DISTINCT FROM new_row.duration_minutes
    OR old_row.festival IS DISTINCT FROM new_row.festival
    OR old_row.poster_url IS DISTINCT FROM new_row.poster_url
    OR old_row.image_url IS DISTINCT FROM new_row.image_url
    OR old_row.trailer_url IS DISTINCT FROM new_row.trailer_url
    OR old_row.availability IS DISTINCT FROM new_row.availability
    OR old_row.synopsis IS DISTINCT FROM new_row.synopsis
    OR old_row.what_it_is IS DISTINCT FROM new_row.what_it_is
    OR old_row.the_mood IS DISTINCT FROM new_row.the_mood
    OR old_row.technique IS DISTINCT FROM new_row.technique
    OR old_row.material_fact IS DISTINCT FROM new_row.material_fact
    OR old_row.cold_start_score IS DISTINCT FROM new_row.cold_start_score
    OR old_row.quick_filters IS DISTINCT FROM new_row.quick_filters
    OR old_row.family_min_age IS DISTINCT FROM new_row.family_min_age
    OR old_row.media_type IS DISTINCT FROM new_row.media_type
    OR old_row.watch_availability IS DISTINCT FROM new_row.watch_availability;
$$;

CREATE OR REPLACE FUNCTION public.films_bump_public_content_revision()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.catalog_visible IS TRUE THEN
      PERFORM public.bump_public_content_revision();
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.catalog_visible IS TRUE THEN
      PERFORM public.bump_public_content_revision();
    END IF;
    RETURN OLD;
  END IF;

  IF (OLD.catalog_visible IS TRUE OR NEW.catalog_visible IS TRUE)
     AND public.films_public_card_changed(OLD, NEW) THEN
    PERFORM public.bump_public_content_revision();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS films_bump_public_content_revision ON public.films;
CREATE TRIGGER films_bump_public_content_revision
AFTER INSERT OR UPDATE OR DELETE ON public.films
FOR EACH ROW
EXECUTE FUNCTION public.films_bump_public_content_revision();

CREATE OR REPLACE FUNCTION public.festival_rows_bump_public_content_revision()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  film_is_public boolean := false;
BEGIN
  IF TG_OP <> 'INSERT' THEN
    SELECT films.catalog_visible
    INTO film_is_public
    FROM public.films
    WHERE films.id = OLD.film_id;
  END IF;

  IF film_is_public IS NOT TRUE AND TG_OP <> 'DELETE' THEN
    SELECT films.catalog_visible
    INTO film_is_public
    FROM public.films
    WHERE films.id = NEW.film_id;
  END IF;

  IF film_is_public IS TRUE THEN
    PERFORM public.bump_public_content_revision();
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS film_festival_recognitions_bump_public_content_revision
  ON public.film_festival_recognitions;
CREATE TRIGGER film_festival_recognitions_bump_public_content_revision
AFTER INSERT OR UPDATE OR DELETE ON public.film_festival_recognitions
FOR EACH ROW
EXECUTE FUNCTION public.festival_rows_bump_public_content_revision();

DROP TRIGGER IF EXISTS film_festival_claims_bump_public_content_revision
  ON public.film_festival_claims;
CREATE TRIGGER film_festival_claims_bump_public_content_revision
AFTER INSERT OR UPDATE OR DELETE ON public.film_festival_claims
FOR EACH ROW
EXECUTE FUNCTION public.festival_rows_bump_public_content_revision();

CREATE OR REPLACE FUNCTION public.release_batches_bump_public_content_revision()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.bump_public_content_revision();
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS film_release_batches_bump_public_content_revision
  ON public.film_release_batches;
CREATE TRIGGER film_release_batches_bump_public_content_revision
AFTER INSERT OR UPDATE OR DELETE ON public.film_release_batches
FOR EACH ROW
EXECUTE FUNCTION public.release_batches_bump_public_content_revision();

CREATE OR REPLACE FUNCTION public.settle_public_content_cache_invalidation()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, net
AS $$
DECLARE
  state_row public.public_content_cache_state%ROWTYPE;
  response_row net._http_response%ROWTYPE;
BEGIN
  SELECT *
  INTO state_row
  FROM public.public_content_cache_state
  WHERE id = 1
  FOR UPDATE;

  IF state_row.in_flight_request_id IS NULL THEN
    RETURN false;
  END IF;

  SELECT *
  INTO response_row
  FROM net._http_response
  WHERE id = state_row.in_flight_request_id
  ORDER BY created DESC
  LIMIT 1;

  IF NOT FOUND THEN
    IF state_row.in_flight_started_at > now() - interval '90 seconds' THEN
      RETURN true;
    END IF;

    UPDATE public.public_content_cache_state
    SET
      in_flight_request_id = NULL,
      in_flight_revision = NULL,
      in_flight_started_at = NULL,
      last_error = 'Public cache invalidation timed out waiting for pg_net response'
    WHERE id = 1;
    RETURN false;
  END IF;

  IF response_row.timed_out IS TRUE
     OR response_row.error_msg IS NOT NULL
     OR response_row.status_code IS NULL
     OR response_row.status_code < 200
     OR response_row.status_code >= 300 THEN
    UPDATE public.public_content_cache_state
    SET
      in_flight_request_id = NULL,
      in_flight_revision = NULL,
      in_flight_started_at = NULL,
      last_error = COALESCE(
        response_row.error_msg,
        format(
          'Public cache invalidation HTTP %s',
          COALESCE(response_row.status_code::text, 'unknown')
        )
      )
    WHERE id = 1;
    RETURN false;
  END IF;

  UPDATE public.public_content_cache_state
  SET
    invalidated_revision = GREATEST(
      invalidated_revision,
      COALESCE(state_row.in_flight_revision, invalidated_revision)
    ),
    last_success_at = now(),
    last_error = NULL,
    in_flight_request_id = NULL,
    in_flight_revision = NULL,
    in_flight_started_at = NULL
  WHERE id = 1;

  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.invoke_public_content_cache_revalidation()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault, net
AS $$
DECLARE
  state_row public.public_content_cache_state%ROWTYPE;
  revalidate_url text;
  revalidate_secret text;
  request_id bigint;
  still_in_flight boolean;
BEGIN
  SELECT *
  INTO state_row
  FROM public.public_content_cache_state
  WHERE id = 1
  FOR UPDATE;

  still_in_flight := public.settle_public_content_cache_invalidation();
  IF still_in_flight THEN
    RETURN NULL;
  END IF;

  SELECT *
  INTO state_row
  FROM public.public_content_cache_state
  WHERE id = 1
  FOR UPDATE;

  IF state_row.revision <= state_row.invalidated_revision THEN
    RETURN NULL;
  END IF;

  IF state_row.in_flight_request_id IS NOT NULL THEN
    RETURN NULL;
  END IF;

  IF state_row.last_public_change_at IS NOT NULL
     AND state_row.last_public_change_at > now() - interval '45 seconds' THEN
    RETURN NULL;
  END IF;

  SELECT decrypted_secret
  INTO revalidate_url
  FROM vault.decrypted_secrets
  WHERE name = 'animationpre_public_content_revalidate_url';

  SELECT decrypted_secret
  INTO revalidate_secret
  FROM vault.decrypted_secrets
  WHERE name = 'animationpre_public_content_revalidate_secret';

  IF revalidate_url IS NULL OR revalidate_secret IS NULL THEN
    UPDATE public.public_content_cache_state
    SET last_error = 'Public content revalidate Vault secrets are not configured'
    WHERE id = 1;
    RETURN NULL;
  END IF;

  SELECT net.http_post(
    url := revalidate_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', format('Bearer %s', revalidate_secret)
    ),
    body := jsonb_build_object(
      'revision', state_row.revision
    ),
    timeout_milliseconds := 15000
  )
  INTO request_id;

  UPDATE public.public_content_cache_state
  SET
    in_flight_request_id = request_id,
    in_flight_revision = state_row.revision,
    in_flight_started_at = now()
  WHERE id = 1;

  RETURN request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.bump_public_content_revision() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.films_public_card_changed(public.films, public.films) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.films_bump_public_content_revision() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.festival_rows_bump_public_content_revision() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.release_batches_bump_public_content_revision() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.settle_public_content_cache_invalidation() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.invoke_public_content_cache_revalidation() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.invoke_public_content_cache_revalidation() TO service_role;
GRANT EXECUTE ON FUNCTION public.settle_public_content_cache_invalidation() TO service_role;

DO $cron$
DECLARE
  existing_job record;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    RETURN;
  END IF;

  FOR existing_job IN
    SELECT jobid
    FROM cron.job
    WHERE jobname = 'animationpre-public-content-cache'
  LOOP
    PERFORM cron.unschedule(existing_job.jobid);
  END LOOP;

  PERFORM cron.schedule(
    'animationpre-public-content-cache',
    '* * * * *',
    $$SELECT public.invoke_public_content_cache_revalidation();$$
  );
END;
$cron$;
