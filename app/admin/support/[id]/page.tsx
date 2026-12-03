import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { updateTicket } from '@/app/admin/actions';

export default async function Ticket({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff('support:write');
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const { data: t } = await createSupabaseAdmin().from('support_tickets').select('*').eq('id', id.data).maybeSingle();
  if (!t) notFound();
  return (
    <div className="stack">
      <p><Link className="link" href="/admin/support">← All messages</Link></p>
      <h1>{t.subject}</h1>
      <p>From <strong>{t.name}</strong> ({t.email}) · {new Date(t.created_at).toLocaleString('en')}{t.order_number && <> · order #{t.order_number}</>}</p>
      {/* Rendered as text — never as HTML */}
      <div className="card" style={{ whiteSpace: 'pre-wrap' }}>{t.message}</div>
      <p><a className="btn btn-secondary" href={`mailto:${t.email}?subject=${encodeURIComponent(`Re: ${t.subject}`)}`}>Reply by email</a></p>
      <form action={updateTicket} className="form card">
        <input type="hidden" name="id" value={t.id} />
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={t.status}>
            <option value="open">Open</option><option value="pending">Waiting on customer</option><option value="closed">Closed</option>
          </select>
        </div>
        <div className="field"><label htmlFor="internal_notes">Internal notes (staff only)</label><textarea id="internal_notes" name="internal_notes" defaultValue={t.internal_notes ?? ''} /></div>
        <button className="btn btn-primary">Save</button>
      </form>
    </div>
  );
}
