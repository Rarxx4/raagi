import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { formatMoney } from '@/lib/money';
import { ORDER_STATUS_LABEL, type OrderStatus } from '@/lib/types';

export default async function OrdersPage() {
  await requireUser('/account/orders');
  const supabase = await createSupabaseServer(); // RLS: only this user's orders
  const { data: orders } = await supabase
    .from('orders')
    .select('id, order_number, status, total_cents, currency, created_at')
    .neq('status', 'pending_payment')
    .order('created_at', { ascending: false });

  return (
    <div className="stack">
      <h1>Your orders</h1>
      {!orders?.length ? (
        <p>No orders yet. Orders placed while signed in appear here.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <caption className="visually-hidden">Order history</caption>
            <thead><tr><th scope="col">Order</th><th scope="col">Date</th><th scope="col">Status</th><th scope="col">Total</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><Link className="link" href={`/account/orders/${o.id}`}>#{o.order_number}</Link></td>
                  <td>{new Date(o.created_at).toLocaleDateString('en', { dateStyle: 'medium' })}</td>
                  <td><span className={`status status-${o.status}`}>{ORDER_STATUS_LABEL[o.status as OrderStatus]}</span></td>
                  <td>{formatMoney(o.total_cents, o.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
