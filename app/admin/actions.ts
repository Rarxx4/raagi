'use server';

import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { audit } from '@/lib/audit';
import { CONTENT_KEYS, type ContentKey } from '@/lib/content-defaults';
import { CARRIERS, defaultTrackingUrl } from '@/lib/delivery';
import { addEvent, notifyCustomer } from '@/lib/orders';
import { sendOrderToShippit, shippitConfigured, shippitLabelUrl, syncFromShippit } from '@/lib/shippit';

/**
 * Every admin action:
 *   1. re-checks role + MFA + the specific permission (requireStaff),
 *   2. validates input with zod,
 *   3. writes with the service client,
 *   4. records an audit-log entry.
 * Server Actions are POST-only and origin-checked by Next.js (CSRF protection).
 */

const back = (path: string, msg: string, error = false): never =>
  redirect(`${path}${path.includes('?') ? '&' : '?'}${error ? 'error' : 'saved'}=${encodeURIComponent(msg)}`);

const money = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'Use a number like 45 or 45.00')
  .transform((s) => Math.round(Number(s) * 100));
const optMoney = z.union([z.literal('').transform(() => null), money]);
const str = (max: number) => z.string().trim().max(max);
const optStr = (max: number) => str(max).transform((s) => s || null);
const bool = z.union([z.literal('on'), z.literal('true')]).optional().transform((v) => !!v);
const firstIssue = (e: z.ZodError) => `${e.issues[0].path.join('.')}: ${e.issues[0].message}`;

// ── Products ───────────────────────────────────────────────
const productSchema = z.object({
  name: str(120).min(1, 'Name is required'),
  slug: str(80).regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and dashes'),
  summary: optStr(240),
  description: optStr(5000),
  category_id: z.union([z.literal('').transform(() => null), z.uuid()]),
  price_cents: money.refine((n) => n > 0, 'Price must be above 0'),
  compare_at_cents: optMoney,
  fabric: optStr(300),
  fit: optStr(200),
  sensory_notes: z.string().max(2000).transform((s) => s.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 12)),
  care: optStr(1000),
  delivery_info: optStr(1000),
  size_guide: optStr(3000),
  is_active: bool,
  is_featured: bool,
  is_new: bool,
  is_plus_size: bool,
  gots_certified: bool,
  gots_details: optStr(300),
  weight_grams: z
    .union([z.literal('').transform(() => null), z.coerce.number().int('Weight: whole grams, e.g. 350').min(1).max(30000)])
    .optional(),
});

export async function saveProduct(form: FormData) {
  const user = await requireStaff('products:write');
  const id = String(form.get('id') ?? '');
  const path = id ? `/admin/products/${id}` : '/admin/products/new';
  const parsed = productSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) back(path, firstIssue(parsed.error!), true);
  const data = parsed.data!;
  if (data.compare_at_cents != null && data.compare_at_cents <= data.price_cents) back(path, 'The "was" price must be higher than the price.', true);

  const db = createSupabaseAdmin();
  const row = { ...data, updated_at: new Date().toISOString() };
  const res = id
    ? await db.from('products').update(row).eq('id', id).select('id').single()
    : await db.from('products').insert(row).select('id').single();
  if (res.error) back(path, res.error.code === '23505' ? 'That URL slug is already used.' : 'Could not save the product.', true);

  await audit(user, id ? 'product.update' : 'product.create', 'product', res.data!.id, { name: data.name, price_cents: data.price_cents, is_active: data.is_active });
  revalidatePath('/', 'layout');
  back(`/admin/products/${res.data!.id}`, 'Product saved.');
}

export async function deleteProduct(form: FormData) {
  const user = await requireStaff('products:write');
  const id = z.uuid().parse(form.get('id'));
  const db = createSupabaseAdmin();
  const { data: p } = await db.from('products').select('name').eq('id', id).single();
  const { error } = await db.from('products').delete().eq('id', id);
  if (error) back(`/admin/products/${id}`, 'Could not delete. Products with orders can be hidden (untick Active) instead.', true);
  await audit(user, 'product.delete', 'product', id, { name: p?.name });
  revalidatePath('/', 'layout');
  back('/admin/products', 'Product deleted.');
}

