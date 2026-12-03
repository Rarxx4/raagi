-- ============================================================
-- Raagi store — initial schema
-- Run with `supabase db push` or paste into the Supabase SQL editor.
--
-- Access model (least privilege):
--   * Row Level Security is ON for every table.
--   * The public (anon) role may only READ the active catalogue.
--   * Signed-in customers may read/write ONLY their own rows
--     (profile name, addresses, wishlist) and read their own orders.
--   * Everything else (orders writes, inventory, discounts, content,
--     support, audit log) is done by server code using the service-role
--     key AFTER the app has checked the user's role. No browser code ever
--     receives the service-role key.
--   * Roles live in profiles.role and users cannot change their own role.
-- ============================================================

create extension if not exists pgcrypto;

-- ── Roles & profiles ───────────────────────────────────────
create type public.user_role as enum ('customer', 'staff', 'owner');

create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  role        public.user_role not null default 'customer',
  created_at  timestamptz not null default now()
);

-- New auth users always start as plain customers.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Catalogue ──────────────────────────────────────────────
-- kind: 'category' = products are assigned to it directly
--       'new'      = shows products flagged is_new
--       'sale'     = shows products with a compare_at price
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  description text,
  kind        text not null default 'category' check (kind in ('category','new','sale')),
  sort_order  int  not null default 0,
  is_active   boolean not null default true
);

create table public.products (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name              text not null,
  summary           text,
  description       text,
  category_id       uuid references public.categories(id) on delete set null,
  price_cents       int  not null check (price_cents > 0),
  compare_at_cents  int  check (compare_at_cents is null or compare_at_cents > price_cents),
  fabric            text,
  fit               text,
  sensory_notes     text[] not null default '{}',
  care              text,
  delivery_info     text,
  size_guide        text,
  is_active         boolean not null default false,
  is_featured       boolean not null default false,
  is_new            boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index on public.products (category_id) where is_active;

create table public.product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  url         text not null,
  alt         text not null default '',
  sort_order  int  not null default 0
);
create index on public.product_images (product_id, sort_order);

create table public.product_variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  sku         text not null unique,
  size        text not null,
  color       text not null,
  color_hex   text check (color_hex is null or color_hex ~ '^#[0-9a-fA-F]{6}$'),
  stock       int  not null default 0 check (stock >= 0),
  is_active   boolean not null default true,
  unique (product_id, size, color)
);
create index on public.product_variants (product_id);

-- ── Shipping & discounts ───────────────────────────────────
create table public.shipping_rates (
  id              uuid primary key default gen_random_uuid(),
  region          text not null unique,          -- e.g. 'domestic'
  label           text not null,                 -- shown to shoppers
  countries       text[] not null default '{}',  -- ISO-3166 alpha-2, used for Stripe address collection
  price_cents     int  not null check (price_cents >= 0),
  free_over_cents int  check (free_over_cents is null or free_over_cents > 0),
  est_days_min    int  not null default 3,
  est_days_max    int  not null default 7,
  sort_order      int  not null default 0,
  is_active       boolean not null default true
);

create table public.discounts (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,32}$'),
  kind               text not null check (kind in ('percent','fixed')),
  value              int  not null check (value > 0),   -- percent (1-100) or cents
  min_subtotal_cents int  not null default 0,
  starts_at          timestamptz,
  ends_at            timestamptz,
  max_redemptions    int,
  times_redeemed     int  not null default 0,
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100)
);

-- ── Orders ─────────────────────────────────────────────────
create type public.order_status as enum (
  'pending_payment',   -- created, Stripe Checkout not yet completed
  'paid',              -- confirmed by signed Stripe webhook
  'needs_attention',   -- paid, but stock or amount check failed — staff must review
  'fulfilled',
  'shipped',
  'delivered',
  'cancelled',
  'refunded'
);

create table public.orders (
  id                     uuid primary key default gen_random_uuid(),
  order_number           bigint generated always as identity unique,
  user_id                uuid references auth.users(id) on delete set null,
  email                  text,
  status                 public.order_status not null default 'pending_payment',
  currency               text not null,
  subtotal_cents         int not null,
  discount_cents         int not null default 0,
  shipping_cents         int not null default 0,
  total_cents            int not null,
  discount_id            uuid references public.discounts(id) on delete set null,
  discount_code          text,
  shipping_region        text,
  shipping_address       jsonb,
  stripe_session_id      text unique,
  stripe_payment_intent  text,
  attention_reason       text,
  tracking_info          text,
  created_at             timestamptz not null default now(),
  paid_at                timestamptz,
  updated_at             timestamptz not null default now()
);
create index on public.orders (user_id, created_at desc);
create index on public.orders (status, created_at desc);

create table public.order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.orders(id) on delete cascade,
  product_id        uuid references public.products(id) on delete set null,
  variant_id        uuid references public.product_variants(id) on delete set null,
  name              text not null,
  size              text not null,
  color             text not null,
  sku               text not null,
  unit_price_cents  int not null,
  quantity          int not null check (quantity > 0)
);
create index on public.order_items (order_id);

