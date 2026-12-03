import { createSupabaseServer } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';
import { AddAddress, EditAddress } from '@/components/AccountForms';
import { deleteAddress, setDefaultAddress } from '@/app/account/actions';

export default async function AddressesPage() {
  await requireUser('/account/addresses');
  const supabase = await createSupabaseServer();
  const { data: addresses } = await supabase.from('addresses').select('*').order('is_default', { ascending: false }).order('created_at');

  return (
    <div className="stack">
      <h1>Saved addresses</h1>
      {(addresses ?? []).length === 0 && <p>No saved addresses yet. You can also save one during checkout.</p>}
      <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 16 }}>
        {(addresses ?? []).map((a) => (
          <li key={a.id} className="card">
            <p><strong>{a.label || a.full_name}</strong>{a.is_default && <span className="badge" style={{ marginLeft: 8 }}>Default</span>}</p>
            <p className="hint">{[a.full_name, a.line1, a.line2, a.city, a.region, a.postal_code, a.country].filter(Boolean).join(', ')}</p>
            <div className="toolbar" style={{ marginTop: 10, marginBottom: 0 }}>
              <EditAddress initial={{ id: a.id, label: a.label, fullName: a.full_name, line1: a.line1, line2: a.line2, city: a.city, region: a.region, postalCode: a.postal_code, country: a.country, phone: a.phone }} />
              {!a.is_default && (
                <form action={setDefaultAddress}><input type="hidden" name="id" value={a.id} /><button className="link-button">Make default</button></form>
              )}
              <form action={deleteAddress}><input type="hidden" name="id" value={a.id} /><button className="link-button" style={{ color: 'var(--error)' }}>Delete<span className="visually-hidden"> {a.label || a.line1}</span></button></form>
            </div>
          </li>
        ))}
      </ul>
      <AddAddress />
    </div>
  );
}
