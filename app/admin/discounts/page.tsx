import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { saveDiscount, toggleDiscount } from '@/app/admin/actions';
import { formatMoney } from '@/lib/money';

export default async function Discounts() {
  await requireStaff('discounts:write');
  const { data } = await createSupabaseAdmin().from('discounts').select('*').order('created_at', { ascending: false });
  return (
    <div className="stack">
      <h1>Discount codes</h1>
      <p className="hint">Codes are checked on the server at checkout: active, within dates, under the use limit and above the minimum spend.</p>
      <div className="table-wrap"><table>
        <thead><tr><th scope="col">Code</th><th scope="col">Value</th><th scope="col">Minimum</th><th scope="col">Dates</th><th scope="col">Used</th><th scope="col">On/off</th></tr></thead>
        <tbody>
          {(data ?? []).map((d) => (
            <tr key={d.id}>
              <td><strong>{d.code}</strong></td>
              <td>{d.kind === 'percent' ? `${d.value}%` : formatMoney(d.value)}</td>
              <td>{d.min_subtotal_cents ? formatMoney(d.min_subtotal_cents) : '—'}</td>
              <td>{d.starts_at ? new Date(d.starts_at).toLocaleDateString('en') : 'now'} → {d.ends_at ? new Date(d.ends_at).toLocaleDateString('en') : 'no end'}</td>
              <td>{d.times_redeemed}{d.max_redemptions ? ` / ${d.max_redemptions}` : ''}</td>
              <td>
                <form action={toggleDiscount}>
                  <input type="hidden" name="id" value={d.id} /><input type="hidden" name="active" value={String(!d.is_active)} />
                  <button className="btn btn-secondary btn-small">{d.is_active ? 'Turn off' : 'Turn on'}<span className="visually-hidden"> {d.code}</span></button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>

      <form action={saveDiscount} className="form card">
        <h2 style={{ fontSize: 20 }}>Create a code</h2>
        <div className="form-row">
          <div className="field"><label htmlFor="code">Code</label><input id="code" name="code" required placeholder="WELCOME10" /></div>
          <div className="field"><label htmlFor="kind">Type</label><select id="kind" name="kind"><option value="percent">Percent off</option><option value="fixed">Fixed amount off</option></select></div>
        </div>
        <div className="form-row">
          <div className="field"><label htmlFor="value">Value (percent, or amount like 10.00)</label><input id="value" name="value" required inputMode="decimal" /></div>
          <div className="field"><label htmlFor="min_subtotal">Minimum spend (optional)</label><input id="min_subtotal" name="min_subtotal" inputMode="decimal" /></div>
        </div>
        <div className="form-row">
          <div className="field"><label htmlFor="starts_at">Starts (optional)</label><input id="starts_at" name="starts_at" type="datetime-local" /></div>
          <div className="field"><label htmlFor="ends_at">Ends (optional)</label><input id="ends_at" name="ends_at" type="datetime-local" /></div>
        </div>
        <div className="field"><label htmlFor="max_redemptions">Total uses allowed (optional)</label><input id="max_redemptions" name="max_redemptions" type="number" min={1} /></div>
        <label className="checkbox"><input type="checkbox" name="is_active" defaultChecked /><span>Active</span></label>
        <button className="btn btn-primary">Create code</button>
      </form>
    </div>
  );
}
