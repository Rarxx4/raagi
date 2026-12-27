-- ============================================================
-- PLACEHOLDER catalogue so the store can be tried end-to-end.
-- Every product name, description, price, stock count, fabric and
-- shipping rate below is a placeholder. Replace them in Admin before
-- launch (or delete this data and add real products there).
-- Run AFTER both migrations. Safe to run only once on an empty database.
-- ============================================================

-- ── Top-level menu ──
insert into public.categories (slug, name, description, kind, sort_order) values
  ('women',        'Women',        'Dresses, tops, bottoms and co-ords for women.', 'category', 1),
  ('men',          'Men',          'Shirts, T-shirts and bottoms for men.',         'category', 2),
  ('accessories',  'Accessories',  'Everyday extras.',                              'category', 3),
  ('new-arrivals', 'New Arrivals', 'The newest pieces in the collection.',          'new',      4),
  ('sale',         'Sale',         'Reduced pieces, while stock lasts.',            'sale',     5);

-- ── Women ──
insert into public.categories (slug, name, description, kind, sort_order, parent_id)
select v.slug, v.name, v.description, v.kind, v.sort_order, p.id
from (values
  ('women-dresses',      'Dresses',          'Easy dresses with soft linings and no scratchy seams.', 'category', 1),
  ('women-tops-tshirts', 'Tops & T-shirts',  'Tagless tops and T-shirts.',                            'category', 2),
  ('women-bottoms',      'Bottoms',          'Trousers and pants with soft, covered waistbands.',     'category', 3),
  ('women-co-ords',      'Co-ords',          'Matching sets — one decision, a whole outfit.',         'category', 4),
  ('women-new-arrivals', 'New arrivals',     'The newest pieces for women.',                          'new',      5),
  ('women-plus-size',    'Plus size',        'Women''s pieces available in extended sizes.',          'plus',     6)
) as v(slug, name, description, kind, sort_order)
cross join (select id from public.categories where slug = 'women') p;

-- ── Men ──
insert into public.categories (slug, name, description, kind, sort_order, parent_id)
select v.slug, v.name, v.description, v.kind, v.sort_order, p.id
from (values
  ('men-shirts-tshirts', 'Shirts & T-shirts', 'Tagless shirts and T-shirts.',                'category', 1),
  ('men-bottoms',        'Bottoms',           'Trousers and pants with comfortable waists.',  'category', 2),
  ('men-new-arrivals',   'New arrivals',      'The newest pieces for men.',                   'new',      3),
  ('men-plus-size',      'Plus size',         'Men''s pieces available in extended sizes.',   'plus',     4)
) as v(slug, name, description, kind, sort_order)
cross join (select id from public.categories where slug = 'men') p;

-- ── Shipping (placeholders) ──
-- Australia only. (Migration 0003 also adds this rate and the per-state delivery times.)
insert into public.shipping_rates (region, label, countries, price_cents, free_over_cents, est_days_min, est_days_max, sort_order) values
  ('au-standard', '[PLACEHOLDER] Standard delivery (Australia)', '{AU}', 1000, 10000, 2, 10, 0)
on conflict (region) do nothing;

-- Products: none. Add the real catalogue in Admin → Products.

-- ── Blog: one placeholder post so the page isn't empty ──
insert into public.blog_posts (slug, title, excerpt, body, author, is_published, published_at) values
  ('welcome-to-the-raagi-journal',
   '[PLACEHOLDER] Welcome to the Raagi journal',
   '[PLACEHOLDER] A short intro to what this blog will cover.',
   E'[PLACEHOLDER] Replace this post in Admin → Blog.\n\n## Ideas for posts\n- How we choose fabrics\n- Getting dressed with fewer decisions\n- Caring for your clothes',
   'Raagi', true, now());
