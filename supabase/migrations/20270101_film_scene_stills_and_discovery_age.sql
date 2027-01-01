ALTER TABLE public.film_discovery_candidates
  ADD COLUMN IF NOT EXISTS scene_still_urls text[],
  ADD COLUMN IF NOT EXISTS family_min_age integer;

ALTER TABLE public.film_discovery_candidates
  DROP CONSTRAINT IF EXISTS film_discovery_candidates_screening_metadata_check,
  ADD CONSTRAINT film_discovery_candidates_screening_metadata_check
    CHECK (
      (scene_still_urls IS NULL OR cardinality(scene_still_urls) <= 2)
      AND (family_min_age IS NULL OR family_min_age IN (3, 5, 7, 9, 12))
    );

ALTER TABLE public.films
  ADD COLUMN IF NOT EXISTS scene_still_urls text[];

ALTER TABLE public.films
  DROP CONSTRAINT IF EXISTS films_scene_still_urls_count_check,
  ADD CONSTRAINT films_scene_still_urls_count_check
    CHECK (cardinality(scene_still_urls) <= 2);

COMMENT ON COLUMN public.films.scene_still_urls IS
  'Up to two reviewed or TMDB scene images, separate from the poster. NULL uses legacy static stills.';

-- This trigger also works when the separate public-cache migration isn't installed yet.
CREATE OR REPLACE FUNCTION public.film_scene_stills_bump_public_content_revision()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF to_regprocedure('public.bump_public_content_revision()') IS NOT NULL THEN
    PERFORM public.bump_public_content_revision();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS film_scene_stills_bump_public_content_revision ON public.films;
CREATE TRIGGER film_scene_stills_bump_public_content_revision
AFTER UPDATE OF scene_still_urls ON public.films
FOR EACH ROW WHEN (
  NEW.catalog_visible IS TRUE
  AND OLD.scene_still_urls IS DISTINCT FROM NEW.scene_still_urls
)
EXECUTE FUNCTION public.film_scene_stills_bump_public_content_revision();