const variantSchema = z.object({
  product_id: z.uuid(),
  sku: str(60).min(1, 'SKU is required').regex(/^[A-Za-z0-9_-]+$/, 'SKU: letters, numbers, - and _ only'),
  size: str(30).min(1, 'Size is required'),
  color: str(40).min(1, 'Colour is required'),
  color_hex: z.union([z.literal('').transform(() => null), z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Colour code like #c9b99a')]),
  stock: z.coerce.number().int().min(0).max(100000),
  is_active: bool,
});

export async function saveVariant(form: FormData) {
  const user = await requireStaff('products:write');
  const productId = String(form.get('product_id'));
  const path = `/admin/products/${productId}`;
  const parsed = variantSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) back(path, firstIssue(parsed.error!), true);
  const id = String(form.get('id') ?? '');
  const db = createSupabaseAdmin();
  const { error } = id
    ? await db.from('product_variants').update(parsed.data!).eq('id', id)
    : await db.from('product_variants').insert(parsed.data!);
  if (error) back(path, error.code === '23505' ? 'That SKU or size/colour combination already exists.' : 'Could not save the variant.', true);
  await audit(user, id ? 'variant.update' : 'variant.create', 'variant', id || parsed.data!.sku, { ...parsed.data! });
  revalidatePath('/', 'layout');
  back(path, 'Variant saved.');
}

export async function deleteVariant(form: FormData) {
  const user = await requireStaff('products:write');
  const id = z.uuid().parse(form.get('id'));
  const productId = z.uuid().parse(form.get('product_id'));
  await createSupabaseAdmin().from('product_variants').delete().eq('id', id);
  await audit(user, 'variant.delete', 'variant', id);
  back(`/admin/products/${productId}`, 'Variant removed.');
}

const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' };

export async function uploadImage(form: FormData) {
  const user = await requireStaff('products:write');
  const productId = z.uuid().parse(form.get('product_id'));
  const path = `/admin/products/${productId}`;
  const file = form.get('file');
  const alt = str(200).parse(form.get('alt') ?? '');
  if (!(file instanceof File) || file.size === 0) back(path, 'Choose an image file.', true);
  const f = file as File;
  const ext = IMAGE_TYPES[f.type];
  if (!ext) back(path, 'Use a JPG, PNG, WebP or AVIF image.', true);
  if (f.size > 5 * 1024 * 1024) back(path, 'Images must be 5 MB or smaller.', true);
  if (!alt) back(path, 'Add a short description of the photo (alt text) for screen-reader users.', true);

  const db = createSupabaseAdmin();
  const key = `${productId}/${randomUUID()}.${ext}`;
  const { error } = await db.storage.from('product-images').upload(key, Buffer.from(await f.arrayBuffer()), { contentType: f.type, upsert: false });
  if (error) back(path, 'Upload failed. Please try again.', true);
  const { data: pub } = db.storage.from('product-images').getPublicUrl(key);
  const { count } = await db.from('product_images').select('id', { count: 'exact', head: true }).eq('product_id', productId);
  await db.from('product_images').insert({ product_id: productId, url: pub.publicUrl, alt, sort_order: count ?? 0 });
  await audit(user, 'image.upload', 'product', productId, { key });
  revalidatePath('/', 'layout');
  back(path, 'Image added.');
}

export async function deleteImage(form: FormData) {
  const user = await requireStaff('products:write');
  const id = z.uuid().parse(form.get('id'));
  const productId = z.uuid().parse(form.get('product_id'));
  const db = createSupabaseAdmin();
  const { data: img } = await db.from('product_images').select('url').eq('id', id).single();
  const marker = '/product-images/';
  if (img?.url.includes(marker)) await db.storage.from('product-images').remove([img.url.split(marker)[1]]);
  await db.from('product_images').delete().eq('id', id);
  await audit(user, 'image.delete', 'product', productId, { image: id });
  revalidatePath('/', 'layout');
  back(`/admin/products/${productId}`, 'Image removed.');
}

// ── Inventory ──────────────────────────────────────────────
export async function setStock(form: FormData) {
  const user = await requireStaff('inventory:write');
  const id = z.uuid().parse(form.get('id'));
  const stock = z.coerce.number().int().min(0).max(100000).safeParse(form.get('stock'));
  if (!stock.success) back('/admin/inventory', 'Stock must be a whole number, 0 or more.', true);
  const db = createSupabaseAdmin();
  const { data: before } = await db.from('product_variants').select('stock, sku').eq('id', id).single();
  await db.from('product_variants').update({ stock: stock.data }).eq('id', id);
  await audit(user, 'inventory.set', 'variant', id, { sku: before?.sku, from: before?.stock, to: stock.data });
  revalidatePath('/', 'layout');
  back('/admin/inventory', `Stock for ${before?.sku} set to ${stock.data}.`);
}

// ── Categories ─────────────────────────────────────────────
export async function saveCategory(form: FormData) {
  const user = await requireStaff('products:write');
  const parsed = z
    .object({
      name: str(60).min(1, 'Name is required'),
      slug: str(60).regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers and dashes'),
      description: optStr(500),
      kind: z.enum(['category', 'new', 'sale', 'plus']),
      parent_id: z.union([z.literal('').transform(() => null), z.uuid()]),
      sort_order: z.coerce.number().int().min(0).max(999),
      is_active: bool,
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) back('/admin/categories', firstIssue(parsed.error!), true);
  const id = String(form.get('id') ?? '');
  if (id && parsed.data!.parent_id === id) back('/admin/categories', 'A category cannot be inside itself.', true);
  const db = createSupabaseAdmin();
  if (parsed.data!.parent_id) {
    // Keep the menu two levels deep: the parent must itself be top-level.
    const { data: parent } = await db.from('categories').select('parent_id').eq('id', parsed.data!.parent_id).single();
    if (parent?.parent_id) back('/admin/categories', 'Choose a top-level category (like Women or Men) as the parent.', true);
  }
  const { error } = id ? await db.from('categories').update(parsed.data!).eq('id', id) : await db.from('categories').insert(parsed.data!);
  if (error) back('/admin/categories', error.code === '23505' ? 'That slug is already used.' : 'Could not save.', true);
  await audit(user, id ? 'category.update' : 'category.create', 'category', id || parsed.data!.slug, parsed.data!);
  revalidatePath('/', 'layout');
  back('/admin/categories', 'Category saved.');
}

// ── Blog ───────────────────────────────────────────────────
const blogSchema = z.object({
  title: str(160).min(1, 'Title is required'),
  slug: str(100).regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and dashes'),
  excerpt: optStr(400),
  body: z.string().max(50000),
  author: optStr(80),
  cover_alt: optStr(200),
  published_at: z.string().trim().transform((s) => (s ? new Date(s).toISOString() : null)),
  is_published: bool,
});

export async function saveBlogPost(form: FormData) {
  const user = await requireStaff('blog:write');
  const id = String(form.get('id') ?? '');
  const path = id ? `/admin/blog/${id}` : '/admin/blog/new';
  const parsed = blogSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) back(path, firstIssue(parsed.error!), true);
  const d = parsed.data!;
  const db = createSupabaseAdmin();

  const row: Record<string, unknown> = {
    ...d,
    // Publishing without a date means "now"; a future date schedules it.
    published_at: d.is_published ? d.published_at ?? new Date().toISOString() : d.published_at,
    updated_at: new Date().toISOString(),
  };

  // Optional cover image
  const file = form.get('cover');
  if (file instanceof File && file.size > 0) {
    const ext = IMAGE_TYPES[file.type];
    if (!ext) back(path, 'Cover must be a JPG, PNG, WebP or AVIF image.', true);
    if (file.size > 5 * 1024 * 1024) back(path, 'Cover image must be 5 MB or smaller.', true);
    if (!d.cover_alt) back(path, 'Describe the cover image (alt text) for screen-reader users.', true);
    const key = `blog/${randomUUID()}.${ext}`;
    const { error } = await db.storage.from('product-images').upload(key, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
    if (error) back(path, 'Cover upload failed. Please try again.', true);
    row.cover_url = db.storage.from('product-images').getPublicUrl(key).data.publicUrl;
  }
  if (form.get('remove_cover') === 'on') row.cover_url = null;

  const res = id
    ? await db.from('blog_posts').update(row).eq('id', id).select('id').single()
    : await db.from('blog_posts').insert(row).select('id').single();
  if (res.error) back(path, res.error.code === '23505' ? 'That URL slug is already used.' : 'Could not save the post.', true);
  await audit(user, id ? 'blog.update' : 'blog.create', 'blog_post', res.data!.id, { title: d.title, is_published: d.is_published });
  revalidatePath('/blog', 'layout');
  back(`/admin/blog/${res.data!.id}`, d.is_published ? 'Post saved and published.' : 'Draft saved.');
}

export async function deleteBlogPost(form: FormData) {
  const user = await requireStaff('blog:write');
  const id = z.uuid().parse(form.get('id'));
  const db = createSupabaseAdmin();
  const { data: post } = await db.from('blog_posts').select('title').eq('id', id).single();
  await db.from('blog_posts').delete().eq('id', id);
  await audit(user, 'blog.delete', 'blog_post', id, { title: post?.title });
  revalidatePath('/blog', 'layout');
  back('/admin/blog', 'Post deleted.');
}

// ── Orders ─────────────────────────────────────────────────
const STATUS_FLOW: Record<string, string[]> = {
  paid: ['fulfilled', 'shipped', 'refunded'],
  needs_attention: ['paid', 'refunded', 'cancelled'],
  fulfilled: ['shipped', 'refunded'],
  shipped: ['out_for_delivery', 'delivered', 'refunded'],
  out_for_delivery: ['delivered', 'refunded'],
  delivered: ['refunded'],
  pending_payment: ['cancelled'],
  cancelled: [],
  refunded: [],
};

const isoDay = z.string().trim().refine((s) => s === '' || /^\d{4}-\d{2}-\d{2}$/.test(s), 'Use a date');
const orderUpdateSchema = z.object({
  status: z.string().trim().max(30),
  carrier: z.union([z.literal(''), z.enum(CARRIERS.map((c) => c.id) as [string, ...string[]])]),
  tracking_number: str(60).regex(/^[A-Za-z0-9 -]*$/, 'Tracking number: letters, numbers, spaces and dashes only'),
  tracking_url: str(500).refine((s) => s === '' || /^https:\/\/[^\s]+$/.test(s), 'Tracking link must start with https://'),
  est_from: isoDay,
  est_to: isoDay,
  note: str(500),
});

export async function updateOrder(form: FormData) {
  const user = await requireStaff('orders:write');
  const id = z.uuid().parse(form.get('id'));
  const path = `/admin/orders/${id}`;
  const parsed = orderUpdateSchema.safeParse({
    status: form.get('status') ?? '',
    carrier: form.get('carrier') ?? '',
    tracking_number: form.get('tracking_number') ?? '',
    tracking_url: form.get('tracking_url') ?? '',
    est_from: form.get('est_from') ?? '',
    est_to: form.get('est_to') ?? '',
    note: form.get('note') ?? '',
  });
  if (!parsed.success) back(path, firstIssue(parsed.error!), true);
  const d = parsed.data!;
  if (d.est_from && d.est_to && d.est_to < d.est_from) back(path, 'The estimated delivery “to” date must be on or after the “from” date.', true);

  const db = createSupabaseAdmin();
  const { data: o } = await db.from('orders').select('status').eq('id', id).single();
  if (!o) back('/admin/orders', 'Order not found.', true);

  const now = new Date().toISOString();
  const trackingNumber = d.tracking_number.trim() || null;
  const patch: Record<string, unknown> = {
    carrier: d.carrier || null,
    tracking_number: trackingNumber,
    tracking_url: d.tracking_url || defaultTrackingUrl(d.carrier || null, trackingNumber),
    est_delivery_from: d.est_from || null,
    est_delivery_to: d.est_to || d.est_from || null,
    updated_at: now,
  };

  const changed = !!d.status && d.status !== o!.status;
  if (changed) {
    if (!STATUS_FLOW[o!.status]?.includes(d.status)) back(path, `Cannot change status from ${o!.status} to ${d.status}.`, true);
    if (d.status === 'shipped' && !trackingNumber) back(path, 'Add the courier and tracking number before marking the order as shipped.', true);
    patch.status = d.status;
    if (d.status === 'delivered') patch.delivered_at = now;
  }

  const { error } = await db.from('orders').update(patch).eq('id', id);
  if (error) back(path, 'Could not update the order.', true);

  if (changed) await addEvent(db, id, d.status, d.note || null, user.id);
  else if (d.note) await addEvent(db, id, 'note', d.note, user.id);

  await audit(user, 'order.update', 'order', id, { from: o!.status, to: patch.status ?? o!.status, carrier: patch.carrier, tracking: trackingNumber, note: d.note || null });
  if (changed) await notifyCustomer(db, id); // shipped / out for delivery / delivered / confirmed → one email each
  // An order that needed checking and is now confirmed goes to Shippit like any other paid order.
  let shippitMsg = '';
  if (changed && d.status === 'paid' && shippitConfigured()) {
    const r = await sendOrderToShippit(db, id, { mode: 'staff', actor: user });
    shippitMsg = r.ok ? ' Sent to Shippit.' : ` Not sent to Shippit: ${r.message}`;
  }
  back(path, (changed ? 'Order updated — the customer can see the new step.' : 'Order details saved.') + shippitMsg);
}

// ── Shippit ────────────────────────────────────────────────
export async function sendToShippit(form: FormData) {
  const user = await requireStaff('orders:write');
  const id = z.uuid().parse(form.get('id'));
  const path = `/admin/orders/${id}`;
  if (!shippitConfigured()) back(path, 'Shippit is not connected. Add SHIPPIT_API_KEY in Vercel first.', true);
  const r = await sendOrderToShippit(createSupabaseAdmin(), id, { mode: 'staff', actor: user });
  if (!r.ok) back(path, r.message, true);
  back(path, 'Sent to Shippit. The courier and label appear there; progress updates here by itself.');
}

export async function refreshFromShippit(form: FormData) {
  const user = await requireStaff('orders:write');
  const id = z.uuid().parse(form.get('id'));
  const path = `/admin/orders/${id}`;
  const r = await syncFromShippit(createSupabaseAdmin(), id, user);
  if (!r.ok) return back(path, r.message, true);
  back(path, r.moved ? `Updated from Shippit — now ${r.moved.replace(/_/g, ' ')}.` : `Checked Shippit — status “${r.state.replace(/_/g, ' ')}”, nothing new for the customer.`);
}

export async function openShippitLabel(form: FormData) {
  await requireStaff('orders:read');
  const id = z.uuid().parse(form.get('id'));
  const path = `/admin/orders/${id}`;
  const { data: o } = await createSupabaseAdmin().from('orders').select('shippit_tracking_number').eq('id', id).single();
  if (!o?.shippit_tracking_number) back(path, 'This order has not been sent to Shippit.', true);
  let url = '';
  try {
    url = await shippitLabelUrl(o!.shippit_tracking_number);
  } catch (e) {
    back(path, e instanceof Error ? e.message : 'Could not get the label.', true);
  }
  redirect(url);
}

// ── Discounts (owner) ──────────────────────────────────────
export async function saveDiscount(form: FormData) {
  const user = await requireStaff('discounts:write');
  const parsed = z
    .object({
      code: str(32).transform((s) => s.toUpperCase()).pipe(z.string().regex(/^[A-Z0-9_-]{3,32}$/, '3–32 letters, numbers, - or _')),
      kind: z.enum(['percent', 'fixed']),
      value: z.string().trim().min(1, 'Value is required'),
      min_subtotal: optMoney,
      starts_at: z.string().trim().transform((s) => (s ? new Date(s).toISOString() : null)),
      ends_at: z.string().trim().transform((s) => (s ? new Date(s).toISOString() : null)),
      max_redemptions: z.union([z.literal('').transform(() => null), z.coerce.number().int().min(1)]),
      is_active: bool,
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) back('/admin/discounts', firstIssue(parsed.error!), true);
  const d = parsed.data!;
  const value = d.kind === 'percent' ? Number(d.value) : Math.round(Number(d.value) * 100);
  if (!Number.isFinite(value) || value <= 0 || (d.kind === 'percent' && (value > 100 || !Number.isInteger(value))))
    back('/admin/discounts', d.kind === 'percent' ? 'Percent must be a whole number from 1 to 100.' : 'Amount must be above 0.', true);

  const id = String(form.get('id') ?? '');
  const row = {
    code: d.code, kind: d.kind, value, min_subtotal_cents: d.min_subtotal ?? 0,
    starts_at: d.starts_at, ends_at: d.ends_at, max_redemptions: d.max_redemptions, is_active: d.is_active,
  };
  const db = createSupabaseAdmin();
  const { error } = id ? await db.from('discounts').update(row).eq('id', id) : await db.from('discounts').insert(row);
  if (error) back('/admin/discounts', error.code === '23505' ? 'That code already exists.' : 'Could not save the code.', true);
  await audit(user, id ? 'discount.update' : 'discount.create', 'discount', id || d.code, row);
  back('/admin/discounts', `Code ${d.code} saved.`);
}

export async function toggleDiscount(form: FormData) {
  const user = await requireStaff('discounts:write');
  const id = z.uuid().parse(form.get('id'));
  const active = form.get('active') === 'true';
  await createSupabaseAdmin().from('discounts').update({ is_active: active }).eq('id', id);
  await audit(user, active ? 'discount.enable' : 'discount.disable', 'discount', id);
  back('/admin/discounts', active ? 'Code turned on.' : 'Code turned off.');
}

// ── Content & shipping (owner) ─────────────────────────────
export async function saveContent(form: FormData) {
  const user = await requireStaff('content:write');
  const rows: { key: ContentKey; value: string; updated_at: string; updated_by: string }[] = [];
  for (const key of CONTENT_KEYS) {
    const v = form.get(key);
    if (typeof v === 'string') rows.push({ key, value: v.slice(0, 20000), updated_at: new Date().toISOString(), updated_by: user.id });
  }
  for (const r of rows) {
    if (/_href$/.test(r.key) && r.value && !r.value.startsWith('/')) back('/admin/content', 'Promotion link must start with / (a page on this site).', true);
    if (/^social_/.test(r.key) && r.value && !/^https:\/\//.test(r.value)) back('/admin/content', 'Social links must start with https://', true);
  }
  await createSupabaseAdmin().from('site_content').upsert(rows, { onConflict: 'key' });
  await audit(user, 'content.update', 'site_content', null, { keys: rows.map((r) => r.key) });
  revalidatePath('/', 'layout');
  back('/admin/content', 'Content saved.');
}

// ── Home page video ────────────────────────────────────────
// Videos are too big to pass through a server action (Vercel caps request bodies at ~4.5 MB),
// so the browser uploads straight to Supabase Storage using a one-time signed URL that only
// staff can request. The final URL is then checked and saved here.
const VIDEO_TYPES: Record<string, string> = { 'video/mp4': 'mp4', 'video/webm': 'webm' };
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const VIDEO_PREFIX = 'site/';

type VideoResult = { ok: true; signedUrl?: string; publicUrl?: string } | { ok: false; error: string };

export async function startHeroVideoUpload(type: string, size: number): Promise<VideoResult> {
  await requireStaff('content:write');
  const ext = VIDEO_TYPES[type];
  if (!ext) return { ok: false, error: 'Use an MP4 or WebM video.' };
  if (!Number.isFinite(size) || size <= 0 || size > MAX_VIDEO_BYTES) return { ok: false, error: 'The video must be 50 MB or smaller.' };
  const db = createSupabaseAdmin();
  const key = `${VIDEO_PREFIX}hero-${randomUUID()}.${ext}`;
  const { data, error } = await db.storage.from('product-images').createSignedUploadUrl(key);
  if (error || !data) return { ok: false, error: 'Could not start the upload. Please try again.' };
  return { ok: true, signedUrl: data.signedUrl, publicUrl: db.storage.from('product-images').getPublicUrl(key).data.publicUrl };
}

export async function setHeroVideo(url: string): Promise<VideoResult> {
  const user = await requireStaff('content:write');
  const db = createSupabaseAdmin();
  const bucketRoot = db.storage.from('product-images').getPublicUrl('x').data.publicUrl.slice(0, -1);
  if (url && !(url.startsWith(bucketRoot) && /^site\/hero-[0-9a-f-]{36}\.(mp4|webm)$/.test(url.slice(bucketRoot.length)))) {
    return { ok: false, error: 'That video link is not valid.' };
  }
  const { data: prev } = await db.from('site_content').select('value').eq('key', 'hero_video_url').maybeSingle();
  const { error } = await db.from('site_content').upsert({ key: 'hero_video_url', value: url, updated_at: new Date().toISOString(), updated_by: user.id }, { onConflict: 'key' });
  if (error) return { ok: false, error: 'Could not save. Please try again.' };
  // Remove the old file so storage doesn't fill up.
  const marker = '/product-images/';
  if (prev?.value && prev.value !== url && prev.value.includes(marker + VIDEO_PREFIX)) {
    await db.storage.from('product-images').remove([prev.value.split(marker)[1]]);
  }
  await audit(user, url ? 'content.hero_video.set' : 'content.hero_video.remove', 'site_content', null, { url });
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function saveShippingRate(form: FormData) {
  const user = await requireStaff('content:write');
  const parsed = z
    .object({
      region: str(40).regex(/^[a-z0-9-]+$/, 'Region id: lowercase letters, numbers, dashes'),
      label: str(80).min(1, 'Label is required'),
      countries: z.string().transform((s) => s.split(/[\s,]+/).map((c) => c.trim().toUpperCase()).filter(Boolean)).pipe(z.array(z.string().regex(/^[A-Z]{2}$/, 'Countries: 2-letter codes like US, GB')).min(1, 'Add at least one country')),
      price: money,
      free_over: optMoney,
      est_days_min: z.coerce.number().int().min(0).max(90),
      est_days_max: z.coerce.number().int().min(0).max(90),
      sort_order: z.coerce.number().int().min(0).max(99),
      is_active: bool,
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) back('/admin/shipping', firstIssue(parsed.error!), true);
  const d = parsed.data!;
  const row = { region: d.region, label: d.label, countries: d.countries, price_cents: d.price, free_over_cents: d.free_over, est_days_min: d.est_days_min, est_days_max: Math.max(d.est_days_min, d.est_days_max), sort_order: d.sort_order, is_active: d.is_active };
  const id = String(form.get('id') ?? '');
  const db = createSupabaseAdmin();
  const { error } = id ? await db.from('shipping_rates').update(row).eq('id', id) : await db.from('shipping_rates').insert(row);
  if (error) back('/admin/shipping', 'Could not save the rate.', true);
  await audit(user, id ? 'shipping.update' : 'shipping.create', 'shipping_rate', id || d.region, row);
  revalidatePath('/', 'layout');
  back('/admin/shipping', 'Shipping rate saved.');
}

export async function saveDeliveryZone(form: FormData) {
  const user = await requireStaff('content:write');
  const parsed = z
    .object({
      id: z.uuid(),
      label: str(80).min(1, 'Name is required'),
      days_min: z.coerce.number().int().min(0).max(60),
      days_max: z.coerce.number().int().min(0).max(60),
      is_active: bool,
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) back('/admin/shipping', firstIssue(parsed.error!), true);
  const d = parsed.data!;
  const row = { label: d.label, days_min: d.days_min, days_max: Math.max(d.days_min, d.days_max), is_active: d.is_active };
  const { error } = await createSupabaseAdmin().from('delivery_zones').update(row).eq('id', d.id);
  if (error) back('/admin/shipping', 'Could not save the delivery times.', true);
  await audit(user, 'delivery_zone.update', 'delivery_zone', d.id, row);
  back('/admin/shipping', `Delivery times for ${d.label} saved.`);
}

// ── Support ────────────────────────────────────────────────
export async function updateTicket(form: FormData) {
  const user = await requireStaff('support:write');
  const id = z.uuid().parse(form.get('id'));
  const status = z.enum(['open', 'pending', 'closed']).parse(form.get('status'));
  const notes = str(5000).parse(form.get('internal_notes') ?? '');
  await createSupabaseAdmin().from('support_tickets').update({ status, internal_notes: notes || null, updated_at: new Date().toISOString() }).eq('id', id);
  await audit(user, 'ticket.update', 'support_ticket', id, { status });
  back(`/admin/support/${id}`, 'Ticket updated.');
}

// ── Team roles (owner) ─────────────────────────────────────
export async function setRole(form: FormData) {
  const user = await requireStaff('users:roles');
  const email = z.email().parse(String(form.get('email') ?? '').trim().toLowerCase());
  const role = z.enum(['customer', 'staff', 'owner']).parse(form.get('role'));
  const db = createSupabaseAdmin();
  const { data: target } = await db.from('profiles').select('id, role').ilike('email', email).maybeSingle();
  if (!target) back('/admin/team', 'No account with that email. Ask them to create an account first.', true);
  if (target!.id === user.id && role !== 'owner') {
    const { count } = await db.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'owner');
    if ((count ?? 0) <= 1) back('/admin/team', 'You are the only owner. Make someone else owner first.', true);
  }
  await db.from('profiles').update({ role }).eq('id', target!.id);
  await audit(user, 'user.role', 'profile', target!.id, { email, from: target!.role, to: role });
  back('/admin/team', `${email} is now ${role}.`);
}
