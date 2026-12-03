-- ============================================================
-- Raagi — subcategories, plus size, blog
-- ============================================================

-- ── Category hierarchy (Women › Dresses, Men › Bottoms, …) ──
alter table public.categories
  add column parent_id uuid references public.categories(id) on delete cascade;
create index on public.categories (parent_id, sort_order);

-- New collection type 'plus' = products flagged plus size (within the parent, if any).
-- 'new' and 'sale' also respect the parent: Women › New arrivals shows only women's new pieces.
alter table public.categories drop constraint categories_kind_check;
alter table public.categories
  add constraint categories_kind_check check (kind in ('category', 'new', 'sale', 'plus'));

alter table public.products
  add column is_plus_size boolean not null default false;

-- ── Blog ──
create table public.blog_posts (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title         text not null,
  excerpt       text,
  body          text not null default '',
  cover_url     text,
  cover_alt     text,
  author        text,
  is_published  boolean not null default false,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on public.blog_posts (published_at desc) where is_published;

alter table public.blog_posts enable row level security;
create policy "blog: read published" on public.blog_posts
  for select using (is_published and published_at <= now());
-- Writes only through admin server actions (service role).
