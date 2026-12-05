-- ============================================================
-- 0003 — Order tracking timeline, delivery estimates by Australian
-- state, and short stock holds during payment.
-- ============================================================

-- ── 1. New order status ────────────────────────────────────
-- (A new enum value can't be used in the same transaction, so nothing
--  below compares against it except inside function bodies.)
alter type public.order_status add value if not exists 'out_for_delivery' after 'shipped';

-- ── 2. Delivery details on orders ──────────────────────────
alter table public.orders
  add column if not exists carrier              text,
  add column if not exists tracking_number      text,
  add column if not exists tracking_url         text check (tracking_url is null or tracking_url ~ '^https://'),
  add column if not exists delivery_zone        text,
  add column if not exists est_delivery_from    date,
  add column if not exists est_delivery_to      date,
  add column if not exists delivered_at         timestamptz,
  add column if not exists last_notified_status text;   -- last status the customer was emailed about

-- ── 3. Timeline (one row per step; customers can read their own) ──
create table public.order_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders(id) on delete cascade,
  status      text not null check (status in ('placed','paid','needs_attention','fulfilled','shipped',
                                              'out_for_delivery','delivered','cancelled','refunded','note')),
  note        text check (note is null or length(note) <= 500),
  created_at  timestamptz not null default now(),
  created_by  uuid references auth.users(id) on delete set null
);
create index on public.order_events (order_id, created_at);
alter table public.order_events enable row level security;
create policy "order_events: read own" on public.order_events
  for select using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

-- ── 4. Delivery zones: estimated business days by state ────
create table public.delivery_zones (
  id           uuid primary key default gen_random_uuid(),
  country      text not null default 'AU' check (country ~ '^[A-Z]{2}$'),
  region_code  text not null check (region_code ~ '^[A-Z]{2,3}$'),
  label        text not null,
  days_min     int  not null check (days_min between 0 and 60),
  days_max     int  not null check (days_max between 0 and 60),
  sort_order   int  not null default 0,
  is_active    boolean not null default true,
  unique (country, region_code),
  check (days_max >= days_min)
);
alter table public.delivery_zones enable row level security;
create policy "delivery_zones: public read active" on public.delivery_zones for select using (is_active);

-- [PLACEHOLDER] business days from order to delivery, including packing.
-- Set real values in Admin → Shipping based on where you dispatch from.
insert into public.delivery_zones (country, region_code, label, days_min, days_max, sort_order) values
  ('AU', 'NSW', 'New South Wales',              2, 5,  1),
  ('AU', 'VIC', 'Victoria',                     2, 5,  2),
  ('AU', 'QLD', 'Queensland',                   3, 6,  3),
  ('AU', 'WA',  'Western Australia',            4, 9,  4),
  ('AU', 'SA',  'South Australia',              3, 6,  5),
  ('AU', 'TAS', 'Tasmania',                     4, 8,  6),
  ('AU', 'ACT', 'Australian Capital Territory', 2, 5,  7),
  ('AU', 'NT',  'Northern Territory',           5, 10, 8)
on conflict (country, region_code) do nothing;

-- ── 5. Ship within Australia ───────────────────────────────
-- Retire the earlier placeholder rates (US/international) and add an
-- Australia-wide placeholder rate. Real prices: Admin → Shipping.
update public.shipping_rates set is_active = false
 where label like '%[PLACEHOLDER]%' and region in ('domestic', 'international');
insert into public.shipping_rates (region, label, countries, price_cents, free_over_cents, est_days_min, est_days_max, sort_order)
values ('au-standard', '[PLACEHOLDER] Standard delivery (Australia)', '{AU}', 1000, 10000, 2, 10, 0)
on conflict (region) do nothing;

-- ── 6. Stock holds while a shopper is on the payment page ──
create table public.stock_holds (
  order_id    uuid not null references public.orders(id) on delete cascade,
  variant_id  uuid not null references public.product_variants(id) on delete cascade,
  quantity    int  not null check (quantity > 0),
  expires_at  timestamptz not null,
  primary key (order_id, variant_id)
);
create index on public.stock_holds (variant_id, expires_at);
alter table public.stock_holds enable row level security;   -- no policies: server only

-- Active holds per variant (read by the server to show available stock).
create view public.stock_held with (security_invoker = true) as
  select variant_id, sum(quantity)::int as held
    from public.stock_holds
   where expires_at > now()
   group by variant_id;
revoke all on public.stock_held from anon, authenticated;
grant select on public.stock_held to service_role;

