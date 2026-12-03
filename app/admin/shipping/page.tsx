import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { saveShippingRate } from '@/app/admin/actions';
import type { ShippingRate } from '@/lib/types';

const c = (n: number | null) => (n == null ? '' : (n / 100).toFixed(2));

function RateForm({ r }: { r?: ShippingRate & { is_active: boolean; sort_order: number } }) {
  const p = r?.id ?? 'new';
  return (
    <form action={saveShippingRate} className="form card" style={{ maxWidth: 'none' }}>
      {r && <input type="hidden" name="id" value={r.id} />}
      <div className="form-row">
        <div className="field"><label htmlFor={`${p}-region`}>Region id</label><input id={`${p}-region`} name="region" defaultValue={r?.region} required /></div>
        <div className="field"><label htmlFor={`${p}-label`}>Label shown to shoppers</label><input id={`${p}-label`} name="label" defaultValue={r?.label} required /></div>
      </div>
      <div className="field"><label htmlFor={`${p}-countries`}>Countries (2-letter codes, comma separated)</label><input id={`${p}-countries`} name="countries" defaultValue={r?.countries.join(', ')} required /></div>
      <div className="form-row">
        <div className="field"><label htmlFor={`${p}-price`}>Price</label><input id={`${p}-price`} name="price" defaultValue={c(r?.price_cents ?? null)} required inputMode="decimal" /></div>
        <div className="field"><label htmlFor={`${p}-free`}>Free over (optional)</label><input id={`${p}-free`} name="free_over" defaultValue={c(r?.free_over_cents ?? null)} inputMode="decimal" /></div>
      </div>
      <div className="form-row">
        <div className="field"><label htmlFor={`${p}-min`}>Delivery: min business days</label><input id={`${p}-min`} name="est_days_min" type="number" min={0} defaultValue={r?.est_days_min ?? 3} /></div>
        <div className="field"><label htmlFor={`${p}-max`}>Delivery: max business days</label><input id={`${p}-max`} name="est_days_max" type="number" min={0} defaultValue={r?.est_days_max ?? 7} /></div>
      </div>
      <div className="form-row">
        <div className="field"><label htmlFor={`${p}-sort`}>Order</label><input id={`${p}-sort`} name="sort_order" type="number" min={0} defaultValue={r?.sort_order ?? 0} /></div>
        <label className="checkbox" style={{ alignSelf: 'end' }}><input type="checkbox" name="is_active" defaultChecked={r?.is_active ?? true} /><span>Active</span></label>
      </div>
      <button className="btn btn-secondary">{r ? 'Save' : 'Add rate'}</button>
    </form>
  );
}

export default async function Shipping() {
  await requireStaff('content:write');
  const { data } = await createSupabaseAdmin().from('shipping_rates').select('*').order('sort_order');
  return (
    <div className="stack">
      <h1>Shipping rates</h1>
      <p className="hint">The rate is chosen on the server from the delivery country at checkout. Only listed countries can be shipped to.</p>
      {(data ?? []).map((r) => <RateForm key={r.id} r={r} />)}
      <h2 style={{ fontSize: 22 }}>Add a rate</h2>
      <RateForm />
    </div>
  );
}
