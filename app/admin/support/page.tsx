import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';

export default async function Support({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff('support:write');
  const { status = 'open' } = await searchParams;
  let q = createSupabaseAdmin().from('support_tickets').select('id, name, email, subject, status, created_at, order_number').order('created_at', { ascending: false }).limit(200);
  if (['open', 'pending', 'closed'].includes(status)) q = q.eq('status', status);
  const { data } = await q;
  return (
    <div className="stack">
      <h1>Support messages</h1>
      <nav aria-label="Filter messages"><ul className="category-tabs">
        {['open', 'pending', 'closed', 'all'].map((s) => <li key={s}><Link href={`/admin/support?status=${s}`} aria-current={status === s ? 'page' : undefined}>{s[0].toUpperCase() + s.slice(1)}</Link></li>)}
      </ul></nav>
      <div className="table-wrap"><table>
        <thead><tr><th scope="col">Received</th><th scope="col">From</th><th scope="col">Topic</th><th scope="col">Order</th><th scope="col">Status</th></tr></thead>
        <tbody>
          {(data ?? []).map((t) => (
            <tr key={t.id}>
              <td><Link className="link" href={`/admin/support/${t.id}`}>{new Date(t.created_at).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}</Link></td>
              <td>{t.name}<br /><span className="hint">{t.email}</span></td>
              <td>{t.subject}</td>
              <td>{t.order_number ? `#${t.order_number}` : '—'}</td>
              <td><span className={`status status-${t.status}`}>{t.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
