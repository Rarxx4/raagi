import 'server-only';
import { z } from 'zod';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { env } from '@/lib/env';
import type { Quote, QuoteLine, ShippingRate } from '@/lib/types';

/**
 * THE source of truth for money. Every price, discount, shipping charge and
 * total shown at checkout or sent to Stripe is computed here from the
 * database. The browser only ever sends variant IDs, quantities, a discount
 * code and a shipping region — never prices or totals.
 */

export const MAX_QTY_PER_LINE = 10;
export const MAX_LINES = 30;

export const quoteInputSchema = z.object({
  lines: z
    .array(
      z.object({
        variantId: z.uuid(),
        quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE),
      }),
    )
    .max(MAX_LINES),
  discountCode: z
    .string()
    .trim()
    .max(32)
    .transform((s) => s.toUpperCase())
    .optional()
    .nullable(),
  shippingRegion: z.string().trim().max(40).optional().nullable(),
  /** This browser's own unpaid checkout, whose reserved items shouldn't count against it. */
  pendingOrderId: z.uuid().optional().nullable(),
});
export type QuoteInput = z.infer<typeof quoteInputSchema>;

type VariantRow = {
  id: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  is_active: boolean;
  products: {
    id: string;
    slug: string;
    name: string;
    price_cents: number;
    is_active: boolean;
    product_images: { url: string; sort_order: number }[];
  } | null;
};

export type DiscountRow = {
  id: string;
  code: string;
  kind: 'percent' | 'fixed';
  value: number;
  min_subtotal_cents: number;
  starts_at: string | null;
  ends_at: string | null;
  max_redemptions: number | null;
  times_redeemed: number;
  is_active: boolean;
};

export async function buildQuote(input: QuoteInput): Promise<Quote & { discountId: string | null; shippingRate: ShippingRate | null }> {
  const db = createSupabaseAdmin();
  const issues: string[] = [];

  // Merge duplicate lines for the same variant
  const merged = new Map<string, number>();
  for (const l of input.lines) {
    merged.set(l.variantId, Math.min(MAX_QTY_PER_LINE, (merged.get(l.variantId) ?? 0) + l.quantity));
  }

  let rows: VariantRow[] = [];
  if (merged.size) {
    const { data, error } = await db
      .from('product_variants')
      .select('id, sku, size, color, stock, is_active, products(id, slug, name, price_cents, is_active, product_images(url, sort_order))')
      .in('id', [...merged.keys()]);
    if (error) throw new Error('Could not load cart items');
    rows = (data as unknown as VariantRow[]) ?? [];

    // Subtract items other shoppers have reserved while they pay.
    const { data: holds, error: holdsErr } = await db
      .from('stock_holds')
      .select('variant_id, quantity, order_id')
      .in('variant_id', [...merged.keys()])
      .gt('expires_at', new Date().toISOString());
    if (holdsErr) throw new Error('Could not load stock');
    const held = new Map<string, number>();
    for (const h of holds ?? []) {
      if (h.order_id === input.pendingOrderId) continue;
      held.set(h.variant_id, (held.get(h.variant_id) ?? 0) + h.quantity);
    }
    rows = rows.map((r) => ({ ...r, stock: Math.max(0, r.stock - (held.get(r.id) ?? 0)) }));
  }

  const lines: QuoteLine[] = [];
  for (const [variantId, requested] of merged) {
    const v = rows.find((r) => r.id === variantId);
    const p = v?.products;
    if (!v || !p || !v.is_active || !p.is_active) {
      issues.push('An item in your bag is no longer available and was removed.');
      continue;
    }
    const quantity = Math.min(requested, v.stock);
    let issue: string | null = null;
    if (v.stock <= 0) issue = 'Out of stock';
    else if (quantity < requested) issue = `Only ${v.stock} left — quantity reduced`;
    if (issue) issues.push(`${p.name} (${v.size}, ${v.color}): ${issue}.`);

    const img = [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0];
    lines.push({
      variantId,
      productId: p.id,
      slug: p.slug,
      name: p.name,
      size: v.size,
      color: v.color,
      sku: v.sku,
      imageUrl: img?.url ?? null,
      unitPriceCents: p.price_cents,
      requestedQuantity: requested,
      quantity,
      stock: v.stock,
      lineTotalCents: p.price_cents * quantity,
      issue,
    });
  }

  const subtotalCents = lines.reduce((n, l) => n + l.lineTotalCents, 0);

  // ── Discount ──
  let discountCents = 0;
  let discountMessage: string | null = null;
  let discountId: string | null = null;
  let discountCode: string | null = null;
  if (input.discountCode) {
    const { data } = await db.from('discounts').select('*').eq('code', input.discountCode).maybeSingle();
    const check = evaluateDiscount(data as DiscountRow | null, subtotalCents);
    if (check.ok) {
      discountCents = check.amountCents;
      discountId = (data as DiscountRow).id;
      discountCode = (data as DiscountRow).code;
      discountMessage = `Code ${discountCode} applied.`;
    } else {
      discountMessage = check.message;
    }
  }

  // ── Shipping ──
  const { data: rates } = await db.from('shipping_rates').select('*').eq('is_active', true).order('sort_order');
  const allRates = (rates as ShippingRate[]) ?? [];
  const rate = allRates.find((r) => r.region === input.shippingRegion) ?? allRates[0] ?? null;
  const afterDiscount = subtotalCents - discountCents;
  let shippingCents = 0;
  if (rate && subtotalCents > 0) {
    shippingCents = rate.free_over_cents != null && afterDiscount >= rate.free_over_cents ? 0 : rate.price_cents;
  }
  if (!rate && subtotalCents > 0) issues.push('Shipping is not set up yet. Please contact us.');

  return {
    currency: env.currency,
    lines,
    subtotalCents,
    discountCents,
    discountCode,
    discountMessage,
    discountId,
    shippingCents,
    shippingRegion: rate?.region ?? null,
    shippingLabel: rate?.label ?? null,
    shippingEstimate: rate ? `${rate.est_days_min}–${rate.est_days_max} business days` : null,
    shippingRate: rate,
    totalCents: afterDiscount + shippingCents,
    issues,
  };
}

export function evaluateDiscount(
  d: DiscountRow | null,
  subtotalCents: number,
  now = new Date(),
): { ok: true; amountCents: number } | { ok: false; message: string } {
  if (!d || !d.is_active) return { ok: false, message: 'That code is not valid.' };
  if (d.starts_at && new Date(d.starts_at) > now) return { ok: false, message: 'That code is not active yet.' };
  if (d.ends_at && new Date(d.ends_at) < now) return { ok: false, message: 'That code has expired.' };
  if (d.max_redemptions != null && d.times_redeemed >= d.max_redemptions)
    return { ok: false, message: 'That code has reached its limit.' };
  if (subtotalCents <= 0) return { ok: false, message: 'Add an item first.' };
  if (subtotalCents < d.min_subtotal_cents)
    return { ok: false, message: 'Your bag total is below the minimum for this code.' };
  const raw = d.kind === 'percent' ? Math.floor((subtotalCents * d.value) / 100) : d.value;
  return { ok: true, amountCents: Math.min(raw, subtotalCents) };
}

/** Strip internal fields before sending a quote to the browser. */
export function publicQuote(q: Awaited<ReturnType<typeof buildQuote>>): Quote {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { discountId, shippingRate, ...rest } = q;
  return rest;
}
