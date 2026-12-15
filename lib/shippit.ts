import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { audit } from '@/lib/audit';
import { logError } from '@/lib/security';
import { addEvent, notifyCustomer } from '@/lib/orders';
import { shippitTrackingUrl } from '@/lib/delivery';
import type { SessionUser } from '@/lib/auth';

type Actor = Pick<SessionUser, 'id' | 'email'>;

/**
 * Shippit (https://www.shippit.com) — sends paid orders for delivery and reads
 * their progress back.
 *
 * Environment variables (server only, never NEXT_PUBLIC_):
 *   SHIPPIT_API_KEY          Shippit → Settings → Integrations → API key. Without it, nothing is sent.
 *   SHIPPIT_ENV              "production" (default) or "staging" (Shippit's test system).
 *   SHIPPIT_WEBHOOK_SECRET   Long random text; also put in the webhook URL you give Shippit.
 *   SHIPPIT_SEND_TEST_ORDERS "true" to also send Stripe TEST payments to a production Shippit account.
 *
 * Shippit's webhooks are not signed, so a webhook is only a hint: we always ask
 * Shippit's API for the real state before changing an order.
 */

const BASE = {
  production: 'https://app.shippit.com/api/3',
  staging: 'https://app.staging.shippit.com/api/3',
} as const;

/** Used when a product has no packed weight set. A folded garment + satchel. */
export const DEFAULT_ITEM_GRAMS = 400;

export const shippitConfigured = () => !!process.env.SHIPPIT_API_KEY;
const shippitEnv = () => (process.env.SHIPPIT_ENV === 'staging' ? 'staging' : 'production');

