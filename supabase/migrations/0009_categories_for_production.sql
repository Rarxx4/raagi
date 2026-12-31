-- The menu categories used to live only in seed.sql, which Supabase loads into
-- preview branches but not into the production database. Add them here so the
-- live site gets them too, then link any launch products that were added before
-- their category existed. Safe to run on a database that already has them.

insert into public.categories (slug, name, description, kind, sort_order) values
  ('women',        'Women',        'Dresses, tops, bottoms and co-ords for women.', 'category', 1),
  ('men',          'Men',          'Shirts, T-shirts and bottoms for men.',         'category', 2),
  ('accessories',  'Accessories',  'Everyday extras.',                              'category', 3),
  ('new-arrivals', 'New Arrivals', 'The newest pieces in the collection.',          'new',      4),
  ('sale',         'Sale',         'Reduced pieces, while stock lasts.',            'sale',     5)
on conflict (slug) do nothing;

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
cross join (select id from public.categories where slug = 'women') p
on conflict (slug) do nothing;

insert into public.categories (slug, name, description, kind, sort_order, parent_id)
select v.slug, v.name, v.description, v.kind, v.sort_order, p.id
from (values
  ('men-shirts-tshirts', 'Shirts & T-shirts', 'Tagless shirts and T-shirts.',                'category', 1),
  ('men-bottoms',        'Bottoms',           'Trousers and pants with comfortable waists.',  'category', 2),
  ('men-new-arrivals',   'New arrivals',      'The newest pieces for men.',                   'new',      3),
  ('men-plus-size',      'Plus size',         'Men''s pieces available in extended sizes.',   'plus',     4)
) as v(slug, name, description, kind, sort_order)
cross join (select id from public.categories where slug = 'men') p
on conflict (slug) do nothing;

update public.products set category_id = (select id from public.categories where slug = 'women-dresses')
where category_id is null
  and slug in ('bloom-dress','meadow-dress','blush-dress','sunshine-dress','daydream-dress');

update public.products set category_id = (select id from public.categories where slug = 'women-co-ords')
where category_id is null
  and slug in ('meira-set','suhana-set','armor-set','swan-set');
