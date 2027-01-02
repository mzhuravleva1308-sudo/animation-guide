-- Cached catalog scene stills (thumb + full) in Storage; originals stay in scene_still_urls.

ALTER TABLE public.films
  ADD COLUMN IF NOT EXISTS scene_still_cached jsonb;

ALTER TABLE public.films
  DROP CONSTRAINT IF EXISTS films_scene_still_cached_shape_check,
  ADD CONSTRAINT films_scene_still_cached_shape_check
    CHECK (
      scene_still_cached IS NULL
      OR (
        jsonb_typeof(scene_still_cached) = 'array'
        AND jsonb_array_length(scene_still_cached) <= 2
      )
    );

COMMENT ON COLUMN public.films.scene_still_urls IS
  'Up to two source scene image URLs (TMDB, press, etc.), separate from the poster.';

COMMENT ON COLUMN public.films.scene_still_cached IS
  'Cached Storage URLs per source still: [{ "source", "thumb", "full" }, ...].';

INSERT INTO storage.buckets (id, name, public)
VALUES ('film-scene-stills', 'film-scene-stills', true)
ON CONFLICT (id) DO UPDATE
SET public = true;

CREATE POLICY "film_scene_stills_public_read"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'film-scene-stills');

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

DROP TRIGGER IF EXISTS film_scene_stills_cached_bump_public_content_revision ON public.films;
CREATE TRIGGER film_scene_stills_cached_bump_public_content_revision
AFTER UPDATE OF scene_still_cached ON public.films
FOR EACH ROW WHEN (
  NEW.catalog_visible IS TRUE
  AND OLD.scene_still_cached IS DISTINCT FROM NEW.scene_still_cached
)
EXECUTE FUNCTION public.film_scene_stills_bump_public_content_revision();