export class ShippitError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(path: string, init: { method?: 'GET' | 'POST' | 'DELETE'; body?: unknown } = {}): Promise<T> {
  const key = process.env.SHIPPIT_API_KEY;
  if (!key) throw new ShippitError(0, 'Shippit is not connected (SHIPPIT_API_KEY is not set).');
  let res: Response;
  try {
    res = await fetch(`${BASE[shippitEnv()]}${path}`, {
      method: init.method ?? 'GET',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
  } catch (e) {
    throw new ShippitError(0, `Could not reach Shippit (${e instanceof Error ? e.name : 'network error'}).`);
  }
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* not JSON */
  }
  if (!res.ok) {
    const msg =
      res.status === 401
        ? 'Shippit rejected the API key. Check SHIPPIT_API_KEY and SHIPPIT_ENV.'
        : `Shippit said: ${(json ? JSON.stringify(json) : text).slice(0, 300) || res.statusText}`;
    throw new ShippitError(res.status, msg);
  }
  return json as T;
}

type ShippitOrder = {
  tracking_number?: string;
  state?: string;
  courier_name?: string | null;
  courier_job_id?: string | null;
  tracking_url?: string | null;
};
const unwrap = (r: unknown): ShippitOrder => ((r as { response?: ShippitOrder })?.response ?? (r as ShippitOrder) ?? {});

// ── Mapping Shippit states to our timeline ─────────────────
const RANK: Record<string, number> = { paid: 1, fulfilled: 2, shipped: 3, out_for_delivery: 4, delivered: 5 };

const STATE_TO_STATUS: Record<string, 'fulfilled' | 'shipped' | 'out_for_delivery' | 'delivered'> = {
  despatch_in_progress: 'fulfilled',
  ready_for_pickup: 'fulfilled',
  in_transit: 'shipped',
  delivery_attempted: 'shipped',
  awaiting_collection: 'shipped',
  with_driver: 'out_for_delivery',
  completed: 'delivered',
};

/** Shown to the customer on their timeline (once, when the state is first seen). */
const CUSTOMER_NOTE: Record<string, string> = {
  delivery_attempted: 'The courier tried to deliver your parcel. The courier tracking link shows what happens next.',
  awaiting_collection: 'Your parcel is waiting to be collected. The courier tracking link shows where.',
};

/** Need a person to look at it. Staff see these on the order page; the customer's status is not changed. */
export const PROBLEM_STATES: Record<string, string> = {
  insufficient_address: 'Shippit says the address is incomplete',
  pickup_failed: 'The courier could not pick the parcel up',
  delivery_failed: 'Delivery failed',
  lost: 'The courier reports the parcel as lost',
  damaged: 'The courier reports the parcel as damaged',
  returned_to_sender: 'The parcel is being returned to you',
  cancelled: 'The Shippit order was cancelled',
  untrackable: 'The parcel cannot be tracked',
};

/** Pure — what a Shippit state means for an order currently in `current`. */
export function planShippitUpdate(current: string, state: string) {
  const target = STATE_TO_STATUS[state];
  const move = !!target && (RANK[current] ?? 99) < RANK[target] ? target : null;
  return { move, note: CUSTOMER_NOTE[state] ?? null, problem: PROBLEM_STATES[state] ?? null };
}

// ── Sending an order ───────────────────────────────────────
type Addr = { fullName?: string; line1?: string; line2?: string; city?: string; region?: string; postalCode?: string; country?: string; phone?: string };

export type SendResult = { ok: true; trackingNumber: string } | { ok: false; message: string; skipped?: boolean };

/**
 * Creates the Shippit order for a paid order. Safe to call more than once:
 * a database "claim" makes sure only one call can send it.
 *   mode 'auto'  — from the Stripe webhook (skips Stripe test payments unless allowed)
 *   mode 'staff' — the admin "Send to Shippit" button
 */
export async function sendOrderToShippit(
  db: SupabaseClient,
  orderId: string,
  opts: { mode: 'auto' | 'staff'; livemode?: boolean; actor?: Actor | null },
): Promise<SendResult> {
  if (!shippitConfigured()) return { ok: false, skipped: true, message: 'Shippit is not connected yet.' };

  const now = new Date();
  const skip = async (message: string): Promise<SendResult> => {
    await db.from('orders').update({ shippit_state: 'skipped', shippit_error: message, shippit_synced_at: now.toISOString() }).eq('id', orderId).is('shippit_tracking_number', null);
    return { ok: false, skipped: true, message };
  };

  if (opts.mode === 'auto' && opts.livemode === false && shippitEnv() === 'production' && process.env.SHIPPIT_SEND_TEST_ORDERS !== 'true') {
    return skip('Test payment, so it was not sent to Shippit automatically. Use “Send to Shippit” to try it.');
  }

  // Claim: only one caller may send. A claim left by a crashed call expires after 5 minutes.
  const stale = new Date(now.getTime() - 5 * 60_000).toISOString();
  const { data: claimed, error: claimErr } = await db
    .from('orders')
    .update({ shippit_state: 'sending', shippit_error: null, shippit_synced_at: now.toISOString() })
    .eq('id', orderId)
    .is('shippit_tracking_number', null)
    .in('status', ['paid', 'fulfilled'])
    .or(`shippit_state.is.null,shippit_state.in.(error,skipped),shippit_synced_at.lt.${stale}`)
    .select('id');
  if (claimErr) {
    logError('shippit claim', claimErr.message);
    return { ok: false, message: 'Could not prepare the order for Shippit.' };
  }
  if (!claimed?.length) return { ok: false, skipped: true, message: 'Already sent to Shippit, being sent, or not ready to send (it must be Paid or Packed).' };

  const fail = async (message: string): Promise<SendResult> => {
    await db.from('orders').update({ shippit_state: 'error', shippit_error: message, shippit_synced_at: new Date().toISOString() }).eq('id', orderId);
    await audit(opts.actor ?? null, 'order.shippit_failed', 'order', orderId, { message });
    return { ok: false, message };
  };

  const { data: o } = await db
    .from('orders')
    .select('order_number, email, total_cents, shipping_address, delivery_preference, order_items(id, product_id, name, size, color, sku, unit_price_cents, quantity)')
    .eq('id', orderId)
    .single();
  if (!o) return fail('Order not found.');

  const a = (o.shipping_address ?? {}) as Addr;
  if ((a.country ?? '').toUpperCase() !== 'AU') return skip('Not an Australian address, so it was not sent to Shippit. Book it with a courier yourself.');
  const missing = [!a.fullName && 'name', !a.line1 && 'street', !a.city && 'suburb', !a.region && 'state', !a.postalCode && 'postcode'].filter(Boolean);
  if (missing.length) return fail(`The delivery address is missing: ${missing.join(', ')}.`);

  type Item = { id: string; product_id: string | null; name: string; size: string; color: string; sku: string; unit_price_cents: number; quantity: number };
  const items = (o.order_items ?? []) as Item[];
  const productIds = [...new Set(items.map((i) => i.product_id).filter((x): x is string => !!x))];
  const weights = new Map<string, number>();
  if (productIds.length) {
    const { data: ps } = await db.from('products').select('id, weight_grams').in('id', productIds);
    for (const p of ps ?? []) if (p.weight_grams) weights.set(p.id, p.weight_grams);
  }
  const grams = items.reduce((sum, i) => sum + (weights.get(i.product_id ?? '') ?? DEFAULT_ITEM_GRAMS) * i.quantity, 0);

  const [first, ...rest] = (a.fullName ?? '').trim().split(/\s+/);
  const body = {
    order: {
      courier_type: 'standard',
      delivery_address: [a.line1, a.line2].filter(Boolean).join(', '),
      delivery_suburb: a.city,
      delivery_state: (a.region ?? '').toUpperCase(),
      delivery_postcode: a.postalCode,
      delivery_country_code: 'AU',
      receiver_name: a.fullName,
      receiver_contact_number: a.phone || undefined,
      // Customer's choice at checkout: "Leave in a safe place" (default) or "Signature required".
      authority_to_leave: o.delivery_preference === 'signature' ? 'No' : 'Yes',
      retailer_invoice: String(o.order_number),
      retailer_reference: orderId,
      user_attributes: { email: o.email ?? undefined, first_name: first || a.fullName, last_name: rest.join(' ') || first || '-', mobile: a.phone || undefined },
      parcel_attributes: [{ qty: 1, weight: Math.max(0.1, Math.round(grams / 10) / 100) }],
      product_attributes: items.map((i) => ({
        title: `${i.name} (${i.size}, ${i.color})`.slice(0, 120),
        sku: i.sku,
        quantity: i.quantity,
        price: i.unit_price_cents / 100,
        product_line_id: i.id,
      })),
    },
  };

  let created: ShippitOrder;
  try {
    created = unwrap(await call('/orders', { method: 'POST', body }));
  } catch (e) {
    return fail(e instanceof Error ? e.message : 'Shippit did not accept the order.');
  }
  const tn = created.tracking_number;
  if (!tn) return fail('Shippit accepted the order but did not return a tracking number. Check Shippit before sending again.');

  const { error } = await db
    .from('orders')
    .update({
      shippit_tracking_number: tn,
      shippit_state: created.state ?? 'order_placed',
      shippit_courier: created.courier_name ?? null,
      shippit_error: null,
      shippit_synced_at: new Date().toISOString(),
      carrier: 'shippit',
      tracking_number: tn,
      tracking_url: safeHttps(created.tracking_url) ?? shippitTrackingUrl(tn),
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId);
  if (error) logError('shippit save', `[${error.code}] ${error.message} — Shippit tracking ${tn} for order ${orderId}`);
  await audit(opts.actor ?? null, 'order.shippit_sent', 'order', orderId, { tracking: tn, mode: opts.mode });
  return { ok: true, trackingNumber: tn };
}

const safeHttps = (u?: string | null) => (u && /^https:\/\/[^\s]+$/.test(u) ? u : null);

// ── Reading progress back ──────────────────────────────────
export type SyncResult = { ok: true; state: string; moved: string | null } | { ok: false; message: string };

/** Asks Shippit for the order's real state and moves the customer's timeline forward if needed. */
export async function syncFromShippit(db: SupabaseClient, orderId: string, actor: Actor | null = null): Promise<SyncResult> {
  const { data: o } = await db.from('orders').select('id, status, shippit_tracking_number, shippit_state').eq('id', orderId).single();
  if (!o?.shippit_tracking_number) return { ok: false, message: 'This order has not been sent to Shippit.' };

  let remote: ShippitOrder;
  try {
    remote = unwrap(await call(`/orders/${encodeURIComponent(o.shippit_tracking_number)}`));
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Could not read the order from Shippit.';
    await db.from('orders').update({ shippit_error: message, shippit_synced_at: new Date().toISOString() }).eq('id', orderId);
    return { ok: false, message };
  }
  const state = (remote.state ?? '').toLowerCase();
  if (!/^[a-z_]{2,40}$/.test(state)) return { ok: false, message: 'Shippit returned an unexpected status.' };

  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { shippit_state: state, shippit_error: null, shippit_synced_at: now };
  if (remote.courier_name) patch.shippit_courier = String(remote.courier_name).slice(0, 80);
  const url = safeHttps(remote.tracking_url);
  if (url) patch.tracking_url = url;

  const isNewState = state !== o.shippit_state;
  const plan = planShippitUpdate(o.status, state);
  // Only orders on their way are moved; refunded/cancelled/needs-attention orders are left to staff.
  const movable = ['paid', 'fulfilled', 'shipped', 'out_for_delivery'].includes(o.status);
  const move = movable ? plan.move : null;

  if (move) {
    patch.status = move;
    patch.updated_at = now;
    if (move === 'delivered') patch.delivered_at = now;
    // Only if nobody changed the status meanwhile.
    const { data: moved } = await db.from('orders').update(patch).eq('id', orderId).eq('status', o.status).select('id');
    if (moved?.length) {
      await addEvent(db, orderId, move, isNewState && plan.note ? plan.note : null, actor?.id ?? null);
      await audit(actor, 'order.shippit_status', 'order', orderId, { from: o.status, to: move, shippit_state: state });
      await notifyCustomer(db, orderId);
      return { ok: true, state, moved: move };
    }
    delete patch.status;
    delete patch.delivered_at;
  }

  await db.from('orders').update(patch).eq('id', orderId);
  if (isNewState && plan.note && movable) await addEvent(db, orderId, 'note', plan.note, actor?.id ?? null);
  if (isNewState && plan.problem) await audit(actor, 'order.shipping_problem', 'order', orderId, { shippit_state: state });
  return { ok: true, state, moved: null };
}

/** A short-lived (7 day) link to the shipping label PDF. */
export async function shippitLabelUrl(trackingNumber: string): Promise<string> {
  const r = (await call(`/orders/${encodeURIComponent(trackingNumber)}/label`)) as { response?: { qualified_url?: string }; qualified_url?: string };
  const url = safeHttps(r?.response?.qualified_url ?? r?.qualified_url);
  if (!url) throw new ShippitError(0, 'The label is not ready yet. Shippit makes it once a courier is allocated — try again in a few minutes.');
  return url;
}
