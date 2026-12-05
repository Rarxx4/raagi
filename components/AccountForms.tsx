'use client';

import { useActionState, useState } from 'react';
import { updateName, saveAddress } from '@/app/account/actions';
import type { FormState } from '@/app/actions/public';
import { AU_STATES } from '@/lib/delivery';

const INIT: FormState = { ok: false, message: '' };

export function NameForm({ defaultName }: { defaultName: string }) {
  const [state, action, pending] = useActionState(updateName, INIT);
  return (
    <form action={action} className="form" noValidate>
      <div className="field">
        <label htmlFor="fullName">Name</label>
        <div className="inline-form">
          <input id="fullName" name="fullName" defaultValue={defaultName} autoComplete="name" aria-invalid={!!state.errors?.fullName} />
          <button className="btn btn-secondary btn-small" disabled={pending}>Save</button>
        </div>
      </div>
      {state.message && <p className={`notice ${state.ok ? 'notice-success' : 'notice-error'}`} role="status">{state.message}</p>}
    </form>
  );
}

export type AddressValues = {
  id?: string; label?: string | null; fullName: string; line1: string; line2?: string | null; city: string;
  region?: string | null; postalCode: string; country: string; phone?: string | null;
};

export function AddressForm({ initial, onDone }: { initial?: AddressValues; onDone?: () => void }) {
  const [state, action, pending] = useActionState(async (s: FormState, f: FormData) => {
    const r = await saveAddress(s, f);
    if (r.ok) onDone?.();
    return r;
  }, INIT);
  const e = state.errors ?? {};
  const f = (name: keyof AddressValues, label: string, opts: { auto?: string; optional?: boolean } = {}) => (
    <div className="field">
      <label htmlFor={`a-${name}`}>{label}{opts.optional ? ' (optional)' : ''}</label>
      <input id={`a-${name}`} name={name} defaultValue={(initial?.[name] as string) ?? ''} autoComplete={opts.auto} aria-invalid={!!e[name]} aria-describedby={e[name] ? `a-${name}-err` : undefined} />
      {e[name] && <p id={`a-${name}-err`} className="field-error">{e[name]}</p>}
    </div>
  );
  return (
    <form action={action} className="form" noValidate>
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      {state.message && <p className={`notice ${state.ok ? 'notice-success' : 'notice-error'}`} role="status">{state.message}</p>}
      {f('label', 'Label, e.g. Home', { optional: true })}
      {f('fullName', 'Full name', { auto: 'name' })}
      {f('line1', 'Street address', { auto: 'address-line1' })}
      {f('line2', 'Apartment, suite, etc.', { auto: 'address-line2', optional: true })}
      <div className="form-row">
        {f('city', 'Town / suburb', { auto: 'address-level2' })}
        <div className="field">
          <label htmlFor="a-region">State / territory</label>
          <select id="a-region" name="region" defaultValue={(initial?.region ?? '').toUpperCase()} autoComplete="address-level1" aria-invalid={!!e.region} aria-describedby={e.region ? 'a-region-err' : undefined}>
            <option value="">Choose…</option>
            {AU_STATES.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
          {e.region && <p id="a-region-err" className="field-error">{e.region}</p>}
        </div>
      </div>
      <div className="form-row">
        {f('postalCode', 'Postcode', { auto: 'postal-code' })}
        <div className="field">
          <label htmlFor="a-country">Country</label>
          <select id="a-country" name="country" defaultValue={initial?.country ?? 'AU'} autoComplete="country">
            <option value="AU">Australia</option>
          </select>
        </div>
      </div>
      {f('phone', 'Phone', { auto: 'tel', optional: true })}
      <button className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Save address'}</button>
    </form>
  );
}

export function AddAddress() {
  const [open, setOpen] = useState(false);
  return open ? (
    <div className="card"><AddressForm onDone={() => setOpen(false)} /><button className="link-button" style={{ marginTop: 12 }} onClick={() => setOpen(false)}>Cancel</button></div>
  ) : (
    <button className="btn btn-secondary" onClick={() => setOpen(true)}>Add an address</button>
  );
}

export function EditAddress({ initial }: { initial: AddressValues }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <div style={{ marginTop: 12 }}><AddressForm initial={initial} onDone={() => setOpen(false)} /><button className="link-button" style={{ marginTop: 12 }} onClick={() => setOpen(false)}>Cancel</button></div>
  ) : (
    <button className="link-button" onClick={() => setOpen(true)}>Edit</button>
  );
}
