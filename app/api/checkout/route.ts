import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { checkoutSchema } from '@/lib/checkout-schema';
import { buildQuote, publicQuote } from '@/lib/pricing';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { getSessionUser } from '@/lib/auth';
import { stripe } from '@/lib/stripe';
import { env } from '@/lib/env';
import { isSameOrigin, clientIp, logError } from '@/lib/security';
import { rateLimit, LIMITS } from '@/lib/rate-limit';
import type { ShippingRate } from '@/lib/types';
import { STOCK_HOLD_MINUTES } from '@/lib/delivery';
import { releasePendingOrder } from '@/lib/orders';

/**
 * Creates a pending order from SERVER-computed prices and opens a Stripe-hosted
 * Checkout page. Card details are entered on Stripe, never on this site.
 * The order only becomes "paid" when the signed webhook confirms it.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const rl = await rateLimit(`checkout:${await clientIp()}`, LIMITS.checkout.limit, LIMITS.checkout.window);
  if (!rl.ok) return NextResponse.json({ error: 'Too many checkout attempts. Please wait a few minutes.' }, { status: 429 });

  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[i.path.join('.')] ??= i.message;
    return NextResponse.json({ error: 'Please check the highlighted fields.', fieldErrors }, { status: 422 });
  }
  const input = parsed.data;
  const user = await getSessionUser();
  const db = createSupabaseAdmin();
  let createdOrderId: string | null = null;

  try {
    // An earlier unpaid attempt from this browser (e.g. the shopper came back from the
    // payment page): close it so its reserved items don't count against this order.
    if (input.replacesOrderId) {
      await releasePendingOrder(db, input.replacesOrderId, (id) => stripe().checkout.sessions.expire(id));
    }

    // Shipping region comes from the delivery country — not from the browser's estimate.
    const { data: rates } = await db.from('shipping_rates').select('*').eq('is_active', true).order('sort_order');
    const rate = ((rates as ShippingRate[]) ?? []).find((r) => r.countries.includes(input.address.country));
    if (!rate) {
      return NextResponse.json(
        { error: 'Sorry, we do not ship to that country yet.', fieldErrors: { 'address.country': 'We do not ship here yet.' } },
        { status: 422 },
      );
    }

    const quote = await buildQuote({ lines: input.lines, discountCode: input.discountCode, shippingRegion: rate.region });

    if (quote.issues.length || quote.lines.some((l) => l.quantity !== l.requestedQuantity) || quote.lines.length !== input.lines.length) {
      return NextResponse.json(
        { error: 'Some items in your bag changed. Please review your bag before paying.', quote: publicQuote(quote) },
        { status: 409 },
      );
    }
    if (input.discountCode && !quote.discountId) {
      return NextResponse.json(
        { error: quote.discountMessage ?? 'That discount code is not valid.', fieldErrors: { discountCode: quote.discountMessage ?? 'Not valid' } },
        { status: 422 },
      );
    }
    if (quote.totalCents <= 0) return NextResponse.json({ error: 'Your order total must be above zero.' }, { status: 422 });

    // 1. Pending order with a snapshot of server prices
    const { data: order, error: orderErr } = await db
      .from('orders')
      .insert({
        user_id: user?.id ?? null,
        email: input.email.toLowerCase(),
        currency: quote.currency,
        subtotal_cents: quote.subtotalCents,
        discount_cents: quote.discountCents,
        shipping_cents: quote.shippingCents,
        total_cents: quote.totalCents,
        discount_id: quote.discountId,
        discount_code: quote.discountCode,
        shipping_region: rate.region,
        shipping_address: input.address,
        delivery_preference: input.deliveryPreference,
      })
      .select('id, order_number')
      .single();
    if (orderErr || !order) throw orderErr ?? new Error('order insert failed');
    createdOrderId = order.id;

    const { error: itemsErr } = await db.from('order_items').insert(
      quote.lines.map((l) => ({
        order_id: order.id,
        product_id: l.productId,
        variant_id: l.variantId,
        name: l.name,
        size: l.size,
        color: l.color,
        sku: l.sku,
        unit_price_cents: l.unitPriceCents,
        quantity: l.quantity,
      })),
    );
    if (itemsErr) throw itemsErr;

    // Reserve the items while the shopper pays, so nobody else can buy the last one meanwhile.
    const { data: holdProblem, error: holdErr } = await db.rpc('hold_stock', { p_order_id: order.id, p_minutes: STOCK_HOLD_MINUTES });
    if (holdErr) throw holdErr;
    if (holdProblem) {
      await db.from('orders').update({ status: 'cancelled', attention_reason: 'Stock reserved by another shopper' }).eq('id', order.id);
      const fresh = await buildQuote({ lines: input.lines, discountCode: input.discountCode, shippingRegion: rate.region });
      return NextResponse.json({ error: `${holdProblem} Please review your bag.`, quote: publicQuote(fresh) }, { status: 409 });
    }

    // Optionally save the address to the signed-in customer's account (RLS-scoped insert by user id).
    if (user && input.saveAddress) {
      await db.from('addresses').insert({
        user_id: user.id,
        full_name: input.address.fullName,
        line1: input.address.line1,
        line2: input.address.line2 || null,
        city: input.address.city,
        region: input.address.region || null,
        postal_code: input.address.postalCode,
        country: input.address.country,
        phone: input.address.phone || null,
      });
    }

    // 2. One-off Stripe coupon for exactly the server-computed discount
    let discounts: Stripe.Checkout.SessionCreateParams.Discount[] | undefined;
    if (quote.discountCents > 0) {
      const coupon = await stripe().coupons.create({
        amount_off: quote.discountCents,
        currency: quote.currency,
        duration: 'once',
        max_redemptions: 1,
        name: `Code ${quote.discountCode}`,
        metadata: { order_id: order.id },
      });
      discounts = [{ coupon: coupon.id }];
    }

    // 3. Stripe-hosted Checkout with server prices
    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      // Always charge in the store currency (AUD) — no "pay in your local currency" offer.
      adaptive_pricing: { enabled: false },
      customer_email: input.email,
      client_reference_id: order.id,
      metadata: { order_id: order.id },
      payment_intent_data: { metadata: { order_id: order.id, order_number: String(order.order_number) } },
      line_items: quote.lines.map((l) => ({
        quantity: l.quantity,
        price_data: {
          currency: quote.currency,
          unit_amount: l.unitPriceCents,
          product_data: { name: `${l.name} — ${l.size}, ${l.color}`, metadata: { sku: l.sku } },
        },
      })),
      discounts,
      shipping_options: [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            display_name: rate.label.replace(/\[PLACEHOLDER\]\s*/g, ''),
            fixed_amount: { amount: quote.shippingCents, currency: quote.currency },
            delivery_estimate: {
              minimum: { unit: 'business_day', value: rate.est_days_min },
              maximum: { unit: 'business_day', value: rate.est_days_max },
            },
          },
        },
      ],
      expires_at: Math.floor(Date.now() / 1000) + 60 * STOCK_HOLD_MINUTES, // same length as the stock hold
      success_url: `${env.siteUrl}/checkout/success?order=${order.id}`,
      cancel_url: `${env.siteUrl}/checkout?cancelled=1&order=${order.id}`,
    });

    if (session.amount_total != null && session.amount_total !== quote.totalCents) {
      // Should never happen; refuse rather than charge a different amount.
      await stripe().checkout.sessions.expire(session.id).catch(() => {});
      await db.from('orders').update({ status: 'cancelled', attention_reason: 'Stripe total mismatch at creation' }).eq('id', order.id);
      throw new Error(`Stripe total ${session.amount_total} != quote ${quote.totalCents}`);
    }

    await db.from('orders').update({ stripe_session_id: session.id }).eq('id', order.id);
    return NextResponse.json({ url: session.url, orderId: order.id });
  } catch (e) {
    logError('checkout', e);
    if (createdOrderId) {
      // Don't keep items reserved for a checkout that never opened.
      await db.from('stock_holds').delete().eq('order_id', createdOrderId);
      await db.from('orders').update({ status: 'cancelled' }).eq('id', createdOrderId).eq('status', 'pending_payment');
    }
    return NextResponse.json({ error: 'We could not start checkout. You have not been charged. Please try again.' }, { status: 500 });
  }
}
