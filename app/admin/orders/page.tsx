import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { formatMoney } from '@/lib/money';
import { ORDER_STATUS_LABEL, type OrderStatus } from '@/lib/types';

const FILTERS: (OrderStatus | 'all')[] = ['all', 'needs_attention', 'paid', 'fulfilled', 'shipped', 'delivered', 'pending_payment', 'cancelled', 'refunded'];

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff('orders:read');
  const { status = 'all' } = await searchParams;
  let q = createSupabaseAdmin()
    .from('orders')
    .select('id, order_number, email, status, total_cents, currency, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (status !== 'all' && FILTERS.includes(status as OrderStatus)) q = q.eq('status', status);
  const { data } = await q;

  return (
    <div className="stack">
      <h1>Orders</h1>
      <nav aria-label="Filter orders by status">
        <ul className="category-tabs">
          {FILTERS.map((f) => (
            <li key={f}><Link href={`/admin/orders?status=${f}`} aria-current={status === f ? 'page' : undefined}>{f === 'all' ? 'All' : ORDER_STATUS_LABEL[f]}</Link></li>
          ))}
        </ul>
      </nav>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Order</th><th scope="col">Date</th><th scope="col">Customer</th><th scope="col">Status</th><th scope="col">Total</th></tr></thead>
          <tbody>
            {(data ?? []).map((o) => (
              <tr key={o.id}>
                <td><Link className="link" href={`/admin/orders/${o.id}`}>#{o.order_number}</Link></td>
                <td>{new Date(o.created_at).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                <td>{o.email ?? '—'}</td>
                <td><span className={`status status-${o.status}`}>{ORDER_STATUS_LABEL[o.status as OrderStatus]}</span></td>
                <td>{formatMoney(o.total_cents, o.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
