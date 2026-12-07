-- Shippit shipping automation.
-- Paid orders are sent to Shippit automatically; Shippit's status updates move
-- the order along the customer's timeline (packed → shipped → out for delivery → delivered).

-- Packed weight per product, used for the parcel weight sent to Shippit.
-- Empty means "use the default" (see lib/shippit.ts).
alter table public.products
  add column if not exists weight_grams int
  check (weight_grams is null or (weight_grams > 0 and weight_grams <= 30000));

alter table public.orders
  -- Shippit's own tracking number for the consignment (also used to match webhooks).
  add column if not exists shippit_tracking_number text unique,
  -- Last Shippit state we saw (order_placed, in_transit, completed …),
  -- or our own: 'sending', 'error', 'skipped'.
  add column if not exists shippit_state text,
  -- Courier Shippit allocated (e.g. Australia Post), for the admin page.
  add column if not exists shippit_courier text,
  -- Why the last send/refresh failed, for the admin page (Shippit's message, no secrets).
  add column if not exists shippit_error text,
  add column if not exists shippit_synced_at timestamptz;
