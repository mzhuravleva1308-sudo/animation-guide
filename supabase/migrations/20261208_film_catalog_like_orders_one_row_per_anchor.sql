-- One proximity order per anchor film (fingerprint is metadata, not part of PK).
-- Keeps the newest row when older fingerprint variants exist.

with ranked as (
  select
    ctid,
    row_number() over (
      partition by anchor_film_id
      order by updated_at desc nulls last
    ) as rn
  from public.film_catalog_like_orders
)
delete from public.film_catalog_like_orders as orders
using ranked
where orders.ctid = ranked.ctid
  and ranked.rn > 1;

alter table public.film_catalog_like_orders
  drop constraint if exists film_catalog_like_orders_pkey;

alter table public.film_catalog_like_orders
  add primary key (anchor_film_id);
