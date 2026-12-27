-- Remove the 10 placeholder products added by seed.sql so the real
-- catalogue can be entered in Admin → Products.
--
-- Deleting a product also deletes its sizes/colours (product_variants),
-- photos rows, wishlist entries and stock holds (all "on delete cascade").
-- Past orders are kept: order_items store their own name, size, colour,
-- SKU and price, and only lose the link to the product (set null).
delete from public.products
where slug in (
  'easy-day-dress',
  'essential-comfort-tee',
  'soft-touch-tee',
  'calm-lounge-pant',
  'quiet-weekend-co-ord',
  'focus-fit-tee',
  'minimal-pocket-tee',
  'easy-overshirt',
  'steady-pull-on-trouser',
  'everyday-tote'
);
