import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';

export default async function Audit() {
  await requireStaff('audit:read');
  const { data } = await createSupabaseAdmin().from('audit_log').select('*').order('created_at', { ascending: false }).limit(300);
  return (
    <div className="stack">
      <h1>Audit log</h1>
      <p className="hint">Append-only record of admin actions and payment problems. Latest 300 entries.</p>
      <div className="table-wrap"><table>
        <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">Action</th><th scope="col">Target</th><th scope="col">Details</th></tr></thead>
        <tbody>
          {(data ?? []).map((e) => (
            <tr key={e.id}>
              <td>{new Date(e.created_at).toLocaleString('en', { dateStyle: 'short', timeStyle: 'short' })}</td>
              <td>{e.actor_email}</td>
              <td>{e.action}</td>
              <td>{e.entity}{e.entity_id ? ` ${String(e.entity_id).slice(0, 12)}` : ''}</td>
              <td><code style={{ fontSize: 12, wordBreak: 'break-word' }}>{e.details ? JSON.stringify(e.details).slice(0, 300) : ''}</code></td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
