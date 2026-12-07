-- Staging primary_country for discovery → import (nullable when uncertain).
-- No-op on environments that never created film_discovery_candidates.

DO $$
BEGIN
  IF to_regclass('public.film_discovery_candidates') IS NULL THEN
    RAISE NOTICE 'skip primary_country: public.film_discovery_candidates does not exist';
    RETURN;
  END IF;

  ALTER TABLE public.film_discovery_candidates
    ADD COLUMN IF NOT EXISTS primary_country text;

  COMMENT ON COLUMN public.film_discovery_candidates.primary_country IS
    'Primary production country when known; must be one of countries[]. Null when uncertain — do not invent.';
END
$$;
