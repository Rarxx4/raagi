import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { formatMoney } from '@/lib/money';
import { updateOrder } from '@/app/admin/actions';
import { ORDER_STATUS_LABEL, type OrderStatus } from '@/lib/types';

const NEXT: Record<string, OrderStatus[]> = {
  paid: ['fulfilled', 'shipped', 'refunded'],
  needs_attention: ['paid', 'refunded', 'cancelled'],
  fulfilled: ['shipped', 'refunded'],
  shipped: ['delivered', 'refunded'],
  delivered: ['refunded'],
  pending_payment: ['cancelled'],
};

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff('orders:read');
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const { data: o } = await createSupabaseAdmin().from('orders').select('*, order_items(*)').eq('id', id.data).maybeSingle();
  if (!o) notFound();
  const m = (c: number) => formatMoney(c, o.currency);
  const a = (o.shipping_address ?? {}) as Record<string, string>;
  const next = NEXT[o.status] ?? [];

  return (
    <div className="stack">
      <p><Link className="link" href="/admin/orders">← All orders</Link></p>
      <h1>Order #{o.order_number}</h1>
      <p><span className={`status status-${o.status}`}>{ORDER_STATUS_LABEL[o.status as OrderStatus]}</span> · {new Date(o.created_at).toLocaleString('en')}</p>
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
          <p><a className="link" href={`mailto:${o.email}?subject=${encodeURIComponent(`Your Raagi order #${o.order_number}`)}`}>Email customer</a></p>
        </section>
      </div>

      <form action={updateOrder} className="form card">
        <input type="hidden" name="id" value={o.id} />
        <h2 style={{ fontSize: 20 }}>Update order</h2>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue="">
            <option value="">Keep as {ORDER_STATUS_LABEL[o.status as OrderStatus]}</option>
            {next.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
          </select>
          <p className="hint">“Refunded” only records the refund — issue the refund itself in the Stripe Dashboard first. Stock is not added back automatically.</p>
        </div>
        <div className="field"><label htmlFor="tracking_info">Tracking info (shown to the customer)</label><input id="tracking_info" name="tracking_info" defaultValue={o.tracking_info ?? ''} /></div>
        <button className="btn btn-primary">Save</button>
      </form>
    </div>
  );
}
