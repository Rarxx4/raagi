import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { env } from '@/lib/env';
import { logError } from '@/lib/security';
import { sendEmail, escapeHtml } from '@/lib/email';
import { carrierName, estimateWindow, findZone, formatWindow, isoDate, todayInAustralia, type DeliveryZone } from '@/lib/delivery';

/**
 * Server-side order helpers: delivery estimates, timeline events and
 * customer emails. Always called with the service-role client AFTER the
 * caller has been authorised (webhook signature or requireStaff).
 */

export async function getZones(db: SupabaseClient): Promise<DeliveryZone[]> {
  const { data } = await db.from('delivery_zones').select('*').eq('is_active', true).order('sort_order');
  return (data as DeliveryZone[]) ?? [];
}

/** Sets the estimated delivery window from `from` (default: today in Australia) using the customer's state. */
export async function setEstimate(db: SupabaseClient, orderId: string, opts: { from?: Date; onlyIfEmpty?: boolean } = {}) {
  const { data: o } = await db.from('orders').select('shipping_address, est_delivery_from').eq('id', orderId).single();
  if (!o || (opts.onlyIfEmpty && o.est_delivery_from)) return;
  const a = (o.shipping_address ?? {}) as Record<string, string>;
  const zone = findZone(await getZones(db), a.country, a.region);
  if (!zone) return;
  const w = estimateWindow(opts.from ?? todayInAustralia(), zone);
  await db
    .from('orders')
    .update({ delivery_zone: zone.label, est_delivery_from: isoDate(w.from), est_delivery_to: isoDate(w.to) })
    .eq('id', orderId);
}

export async function addEvent(db: SupabaseClient, orderId: string, status: string, note?: string | null, actorId?: string | null) {
  const { error } = await db.from('order_events').insert({ order_id: orderId, status, note: note || null, created_by: actorId ?? null });
  if (error) logError('order event', `[${error.code}] ${error.message}`);
}

// ── Customer emails (only for steps that matter; packing is quiet) ──
const EMAIL_FOR: Record<string, { subject: (n: number) => string; lead: string }> = {
  paid: { subject: (n) => `Your Raagi order #${n} is confirmed`, lead: 'Thank you — we have your order and payment. We will let you know when it ships.' },
  shipped: { subject: (n) => `Your Raagi order #${n} has shipped`, lead: 'Your order is on its way.' },
  out_for_delivery: { subject: (n) => `Your Raagi order #${n} is out for delivery`, lead: 'Your parcel is out for delivery today.' },
  delivered: { subject: (n) => `Your Raagi order #${n} was delivered`, lead: 'Your order has been delivered. We hope it feels good to wear.' },
};

/** Emails the customer about the order's current status, at most once per status. */
export async function notifyCustomer(db: SupabaseClient, orderId: string) {
  const { data: o } = await db
    .from('orders')
    .select('order_number, email, status, last_notified_status, carrier, tracking_number, tracking_url, est_delivery_from, est_delivery_to, order_items(name, size, color, quantity)')
    .eq('id', orderId)
    .single();
  if (!o?.email) return;
  const tpl = EMAIL_FOR[o.status];
  if (!tpl || o.last_notified_status === o.status) return;

  const site = env.siteUrl;
  const estimate = o.status === 'delivered' ? null : formatWindow(o.est_delivery_from, o.est_delivery_to);
  const carrier = carrierName(o.carrier);
  const items = (o.order_items ?? []) as { name: string; size: string; color: string; quantity: number }[];

  const lines = [
    tpl.lead,
    '',
    `Order #${o.order_number}`,
    ...items.map((i) => `${i.quantity} × ${i.name} (${i.size}, ${i.color})`),
    estimate ? `\nEstimated delivery: ${estimate}` : '',
    carrier && o.tracking_number ? `Courier: ${carrier}, tracking number ${o.tracking_number}` : '',
    o.tracking_url ? `Track your parcel: ${o.tracking_url}` : '',
    '',
    `Follow your order: ${site}/track (enter order #${o.order_number} and this email address)`,
  ].filter((l) => l !== '');

  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#2e211a;max-width:560px">
<p>${escapeHtml(tpl.lead)}</p>
<p><strong>Order #${o.order_number}</strong></p>
<ul>${items.map((i) => `<li>${i.quantity} × ${escapeHtml(i.name)} (${escapeHtml(i.size)}, ${escapeHtml(i.color)})</li>`).join('')}</ul>
${estimate ? `<p><strong>Estimated delivery:</strong> ${escapeHtml(estimate)}</p>` : ''}
${carrier && o.tracking_number ? `<p><strong>Courier:</strong> ${escapeHtml(carrier)} — tracking number ${escapeHtml(o.tracking_number)}</p>` : ''}
${o.tracking_url ? `<p><a href="${escapeHtml(o.tracking_url)}" style="color:#8b5e3c">Track your parcel with the courier</a></p>` : ''}
<p><a href="${escapeHtml(site)}/track" style="color:#8b5e3c">Follow your order on our site</a> — enter order #${o.order_number} and this email address.</p>
<p style="color:#75604f;font-size:14px">Raagi</p>
</div>`;

  const sent = await sendEmail({ to: o.email, subject: tpl.subject(o.order_number), text: lines.join('\n'), html });
  if (sent) await db.from('orders').update({ last_notified_status: o.status }).eq('id', orderId);
}

/** Cancels an unpaid order: closes its Stripe page (if any) and frees its reserved stock. */
export async function releasePendingOrder(db: SupabaseClient, orderId: string, expireSession: (id: string) => Promise<unknown>) {
  const { data: o } = await db.from('orders').select('id, status, stripe_session_id').eq('id', orderId).maybeSingle();
  if (!o || o.status !== 'pending_payment') return false;
  if (o.stripe_session_id) {
    try {
      await expireSession(o.stripe_session_id);
    } catch {
      // Already expired or completed. If it was paid, the webhook will still confirm it
      // (confirm_order_payment accepts cancelled orders), so nothing is lost.
    }
  }
  await db.from('orders').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', orderId).eq('status', 'pending_payment');
  await db.from('stock_holds').delete().eq('order_id', orderId);
  return true;
}
