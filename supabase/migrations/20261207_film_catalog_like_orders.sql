-- Durable cache for animation catalog proximity order (?like=).
-- Avoids re-fetching ~MB of embeddings on every cold serverless invoke.

create table if not exists public.film_catalog_like_orders (
  anchor_film_id uuid not null references public.films (id) on delete cascade,
  catalog_fingerprint text not null,
  ordered_film_ids uuid[] not null,
  updated_at timestamptz not null default now(),
  primary key (anchor_film_id, catalog_fingerprint)
);

create index if not exists film_catalog_like_orders_updated_at_idx
  on public.film_catalog_like_orders (updated_at desc);

alter table public.film_catalog_like_orders enable row level security;

-- Service-role only (catalog loader). No public policies on purpose.
revoke all on table public.film_catalog_like_orders from anon, authenticated;
grant all on table public.film_catalog_like_orders to service_role;
