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

-- ── Products ──
with cat as (select slug, id from public.categories)
insert into public.products
  (slug, name, summary, description, category_id, price_cents, compare_at_cents,
   fabric, fit, sensory_notes, care, delivery_info, size_guide, is_active, is_featured, is_new, is_plus_size)
select p.slug, p.name, p.summary, '[PLACEHOLDER] Replace with the final product description.',
       (select id from cat where slug = p.cat), p.price, p.was,
       p.fabric, p.fit, p.notes, p.care,
       '[PLACEHOLDER] Ships within 1–2 business days.',
       '[PLACEHOLDER] Add measurements for each size (chest, waist, hip, length in cm).',
       true, p.featured, p.is_new, p.plus
from (values
  -- Women
  ('easy-day-dress',        'Easy Day Dress',        'A relaxed midi dress with a soft cotton lining.',     'women-dresses',      7800, null::int,
   '[PLACEHOLDER] Cotton with cotton lining — confirm composition', 'Relaxed A-line, midi length',
   '{"Fully lined","Tagless","No back zip — pulls on over the head"}'::text[], 'Machine wash cold. Line dry.', true,  true,  true),
  ('essential-comfort-tee', 'Essential Comfort Tee', 'Soft cotton tee with flat seams and a relaxed fit.',  'women-tops-tshirts', 4500, null,
   '[PLACEHOLDER] 100% cotton — confirm composition and any certification', 'Relaxed through body and sleeve',
   '{"Tagless — printed neck label","Flat-locked seams","No embellishments on the inside"}', 'Machine wash cold, gentle cycle.', true, true, true),
  ('soft-touch-tee',        'Soft Touch Tee',        'Brushed-finish fabric with a gentle hand-feel.',      'women-tops-tshirts', 5000, null,
   '[PLACEHOLDER] Brushed cotton blend — confirm composition', 'Relaxed fit, slightly longer length',
   '{"Brushed inner surface","Tagless","Flat seams"}', 'Machine wash cold. Lay flat to dry.', true, true, false),
  ('calm-lounge-pant',      'Calm Lounge Pant',      'Wide-leg pant with a soft, covered waistband.',       'women-bottoms',      6800, 8000,
   '[PLACEHOLDER] Cotton–modal blend — confirm composition', 'Relaxed wide leg, mid rise',
   '{"Covered elastic waistband","No drawstring toggles","Tagless"}', 'Machine wash cold. Tumble dry low.', false, true, true),
  ('quiet-weekend-co-ord',  'Quiet Weekend Co-ord',  'Matching top and wide trouser, sold as a set.',       'women-co-ords',      9800, null,
   '[PLACEHOLDER] Cotton jersey — confirm composition', 'Relaxed top, wide-leg trouser',
   '{"Matching set — one choice, whole outfit","Covered waistband","Tagless"}', 'Machine wash cold. Wash the pieces together.', true, true, false),
  -- Men
  ('focus-fit-tee',         'Focus Fit Tee',         'A slightly structured tee that still feels soft.',    'men-shirts-tshirts', 4800, null,
   '[PLACEHOLDER] Cotton jersey — confirm composition', 'Regular fit, straight hem',
   '{"Tagless","Covered shoulder seams"}', 'Machine wash cold. Do not bleach.', true, false, false),
  ('minimal-pocket-tee',    'Minimal Pocket Tee',    'One small chest pocket. Nothing extra.',              'men-shirts-tshirts', 5200, 6500,
   '[PLACEHOLDER] Cotton — confirm composition', 'Relaxed fit',
   '{"Tagless","Smooth inner pocket edge"}', 'Machine wash cold, inside out.', false, false, true),
  ('easy-overshirt',        'Easy Overshirt',        'A soft overshirt with large, easy-to-do buttons.',    'men-shirts-tshirts', 7400, null,
   '[PLACEHOLDER] Brushed cotton twill — confirm composition', 'Relaxed fit',
   '{"Large flat buttons","Soft collar with no stiffening","Tagless"}', 'Machine wash cold. Tumble dry low.', true, true, true),
  ('steady-pull-on-trouser','Steady Pull-on Trouser','Pull-on trouser with no zip or button to fasten.',    'men-bottoms',        7200, null,
   '[PLACEHOLDER] Cotton–elastane — confirm composition', 'Regular fit, straight leg',
   '{"Pull-on — no zip or button","Covered elastic waistband","Smooth inner pockets"}', 'Machine wash cold.', true, true, true),
  -- Accessories
  ('everyday-tote',         'Everyday Tote',         'One main compartment and one inside pocket.',         'accessories',        3200, null,
   '[PLACEHOLDER] Canvas — confirm composition', 'One size · approx. 38 × 40 cm',
   '{"Soft cotton handles","One inside pocket for keys"}', 'Spot clean.', false, false, false)
) as p(slug, name, summary, cat, price, was, fabric, fit, notes, care, featured, is_new, plus);

-- ── Variants: placeholder stock. Plus-size products also come in 2XL–4XL. ──
with p as (select id, slug, is_plus_size from public.products where slug <> 'everyday-tote')
insert into public.product_variants (product_id, sku, size, color, color_hex, stock)
select p.id,
       upper(replace(p.slug, '-', '')) || '-' || s.size || '-' || upper(left(c.color, 3)),
       s.size, c.color, c.hex,
       case when s.size = 'XL' then 0 else 8 end
from p
cross join (values ('XS',1),('S',2),('M',3),('L',4),('XL',5),('2XL',6),('3XL',7),('4XL',8)) as s(size, n)
cross join (values ('Sand','#c9b99a'),('Cocoa','#6b4a3a')) as c(color, hex)
where s.n <= 5 or p.is_plus_size;

insert into public.product_variants (product_id, sku, size, color, color_hex, stock)
select id, 'EVERYDAYTOTE-OS-NAT', 'One size', 'Natural', '#e9dfcc', 12 from public.products where slug = 'everyday-tote';

-- ── Blog: one placeholder post so the page isn't empty ──
insert into public.blog_posts (slug, title, excerpt, body, author, is_published, published_at) values
  ('welcome-to-the-raagi-journal',
   '[PLACEHOLDER] Welcome to the Raagi journal',
   '[PLACEHOLDER] A short intro to what this blog will cover.',
   E'[PLACEHOLDER] Replace this post in Admin → Blog.\n\n## Ideas for posts\n- How we choose fabrics\n- Getting dressed with fewer decisions\n- Caring for your clothes',
   'Raagi', true, now());
