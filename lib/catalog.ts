import 'server-only';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { logError } from '@/lib/security';
import type { DeliveryZone } from '@/lib/delivery';
import { sizeSort, type BlogPost, type Category, type Product, type ShippingRate } from '@/lib/types';

/**
 * Public catalogue reads. Uses the service client but ALWAYS filters to active
 * rows, so nothing unpublished is ever exposed. (Keeps reads independent of
 * whether a visitor is signed in.)
 */
const PRODUCT_SELECT =
  '*, product_images(id,url,alt,sort_order), product_variants(id,product_id,sku,size,color,color_hex,stock,is_active)';

/** Logs a failed catalogue read (code + message only) so it shows in the host's logs instead of an empty page with no clue. */
function logged<T extends { error: { code?: string; message?: string } | null }>(context: string, res: T): T {
  if (res.error) logError(`catalog.${context}`, `[${res.error.code ?? 'no-code'}] ${res.error.message ?? 'unknown error'}`);
  return res;
}

function tidy(p: Product): Product {
  return {
    ...p,
    product_images: [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    product_variants: (p.product_variants ?? []).filter((v) => v.is_active),
  };
}

export async function getCategories(): Promise<Category[]> {
  const { data } = logged('getCategories', await createSupabaseAdmin()
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order'));
  return (data as Category[]) ?? [];
}

export async function getActiveProducts(): Promise<Product[]> {
  const { data } = logged('getActiveProducts', await createSupabaseAdmin()
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('is_active', true)
    .order('created_at', { ascending: false }));
  return withHolds(((data as Product[]) ?? []).map(tidy));
}

/**
 * Shows *available* stock: items other shoppers have reserved while paying are
 * subtracted, so a size reads "Out of stock" while the last one is on hold.
 */
async function withHolds(products: Product[]): Promise<Product[]> {
  const { data } = logged('stockHeld', await createSupabaseAdmin().from('stock_held').select('variant_id, held'));
  if (!data?.length) return products;
  const held = new Map((data as { variant_id: string; held: number }[]).map((h) => [h.variant_id, h.held]));
  return products.map((p) => ({
    ...p,
    product_variants: p.product_variants.map((v) => ({ ...v, stock: Math.max(0, v.stock - (held.get(v.id) ?? 0)) })),
  }));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const { data } = logged('getProductBySlug', await createSupabaseAdmin()
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle());
  return data ? (await withHolds([tidy(data as Product)]))[0] : null;
}

export async function getShippingRates(): Promise<ShippingRate[]> {
  const { data } = logged('getShippingRates', await createSupabaseAdmin()
    .from('shipping_rates')
    .select('*')
    .eq('is_active', true)
    .order('sort_order'));
  return (data as ShippingRate[]) ?? [];
}

export async function getDeliveryZones(): Promise<DeliveryZone[]> {
  const { data } = logged('getDeliveryZones', await createSupabaseAdmin()
    .from('delivery_zones')
    .select('*')
    .eq('is_active', true)
    .order('sort_order'));
  return (data as DeliveryZone[]) ?? [];
}

// ── Blog (published posts only) ────────────────────────────
export async function getPublishedPosts(limit = 50): Promise<BlogPost[]> {
  const { data } = logged('getPublishedPosts', await createSupabaseAdmin()
    .from('blog_posts')
    .select('*')
    .eq('is_published', true)
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false })
    .limit(limit));
  return (data as BlogPost[]) ?? [];
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  const { data } = logged('getPostBySlug', await createSupabaseAdmin()
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .eq('is_published', true)
    .lte('published_at', new Date().toISOString())
    .maybeSingle());
  return (data as BlogPost) ?? null;
}

export const totalStock =(p: Product) => p.product_variants.reduce((n, v) => n + v.stock, 0);

export function stockLabel(stock: number): { text: string; tone: 'ok' | 'low' | 'out' } {
  if (stock <= 0) return { text: 'Out of stock', tone: 'out' };
  if (stock <= 3) return { text: `Low stock — ${stock} left`, tone: 'low' };
  return { text: 'In stock', tone: 'ok' };
}

// ── Search / filter / sort ─────────────────────────────────
export type ShopQuery = {
  q?: string;
  size?: string[];
  color?: string[];
  fit?: string;
  min?: number;
  max?: number;
  inStock?: boolean;
  sort?: 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'name';
};

