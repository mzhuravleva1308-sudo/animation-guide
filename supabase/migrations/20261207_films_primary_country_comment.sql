-- Refresh primary_country policy comment (hosted may already have the column).

COMMENT ON COLUMN public.films.primary_country IS
  'Single primary production country when known; null when ambiguous. Priority: official majority co-production → main financing → lead producer → creative initiative → director/core team. Do not use TMDB order or company count alone.';
