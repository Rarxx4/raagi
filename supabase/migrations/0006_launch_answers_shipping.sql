-- Launch answers (Dec 2026): shipping from Rochedale South QLD with Australia Post.
-- Standard A$10, free when the total after any discount is A$100 or more.
update public.shipping_rates
   set label = 'Standard delivery (Australia Post)',
       price_cents = 1000,
       free_over_cents = 10000,
       est_days_min = 3,
       est_days_max = 12
 where region = 'au-standard';

-- Business days from order to delivery (dispatch within 2 business days included).
update public.delivery_zones z
   set days_min = v.days_min, days_max = v.days_max
  from (values
    ('QLD', 3, 6),
    ('NSW', 4, 8),
    ('ACT', 4, 8),
    ('VIC', 4, 8),
    ('SA',  5, 9),
    ('TAS', 5, 9),
    ('WA',  5, 10),
    ('NT',  6, 12)
  ) as v(region_code, days_min, days_max)
 where z.country = 'AU' and z.region_code = v.region_code;

-- Customer's choice at checkout: leave in a safe place (default) or signature required.
alter table public.orders
  add column if not exists delivery_preference text not null default 'safe_place'
  check (delivery_preference in ('safe_place', 'signature'));

-- GOTS: only products with a certificate show the GOTS label.
alter table public.products
  add column if not exists gots_certified boolean not null default false,
  -- e.g. "Certified by Control Union, licence CU 123456" — shown under the label.
  add column if not exists gots_details text check (gots_details is null or length(gots_details) <= 300);