export function parseShopQuery(sp: Record<string, string | string[] | undefined>): ShopQuery {
  const arr = (v: string | string[] | undefined) =>
    (Array.isArray(v) ? v : v ? [v] : []).map((s) => s.slice(0, 40)).slice(0, 20);
  const num = (v: string | string[] | undefined) => {
    const n = Number(Array.isArray(v) ? v[0] : v);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const sorts = ['featured', 'newest', 'price-asc', 'price-desc', 'name'] as const;
  const sort = (Array.isArray(sp.sort) ? sp.sort[0] : sp.sort) as ShopQuery['sort'];
  return {
    q: (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 80) || undefined,
    size: arr(sp.size),
    color: arr(sp.color),
    fit: (Array.isArray(sp.fit) ? sp.fit[0] : sp.fit)?.slice(0, 40) || undefined,
    min: num(sp.min),
    max: num(sp.max),
    inStock: sp.inStock === '1',
    sort: sort && sorts.includes(sort) ? sort : 'featured',
  };
}

// ── Category tree ──────────────────────────────────────────
export type CategoryNode = Category & { children: Category[] };

/** Top-level categories with their (sorted) subcategories. */
export function categoryTree(categories: Category[]): CategoryNode[] {
  return categories
    .filter((c) => !c.parent_id)
    .map((c) => ({ ...c, children: categories.filter((x) => x.parent_id === c.id) }));
}

/** IDs of a category and every category beneath it. */
function descendantIds(categories: Category[], id: string): Set<string> {
  const ids = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of categories) if (c.parent_id && ids.has(c.parent_id) && !ids.has(c.id)) { ids.add(c.id); grew = true; }
  }
  return ids;
}

/**
 * Products belonging to a category page:
 * - 'category': assigned to it or to any of its subcategories (Women shows dresses, tops, …)
 * - 'new' / 'sale' / 'plus': the flag, limited to the parent's products when nested (Women › Plus size)
 */
export function productsInCategory(products: Product[], categories: Category[], category: Category): Product[] {
  if (category.kind === 'category') {
    const ids = descendantIds(categories, category.id);
    return products.filter((p) => p.category_id && ids.has(p.category_id));
  }
  const scope = category.parent_id ? descendantIds(categories, category.parent_id) : null;
  const inScope = (p: Product) => !scope || (p.category_id != null && scope.has(p.category_id));
  const flag = (p: Product) =>
    category.kind === 'new' ? p.is_new : category.kind === 'sale' ? p.compare_at_cents != null : p.is_plus_size;
  return products.filter((p) => inScope(p) && flag(p));
}

/** Catalogue is small, so filtering happens in memory on the server. Move to SQL if it grows into the thousands. */
export function filterProducts(products: Product[], categories: Category[], category: Category | null, q: ShopQuery): Product[] {
  let list = category ? productsInCategory(products, categories, category) : products;
  if (q.q) {
    const needle = q.q.toLowerCase();
    list = list.filter((p) =>
      [p.name, p.summary, p.description, p.fabric, p.fit, ...p.sensory_notes]
        .filter(Boolean)
        .some((s) => s!.toLowerCase().includes(needle)),
    );
  }
  if (q.size?.length) list = list.filter((p) => p.product_variants.some((v) => q.size!.includes(v.size)));
  if (q.color?.length) list = list.filter((p) => p.product_variants.some((v) => q.color!.includes(v.color)));
  if (q.fit) list = list.filter((p) => p.fit?.toLowerCase().includes(q.fit!.toLowerCase()));
  if (q.min != null) list = list.filter((p) => p.price_cents >= q.min! * 100);
  if (q.max != null) list = list.filter((p) => p.price_cents <= q.max! * 100);
  if (q.inStock) list = list.filter((p) => totalStock(p) > 0);

  const sorted = [...list];
  switch (q.sort) {
    case 'newest':
      sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
      break;
    case 'price-asc':
      sorted.sort((a, b) => a.price_cents - b.price_cents);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price_cents - a.price_cents);
      break;
    case 'name':
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    default:
      sorted.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
  }
  return sorted;
}

export function facetValues(products: Product[]) {
  const sizes = new Set<string>();
  const colors = new Map<string, string | null>();
  const fits = new Set<string>();
  const FIT_KEYWORDS = ['Relaxed', 'Regular', 'Slim', 'Oversized', 'Wide'];
  for (const p of products) {
    for (const k of FIT_KEYWORDS) if (p.fit?.toLowerCase().includes(k.toLowerCase())) fits.add(k);
    for (const v of p.product_variants) {
      sizes.add(v.size);
      colors.set(v.color, v.color_hex);
    }
  }
  return {
    sizes: [...sizes].sort(sizeSort),
    colors: [...colors].map(([name, hex]) => ({ name, hex })),
    fits: [...fits],
  };
}
