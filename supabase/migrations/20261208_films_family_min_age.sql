-- Recommended minimum child age for shared family viewing (Family-friendly chip).
-- Null when unknown or when the film is not marked family-friendly.

ALTER TABLE public.films
  ADD COLUMN IF NOT EXISTS family_min_age integer;

COMMENT ON COLUMN public.films.family_min_age IS
  'Recommended minimum child age for shared family viewing (e.g. 3, 5, 7, 9, 12). Null when unknown or not family-friendly.';

ALTER TABLE public.films
  DROP CONSTRAINT IF EXISTS films_family_min_age_check;

ALTER TABLE public.films
  ADD CONSTRAINT films_family_min_age_check
  CHECK (
    family_min_age IS NULL
    OR family_min_age IN (3, 5, 7, 9, 12)
  );

CREATE INDEX IF NOT EXISTS films_family_min_age_idx
  ON public.films (family_min_age)
  WHERE family_min_age IS NOT NULL;
