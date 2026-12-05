import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { saveShippingRate, saveDeliveryZone } from '@/app/admin/actions';
import type { DeliveryZone } from '@/lib/delivery';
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
  const db = createSupabaseAdmin();
  const [{ data }, { data: zones }] = await Promise.all([
    db.from('shipping_rates').select('*').order('sort_order'),
    db.from('delivery_zones').select('*').order('sort_order'),
  ]);
  return (
    <div className="stack">
      <h1>Shipping</h1>
      <p className="hint">The rate is chosen on the server from the delivery country at checkout. Only listed countries can be shipped to.</p>
      {(data ?? []).map((r) => <RateForm key={r.id} r={r} />)}
      <h2 style={{ fontSize: 22 }}>Add a rate</h2>
      <RateForm />

      <h2 style={{ fontSize: 22, marginTop: 32 }} id="zones">Delivery times by state</h2>
      <p className="hint">
        Business days from the day an order is paid to the day it usually arrives, including packing. Customers see the
        estimate at checkout and on their order timeline. The starting values are placeholders: set them from where you
        dispatch and the courier you use. You can still change the dates on any single order.
      </p>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">State / territory</th><th scope="col">Min days</th><th scope="col">Max days</th><th scope="col">Active</th><th scope="col"><span className="visually-hidden">Save</span></th></tr></thead>
          <tbody>
            {((zones as DeliveryZone[]) ?? []).map((z) => (
              <tr key={z.id}>
                <td>
                  <form id={`zone-${z.id}`} action={saveDeliveryZone}>
                    <input type="hidden" name="id" value={z.id} />
                    <label className="visually-hidden" htmlFor={`zl-${z.id}`}>Name</label>
                    <input id={`zl-${z.id}`} name="label" defaultValue={z.label} style={{ minWidth: 200 }} />
                  </form>
                </td>
                <td><label className="visually-hidden" htmlFor={`zmin-${z.id}`}>Min days for {z.label}</label><input form={`zone-${z.id}`} id={`zmin-${z.id}`} name="days_min" type="number" min={0} max={60} defaultValue={z.days_min} style={{ width: 90 }} /></td>
                <td><label className="visually-hidden" htmlFor={`zmax-${z.id}`}>Max days for {z.label}</label><input form={`zone-${z.id}`} id={`zmax-${z.id}`} name="days_max" type="number" min={0} max={60} defaultValue={z.days_max} style={{ width: 90 }} /></td>
                <td><label className="checkbox"><input form={`zone-${z.id}`} type="checkbox" name="is_active" defaultChecked={z.is_active} /><span className="visually-hidden">Active</span></label></td>
                <td><button form={`zone-${z.id}`} className="btn btn-secondary btn-small">Save</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
