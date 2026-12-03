import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { env } from '@/lib/env';

export default async function Newsletter() {
  await requireStaff('users:roles');
  const { data } = await createSupabaseAdmin()
    .from('newsletter_subscribers')
    .select('email, consented_at, source, unsubscribe_token, unsubscribed_at')
    .order('consented_at', { ascending: false })
    .limit(500);
  const active = (data ?? []).filter((s) => !s.unsubscribed_at);
  return (
    <div className="stack">
      <h1>Newsletter subscribers</h1>
      <p>{active.length} subscribed · {(data ?? []).length - active.length} unsubscribed</p>
      <p className="notice">When you send emails, every email must include that person’s unsubscribe link (shown below). Never email people who have unsubscribed.</p>
      <div className="table-wrap"><table>
        <thead><tr><th scope="col">Email</th><th scope="col">Consented</th><th scope="col">Source</th><th scope="col">Status / unsubscribe link</th></tr></thead>
        <tbody>
          {(data ?? []).map((s) => (
            <tr key={s.email}>
              <td>{s.email}</td>
              <td>{new Date(s.consented_at).toLocaleDateString('en')}</td>
              <td>{s.source ?? '—'}</td>
              <td>{s.unsubscribed_at ? `Unsubscribed ${new Date(s.unsubscribed_at).toLocaleDateString('en')}` : <code style={{ fontSize: 12, wordBreak: 'break-all' }}>{`${env.siteUrl}/newsletter/unsubscribe?token=${s.unsubscribe_token}`}</code>}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
