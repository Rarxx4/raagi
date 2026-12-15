import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { formatMoney } from '@/lib/money';
import { updateOrder, sendToShippit, refreshFromShippit, openShippitLabel } from '@/app/admin/actions';
import { shippitConfigured, PROBLEM_STATES } from '@/lib/shippit';
import { ORDER_STATUS_LABEL, type OrderStatus } from '@/lib/types';
import { CARRIERS, buildTrackingView, formatWindow, type OrderEvent } from '@/lib/delivery';
import { emailConfigured } from '@/lib/email';
import { OrderTimeline } from '@/components/OrderTimeline';

const NEXT: Record<string, OrderStatus[]> = {
  paid: ['fulfilled', 'shipped', 'refunded'],
  needs_attention: ['paid', 'refunded', 'cancelled'],
  fulfilled: ['shipped', 'refunded'],
  shipped: ['out_for_delivery', 'delivered', 'refunded'],
  out_for_delivery: ['delivered', 'refunded'],
  delivered: ['refunded'],
  pending_payment: ['cancelled'],
};

const EVENT_LABEL: Record<string, string> = { ...ORDER_STATUS_LABEL, placed: 'Order placed', note: 'Note to customer' };

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff('orders:read');
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const db = createSupabaseAdmin();
  const { data: o } = await db.from('orders').select('*, order_items(*)').eq('id', id.data).maybeSingle();
  if (!o) notFound();
  const { data: ev } = await db.from('order_events').select('status, note, created_at').eq('order_id', o.id).order('created_at');
  const events = (ev as OrderEvent[]) ?? [];
  const view = buildTrackingView(o, events);
  const m = (c: number) => formatMoney(c, o.currency);
  const a = (o.shipping_address ?? {}) as Record<string, string>;
  const next = NEXT[o.status] ?? [];

  return (
    <div className="stack">
      <p><Link className="link" href="/admin/orders">← All orders</Link></p>
      <h1>Order #{o.order_number}</h1>
      <p><span className={`status status-${o.status}`}>{ORDER_STATUS_LABEL[o.status as OrderStatus]}</span> · {new Date(o.created_at).toLocaleString('en-AU', { timeZone: 'Australia/Sydney' })}</p>
      {o.attention_reason && <p className="notice notice-warn"><strong>Needs attention:</strong> {o.attention_reason}. Check stock, then either mark Paid (and fulfil) or refund in Stripe.</p>}

      <div className="split" style={{ alignItems: 'start' }}>
        <section className="card stack" aria-labelledby="items-h">
          <h2 id="items-h" style={{ fontSize: 20 }}>Items</h2>
          <ul style={{ paddingLeft: 18 }}>
            {o.order_items.map((i: { id: string; quantity: number; name: string; size: string; color: string; sku: string; unit_price_cents: number }) => (
              <li key={i.id}>{i.quantity} × {i.name} ({i.size}, {i.color}) — {i.sku} — {m(i.unit_price_cents * i.quantity)}</li>
            ))}
          </ul>
          <dl className="key-facts">
            <dt>Subtotal</dt><dd>{m(o.subtotal_cents)}</dd>
            <dt>Discount</dt><dd>{o.discount_cents ? `−${m(o.discount_cents)} (${o.discount_code})` : '—'}</dd>
            <dt>Shipping</dt><dd>{m(o.shipping_cents)} ({o.shipping_region})</dd>
            <dt>Total</dt><dd><strong>{m(o.total_cents)}</strong></dd>
            <dt>Stripe payment</dt><dd>{o.stripe_payment_intent ?? '—'}</dd>
          </dl>
        </section>
        <section className="card stack" aria-labelledby="ship-h">
          <h2 id="ship-h" style={{ fontSize: 20 }}>Customer &amp; delivery</h2>
          <p>{o.email}</p>
          <p>{[a.fullName, a.line1, a.line2, a.city, a.region, a.postalCode, a.country].filter(Boolean).join(', ')}</p>
          {a.phone && <p>Phone: {a.phone}</p>}
          <p><strong>If not home:</strong> {o.delivery_preference === 'signature' ? 'Signature required' : 'Leave in a safe place'}</p>
          <p><strong>Delivery zone:</strong> {o.delivery_zone ?? '—'} · <strong>Estimate:</strong> {formatWindow(o.est_delivery_from, o.est_delivery_to) ?? '—'}</p>
          <p><a className="link" href={`mailto:${o.email}?subject=${encodeURIComponent(`Your Raagi order #${o.order_number}`)}`}>Email customer</a></p>
        </section>
      </div>

      <section className="card stack" aria-labelledby="shippit-h">
        <h2 id="shippit-h" style={{ fontSize: 20 }}>Shipping with Shippit</h2>
        {!shippitConfigured() ? (
          <p className="hint">Shippit is not connected yet. Once SHIPPIT_API_KEY is added in Vercel, paid orders are sent to Shippit automatically.</p>
        ) : o.shippit_tracking_number ? (
          <>
            <dl className="key-facts">
              <dt>Shippit status</dt><dd>{(o.shippit_state ?? '—').replace(/_/g, ' ')}</dd>
              <dt>Courier</dt><dd>{o.shippit_courier ?? 'Being chosen by Shippit…'}</dd>
              <dt>Tracking number</dt><dd>{o.shippit_tracking_number}</dd>
              <dt>Last checked</dt><dd>{o.shippit_synced_at ? new Date(o.shippit_synced_at).toLocaleString('en-AU', { timeZone: 'Australia/Sydney' }) : '—'}</dd>
            </dl>
            {PROBLEM_STATES[o.shippit_state ?? ''] && (
              <p className="notice notice-warn"><strong>Needs a look:</strong> {PROBLEM_STATES[o.shippit_state]}. Check the order in Shippit and contact the customer if needed.</p>
            )}
            {o.shippit_error && <p className="notice notice-warn">Last check failed: {o.shippit_error}</p>}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <form action={openShippitLabel}><input type="hidden" name="id" value={o.id} /><button className="btn btn-primary">Print shipping label</button></form>
              <form action={refreshFromShippit}><input type="hidden" name="id" value={o.id} /><button className="btn">Check Shippit now</button></form>
              {o.tracking_url && <a className="btn" href={o.tracking_url} target="_blank" rel="noopener noreferrer">Tracking page ↗</a>}
            </div>
            <p className="hint">Status, courier and tracking update by themselves when Shippit reports progress. Book the pickup in Shippit (or turn on auto-booking there).</p>
          </>
        ) : (
          <>
            {o.shippit_state === 'sending' && <p className="hint">Sending to Shippit… refresh this page in a moment.</p>}
            {o.shippit_error && <p className={o.shippit_state === 'skipped' ? 'notice' : 'notice notice-warn'}>{o.shippit_state === 'skipped' ? 'Not sent: ' : 'Could not send: '}{o.shippit_error}</p>}
            {!o.shippit_state && !['paid', 'fulfilled'].includes(o.status) && <p className="hint">Orders are sent to Shippit once they are paid.</p>}
            {['paid', 'fulfilled'].includes(o.status) && (
              <form action={sendToShippit}><input type="hidden" name="id" value={o.id} /><button className="btn btn-primary">Send to Shippit</button></form>
            )}
          </>
        )}
      </section>

      <form action={updateOrder} className="form card" style={{ maxWidth: 'none' }}>
        <input type="hidden" name="id" value={o.id} />
        <h2 style={{ fontSize: 20 }}>Update order</h2>
        <div className="field">
          <label htmlFor="status">Next step</label>
          <select id="status" name="status" defaultValue="">
            <option value="">Keep as {ORDER_STATUS_LABEL[o.status as OrderStatus]}</option>
            {next.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
          </select>
          <p className="hint">
            The customer sees each step on their order page and on Track your order.{' '}
            {emailConfigured()
              ? 'They are emailed when the order is confirmed, shipped, out for delivery and delivered.'
              : 'Emails are off until RESEND_API_KEY and EMAIL_FROM are set.'}{' '}
            “Refunded” only records the refund. Issue the refund itself in the Stripe Dashboard first; stock is not added back automatically.
          </p>
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="carrier">Courier</label>
            <select id="carrier" name="carrier" defaultValue={o.carrier ?? ''}>
              <option value="">Not shipped yet</option>
              {CARRIERS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="tracking_number">Tracking number</label>
            <input id="tracking_number" name="tracking_number" defaultValue={o.tracking_number ?? ''} autoComplete="off" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="tracking_url">Tracking link (optional)</label>
          <input id="tracking_url" name="tracking_url" type="url" defaultValue={o.tracking_url ?? ''} placeholder="Filled in automatically for listed couriers" />
          <p className="hint">Leave empty to use the courier’s tracking page. Open the link once to check it works. Orders sent to Shippit fill these in by themselves.</p>
        </div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="est_from">Estimated delivery from</label>
            <input id="est_from" name="est_from" type="date" defaultValue={o.est_delivery_from ?? ''} />
          </div>
          <div className="field">
            <label htmlFor="est_to">Estimated delivery to</label>
            <input id="est_to" name="est_to" type="date" defaultValue={o.est_delivery_to ?? ''} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="note">Note to the customer (optional)</label>
          <input id="note" name="note" maxLength={500} placeholder="e.g. Delayed by one day due to weather" />
          <p className="hint">Shown on their order timeline. Don’t include anything private.</p>
        </div>
        <button className="btn btn-primary">Save</button>
      </form>

      <section className="split" style={{ alignItems: 'start' }} aria-label="Timeline">
        <div className="card stack">
          <h2 style={{ fontSize: 20 }}>What the customer sees</h2>
          <OrderTimeline view={view} />
        </div>
        <div className="card stack">
          <h2 style={{ fontSize: 20 }}>History</h2>
          {events.length === 0 ? (
            <p className="hint">No steps recorded yet.</p>
          ) : (
            <ol style={{ paddingLeft: 18, display: 'grid', gap: 6 }}>
              {events.map((e, i) => (
                <li key={i}>
                  <strong>{EVENT_LABEL[e.status] ?? e.status}</strong> — {new Date(e.created_at).toLocaleString('en-AU', { timeZone: 'Australia/Sydney' })}
                  {e.note && <><br /><span className="hint">{e.note}</span></>}
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}
