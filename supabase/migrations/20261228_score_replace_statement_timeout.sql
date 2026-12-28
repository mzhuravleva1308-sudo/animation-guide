-- Score replace deletes and reinserts every profile score row in one RPC.
-- The Data API default of 8s is too short once a profile has hundreds of films.

CREATE OR REPLACE FUNCTION public.replace_profile_film_scores_if_current(
  job_profile_id uuid,
  job_generation bigint,
  score_rows jsonb
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
SET statement_timeout = '60s'
AS $$
DECLARE
  current_generation bigint;
  current_status text;
BEGIN
  PERFORM pg_advisory_xact_lock(
    hashtextextended(job_profile_id::text, 0)
  );

  SELECT generation, status
  INTO current_generation, current_status
  FROM public.profile_score_rebuild_jobs
  WHERE profile_id = job_profile_id;

  IF current_generation IS DISTINCT FROM job_generation
     OR current_status IS DISTINCT FROM 'running' THEN
    RETURN false;
  END IF;

  BEGIN
    DELETE FROM public.profile_film_scores
    WHERE profile_id = job_profile_id;

    INSERT INTO public.profile_film_scores (
      profile_id,
      film_id,
      emotional_score,
      material_score,
      visual_world_score,
      storytelling_score,
      score_mode,
      source_media,
      computed_at
    )
    SELECT
      job_profile_id,
      score_row.film_id,
      score_row.emotional_score,
      score_row.material_score,
      COALESCE(score_row.visual_world_score, 0),
      COALESCE(score_row.storytelling_score, 0),
      COALESCE(score_row.score_mode, 'native_3axis'),
      COALESCE(score_row.source_media, 'animation'),
      score_row.computed_at
    FROM jsonb_to_recordset(score_rows) AS score_row(
      film_id uuid,
      emotional_score numeric,
      material_score numeric,
      visual_world_score numeric,
      storytelling_score numeric,
      score_mode text,
      source_media text,
      computed_at timestamptz
    );

    UPDATE public.profile_score_rebuild_jobs
    SET
      status = 'completed',
      locked_at = NULL,
      last_error = NULL,
      updated_at = now()
    WHERE profile_id = job_profile_id
      AND generation = job_generation
      AND status = 'running';

    IF NOT FOUND THEN
      RAISE EXCEPTION USING ERRCODE = 'ZX001';
    END IF;

    RETURN true;
  EXCEPTION
    WHEN SQLSTATE 'ZX001' THEN
      RETURN false;
  END;
END;
$$;

REVOKE ALL ON FUNCTION public.replace_profile_film_scores_if_current(uuid, bigint, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_profile_film_scores_if_current(uuid, bigint, jsonb)
  TO service_role;
