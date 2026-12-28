-- Close unauthenticated Data API reads of public.films.
-- Public catalog pages load films with the service role on the server.
-- This migration changes access controls only; it does not change data or schema.

ALTER TABLE public.films ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.films FROM anon, authenticated;
GRANT ALL ON TABLE public.films TO service_role;