-- Idempotency for Stripe webhooks
create table public.stripe_events (
  id           text primary key,
  type         text not null,
  received_at  timestamptz not null default now()
);

-- ── Customer data ──────────────────────────────────────────
create table public.addresses (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  label        text,
  full_name    text not null,
  line1        text not null,
  line2        text,
  city         text not null,
  region       text,
  postal_code  text not null,
  country      text not null check (country ~ '^[A-Z]{2}$'),
  phone        text,
  is_default   boolean not null default false,
  created_at   timestamptz not null default now()
);
create index on public.addresses (user_id);

create table public.wishlist_items (
  user_id     uuid not null references auth.users(id) on delete cascade,
  product_id  uuid not null references public.products(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- ── Newsletter (explicit consent + unsubscribe token) ──────
create table public.newsletter_subscribers (
  id                 uuid primary key default gen_random_uuid(),
  email              text not null unique,
  consent_text       text not null,
  consented_at       timestamptz not null default now(),
  source             text,
  unsubscribe_token  text not null unique default encode(gen_random_bytes(24), 'hex'),
  unsubscribed_at    timestamptz
);

-- ── Support, content, audit ────────────────────────────────
create table public.support_tickets (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references auth.users(id) on delete set null,
  name            text not null,
  email           text not null,
  subject         text not null,
  message         text not null,
  order_number    bigint,
  status          text not null default 'open' check (status in ('open','pending','closed')),
  internal_notes  text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.site_content (
  key         text primary key,
  value       text not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users(id) on delete set null
);

create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  actor_email text,
  action      text not null,
  entity      text not null,
  entity_id   text,
  details     jsonb,
  created_at  timestamptz not null default now()
);
create index on public.audit_log (created_at desc);

-- ── Row Level Security ─────────────────────────────────────
alter table public.profiles               enable row level security;
alter table public.categories             enable row level security;
alter table public.products               enable row level security;
alter table public.product_images         enable row level security;
alter table public.product_variants       enable row level security;
alter table public.shipping_rates         enable row level security;
alter table public.discounts              enable row level security;
alter table public.orders                 enable row level security;
alter table public.order_items            enable row level security;
alter table public.stripe_events          enable row level security;
alter table public.addresses              enable row level security;
alter table public.wishlist_items         enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.support_tickets        enable row level security;
alter table public.site_content           enable row level security;
alter table public.audit_log              enable row level security;

-- Public catalogue (read-only)
create policy "catalogue: read active categories" on public.categories
  for select using (is_active);
create policy "catalogue: read active products" on public.products
  for select using (is_active);
create policy "catalogue: read images of active products" on public.product_images
  for select using (exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "catalogue: read variants of active products" on public.product_variants
  for select using (is_active and exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "catalogue: read active shipping rates" on public.shipping_rates
  for select using (is_active);
create policy "content: public read" on public.site_content
  for select using (true);

-- Own profile: read only (name changes go through a server action)
create policy "profiles: read own" on public.profiles
  for select using (auth.uid() = id);

-- Own orders: read only
create policy "orders: read own" on public.orders
  for select using (auth.uid() = user_id);
create policy "order_items: read own" on public.order_items
  for select using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

-- Own addresses & wishlist: full control of own rows
create policy "addresses: own" on public.addresses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "wishlist: own" on public.wishlist_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- No policies on discounts, stripe_events, newsletter_subscribers,
-- support_tickets, audit_log → only the service role can touch them.

-- Audit log is append-only even for the service role's normal use.
revoke update, delete on public.audit_log from anon, authenticated, service_role;

-- ── Payment confirmation (called ONLY from the verified webhook) ──
-- Atomically: checks the paid amount matches the server-computed total,
-- locks and decrements stock, counts the discount redemption, and marks
-- the order paid. If anything does not line up, the order is flagged
-- 'needs_attention' instead (payment is never silently lost).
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
      select oi.variant_id, oi.quantity, v.stock
      from public.order_items oi
      join public.product_variants v on v.id = oi.variant_id
      where oi.order_id = o.id
      order by oi.variant_id
      for update of v
    loop
      if it.stock < it.quantity then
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

  update public.orders
     set status = case when problem is null then 'paid'::public.order_status
                       else 'needs_attention'::public.order_status end,
         attention_reason = problem,
         stripe_payment_intent = p_payment_intent,
         email = coalesce(p_email, email),
         shipping_address = coalesce(p_shipping, shipping_address),
         paid_at = now(),
         updated_at = now()
   where id = o.id;

  return case when problem is null then 'paid'::public.order_status
              else 'needs_attention'::public.order_status end;
end $$;

revoke all on function public.confirm_order_payment from public, anon, authenticated;
grant execute on function public.confirm_order_payment to service_role;

-- ── Product images bucket (public read, writes via service role only) ──
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;
