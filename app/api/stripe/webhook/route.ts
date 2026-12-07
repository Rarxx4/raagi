import { NextResponse, after } from 'next/server';
import type Stripe from 'stripe';
import { stripe } from '@/lib/stripe';
import { env } from '@/lib/env';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { audit } from '@/lib/audit';
import { logError } from '@/lib/security';
import { setEstimate, notifyCustomer } from '@/lib/orders';
import { sendOrderToShippit, shippitConfigured } from '@/lib/shippit';

/**
 * Stripe webhook — the ONLY place an order can become "paid".
 * The signature is verified with STRIPE_WEBHOOK_SECRET; unsigned or tampered
 * requests are rejected. The browser's success page is never trusted.
 *
 * Events to enable in the Stripe dashboard:
 *   checkout.session.completed
 *   checkout.session.async_payment_succeeded
 *   checkout.session.async_payment_failed
 *   checkout.session.expired
 */
export async function POST(req: Request) {
  const signature = req.headers.get('stripe-signature');
  if (!signature) return NextResponse.json({ error: 'Missing signature' }, { status: 400 });

  const rawBody = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(rawBody, signature, env.stripeWebhookSecret);
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const db = createSupabaseAdmin();

  // Idempotency: skip events we have already fully processed.
  const { data: seen } = await db.from('stripe_events').select('id').eq('id', event.id).maybeSingle();
  if (seen) return NextResponse.json({ received: true, duplicate: true });

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.payment_status !== 'paid') break; // async methods: wait for async_payment_succeeded
        await confirmPaid(session);
        break;
      }
      case 'checkout.session.async_payment_failed':
      case 'checkout.session.expired': {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.order_id;
        if (orderId) {
          await db
            .from('orders')
            .update({ status: 'cancelled', updated_at: new Date().toISOString() })
            .eq('id', orderId)
            .eq('status', 'pending_payment');
          await db.from('stock_holds').delete().eq('order_id', orderId); // free the reserved items
        }
        break;
      }
      default:
        break;
    }
    await db.from('stripe_events').insert({ id: event.id, type: event.type });
    return NextResponse.json({ received: true });
  } catch (e) {
    logError(`webhook ${event.type}`, e);
    // Non-2xx → Stripe retries later.
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 });
  }
}

async function confirmPaid(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.order_id;
  if (!orderId) throw new Error(`session ${session.id} has no order_id`);

  const shipping = session.collected_information?.shipping_details ?? null;
  const db = () => createSupabaseAdmin();
  const { data: status, error } = await db().rpc('confirm_order_payment', {
    p_order_id: orderId,
    p_session_id: session.id,
    p_payment_intent: typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id ?? null,
    p_amount_total: session.amount_total ?? -1,
    p_currency: session.currency ?? '',
    p_email: session.customer_details?.email ?? null,
    p_shipping: shipping ? (shipping as unknown as Record<string, unknown>) : null,
  });
  if (error) throw error;

  if (status === 'needs_attention') {
    await audit(null, 'order.needs_attention', 'order', orderId, { session: session.id });
  }
  if (status === 'paid' || status === 'needs_attention') {
    // Both are safe to repeat on a webhook retry: the estimate is only set once,
    // and each status is emailed at most once.
    await setEstimate(db(), orderId, { onlyIfEmpty: true });
    await notifyCustomer(db(), orderId);
  }
  if (status === 'paid' && shippitConfigured()) {
    // After the reply to Stripe, so a slow or failing Shippit never makes Stripe retry.
    // Repeats are safe (only one call can claim the order). Failures show on the admin order page.
    after(async () => {
      try {
        await sendOrderToShippit(db(), orderId, { mode: 'auto', livemode: session.livemode });
      } catch (e) {
        logError('shippit auto-send', e);
      }
    });
  }
}
