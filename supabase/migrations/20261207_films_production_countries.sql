-- Official production countries (array) + optional primary country.
-- Keep films.country as a display/compat mirror (join of production_countries).

ALTER TABLE public.films
  ADD COLUMN IF NOT EXISTS production_countries text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS primary_country text;

COMMENT ON COLUMN public.films.production_countries IS
  'All official production countries (normalized English names).';

COMMENT ON COLUMN public.films.primary_country IS
  'Single primary production country when known; null when ambiguous. Priority: official majority co-production → main financing → lead producer → creative initiative → director/core team. Do not use TMDB order or company count alone.';

CREATE INDEX IF NOT EXISTS films_production_countries_gin
  ON public.films USING gin (production_countries);

CREATE INDEX IF NOT EXISTS films_primary_country_idx
  ON public.films (primary_country)
  WHERE primary_country IS NOT NULL;
