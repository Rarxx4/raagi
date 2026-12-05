import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { requireUser } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { formatMoney } from '@/lib/money';
import { ORDER_STATUS_LABEL, type OrderStatus } from '@/lib/types';
import { buildTrackingView, type OrderEvent } from '@/lib/delivery';
import { OrderTimeline } from '@/components/OrderTimeline';

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireUser('/account/orders');
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();

  const supabase = await createSupabaseServer(); // RLS restricts to the signed-in user's own orders
  const { data: o } = await supabase.from('orders').select('*, order_items(*)').eq('id', id.data).maybeSingle();
  if (!o) notFound();
  const { data: events } = await supabase.from('order_events').select('status, note, created_at').eq('order_id', o.id).order('created_at');
  const view = buildTrackingView(o, (events as OrderEvent[]) ?? []);
  const m = (c: number) => formatMoney(c, o.currency);
  const addr = o.shipping_address as Record<string, string> | null;

  return (
    <div className="stack">
      <p><Link className="link" href="/account/orders">← All orders</Link></p>
      <h1>Order #{o.order_number}</h1>
      <p><span className={`status status-${o.status}`}>{ORDER_STATUS_LABEL[o.status as OrderStatus]}</span> · placed {new Date(o.created_at).toLocaleDateString('en', { dateStyle: 'long' })}</p>
      {o.status !== 'pending_payment' && (
        <section className="card" aria-labelledby="progress-h">
          <h2 id="progress-h" style={{ fontSize: 20, marginBottom: 14 }}>Delivery progress</h2>
          <OrderTimeline view={view} />
        </section>
      )}
      {o.tracking_info && <p className="notice"><strong>Tracking:</strong> {o.tracking_info}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Price</th></tr></thead>
          <tbody>
            {o.order_items.map((i: { id: string; name: string; size: string; color: string; quantity: number; unit_price_cents: number }) => (
              <tr key={i.id}><td>{i.name} ({i.size}, {i.color})</td><td>{i.quantity}</td><td>{m(i.unit_price_cents * i.quantity)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="key-facts">
        <dt>Subtotal</dt><dd>{m(o.subtotal_cents)}</dd>
        {o.discount_cents > 0 && (<><dt>Discount</dt><dd>−{m(o.discount_cents)} ({o.discount_code})</dd></>)}
        <dt>Shipping</dt><dd>{m(o.shipping_cents)}</dd>
        <dt>Total</dt><dd><strong>{m(o.total_cents)}</strong></dd>
        {addr && (<><dt>Deliver to</dt><dd>{[addr.fullName, addr.line1, addr.line2, addr.city, addr.region, addr.postalCode, addr.country].filter(Boolean).join(', ')}</dd></>)}
      </dl>
      <p>Question about this order? <Link className="link" href="/contact">Contact us</Link> and include order #{o.order_number}.</p>
    </div>
  );
}
