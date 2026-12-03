import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';

export default async function AdminDashboard() {
  await requireStaff();
  const db = createSupabaseAdmin();
  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const [attention, toFulfil, lowStock, openTickets, activeProducts] = await Promise.all([
    count(db.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'needs_attention')),
    count(db.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'paid')),
    count(db.from('product_variants').select('id', { count: 'exact', head: true }).lte('stock', 3).eq('is_active', true)),
    count(db.from('support_tickets').select('id', { count: 'exact', head: true }).eq('status', 'open')),
    count(db.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true)),
  ]);

  const tiles = [
    { label: 'Orders needing attention', value: attention, href: '/admin/orders?status=needs_attention' },
    { label: 'Paid, ready to pack', value: toFulfil, href: '/admin/orders?status=paid' },
    { label: 'Variants low or out of stock', value: lowStock, href: '/admin/inventory?low=1' },
    { label: 'Open support messages', value: openTickets, href: '/admin/support' },
    { label: 'Products live', value: activeProducts, href: '/admin/products' },
  ];

  return (
    <div className="stack">
      <h1>Dashboard</h1>
      <div className="cards">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="card" style={{ textDecoration: 'none' }}>
            <p className="stat">{t.value}</p>
            <p>{t.label}</p>
          </Link>
        ))}
      </div>
      <p className="hint">Refunds are issued in the Stripe Dashboard; then mark the order “Refunded” here.</p>
    </div>
  );
}