-- Reserve every item of a pending order. Returns NULL on success, or a
-- shopper-friendly message if something is no longer available.
create or replace function public.hold_stock(p_order_id uuid, p_minutes int)
returns text
language plpgsql security definer set search_path = public as $$
declare
  it record;
begin
  delete from public.stock_holds where expires_at <= now();

  -- Lock the variants in a fixed order (same order as confirm_order_payment) to avoid deadlocks.
  perform 1 from public.product_variants v
   where v.id in (select oi.variant_id from public.order_items oi where oi.order_id = p_order_id)
   order by v.id
   for update;

  for it in
    select oi.variant_id, oi.quantity, oi.name, oi.size, oi.color, v.stock,
           coalesce((select sum(h.quantity) from public.stock_holds h
                      where h.variant_id = oi.variant_id and h.order_id <> p_order_id
                        and h.expires_at > now()), 0) as held
      from public.order_items oi
      join public.product_variants v on v.id = oi.variant_id
     where oi.order_id = p_order_id
  loop
    if it.stock - it.held < it.quantity then
      return format('%s (%s, %s) has just sold out or is reserved by another shopper.', it.name, it.size, it.color);
    end if;
  end loop;

  insert into public.stock_holds (order_id, variant_id, quantity, expires_at)
  select oi.order_id, oi.variant_id, oi.quantity, now() + make_interval(mins => p_minutes)
    from public.order_items oi
   where oi.order_id = p_order_id and oi.variant_id is not null
  on conflict (order_id, variant_id)
  do update set quantity = excluded.quantity, expires_at = excluded.expires_at;

  return null;
end $$;
revoke all on function public.hold_stock(uuid, int) from public, anon, authenticated;
grant execute on function public.hold_stock(uuid, int) to service_role;

-- ── 7. Payment confirmation: respect other shoppers' holds, release
--      this order's hold, and start the timeline. ────────────────
create or replace function public.confirm_order_payment(
  p_order_id uuid,
  p_session_id text,
  p_payment_intent text,
  p_amount_total int,
  p_currency text,
  p_email text,
  p_shipping jsonb
) returns public.order_status
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
  it record;
  problem text := null;
  result public.order_status;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'order % not found', p_order_id;
  end if;

  -- Already processed (webhook retry) → no-op
  if o.status <> 'pending_payment' and o.status <> 'cancelled' then
    return o.status;
  end if;

  if o.stripe_session_id is distinct from p_session_id then
    problem := 'Checkout session does not match order';
  elsif o.total_cents <> p_amount_total or lower(o.currency) <> lower(p_currency) then
    problem := format('Paid amount %s %s does not match order total %s %s',
                      p_amount_total, p_currency, o.total_cents, o.currency);
  end if;

  if problem is null then
    for it in
      select oi.variant_id, oi.quantity, v.stock,
             coalesce((select sum(h.quantity) from public.stock_holds h
                        where h.variant_id = oi.variant_id and h.order_id <> o.id
                          and h.expires_at > now()), 0) as held_by_others
        from public.order_items oi
        join public.product_variants v on v.id = oi.variant_id
       where oi.order_id = o.id
       order by oi.variant_id
         for update of v
    loop
      if it.stock - it.held_by_others < it.quantity then
        problem := 'Insufficient stock for one or more items at payment time';
        exit;
      end if;
    end loop;
  end if;

  if problem is null then
    update public.product_variants v
       set stock = v.stock - oi.quantity
      from public.order_items oi
     where oi.order_id = o.id and v.id = oi.variant_id;

    if o.discount_id is not null then
      update public.discounts set times_redeemed = times_redeemed + 1 where id = o.discount_id;
    end if;
  end if;

  delete from public.stock_holds where order_id = o.id;

  result := case when problem is null then 'paid'::public.order_status
                 else 'needs_attention'::public.order_status end;

  update public.orders
     set status = result,
         attention_reason = problem,
         stripe_payment_intent = p_payment_intent,
         email = coalesce(p_email, email),
         shipping_address = coalesce(p_shipping, shipping_address),
         paid_at = now(),
         updated_at = now()
   where id = o.id;

  insert into public.order_events (order_id, status, created_at)
  select o.id, 'placed', o.created_at
   where not exists (select 1 from public.order_events e where e.order_id = o.id and e.status = 'placed');
  insert into public.order_events (order_id, status) values (o.id, result::text);

  return result;
end $$;

revoke all on function public.confirm_order_payment from public, anon, authenticated;
grant execute on function public.confirm_order_payment to service_role;
