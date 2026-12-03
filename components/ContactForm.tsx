'use client';

import { useActionState } from 'react';
import { submitContact, type FormState } from '@/app/actions/public';

export function ContactForm({ defaultName, defaultEmail }: { defaultName: string; defaultEmail: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitContact, { ok: false, message: '' });
  const e = state.errors ?? {};
  const desc = (k: string) => (e[k] ? `${k}-err` : undefined);

  if (state.ok) return <p className="notice notice-success" role="status">{state.message}</p>;

  return (
    <form action={action} className="form" noValidate>
      {state.message && (
        <div className="notice notice-error" role="alert">
          <p>{state.message}</p>
          {Object.keys(e).length > 0 && <ul>{Object.entries(e).map(([k, v]) => <li key={k}><a href={`#c-${k}`}>{v}</a></li>)}</ul>}
        </div>
      )}
      <div className="field">
        <label htmlFor="c-name">Your name</label>
        <input id="c-name" name="name" autoComplete="name" defaultValue={defaultName} aria-invalid={!!e.name} aria-describedby={desc('name')} />
        {e.name && <p id="name-err" className="field-error">{e.name}</p>}
      </div>
      <div className="field">
        <label htmlFor="c-email">Email</label>
        <input id="c-email" name="email" type="email" autoComplete="email" defaultValue={defaultEmail} aria-invalid={!!e.email} aria-describedby={desc('email')} />
        {e.email && <p id="email-err" className="field-error">{e.email}</p>}
      </div>
      <div className="field">
        <label htmlFor="c-subject">Topic</label>
        <select id="c-subject" name="subject" defaultValue="" aria-invalid={!!e.subject} aria-describedby={desc('subject')}>
          <option value="" disabled>Choose a topic…</option>
          <option>Sizing or fit</option>
          <option>Fabric or materials</option>
          <option>An existing order</option>
          <option>Returns or exchanges</option>
          <option>Something else</option>
        </select>
        {e.subject && <p id="subject-err" className="field-error">{e.subject}</p>}
      </div>
      <div className="field">
        <label htmlFor="c-orderNumber">Order number (optional)</label>
        <input id="c-orderNumber" name="orderNumber" inputMode="numeric" aria-invalid={!!e.orderNumber} aria-describedby={desc('orderNumber')} />
        {e.orderNumber && <p id="orderNumber-err" className="field-error">{e.orderNumber}</p>}
      </div>
      <div className="field">
        <label htmlFor="c-message">Message</label>
        <textarea id="c-message" name="message" aria-invalid={!!e.message} aria-describedby={desc('message')} />
        {e.message && <p id="message-err" className="field-error">{e.message}</p>}
      </div>
      {/* Honeypot — hidden from people and screen readers */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px' }}>
        <label htmlFor="c-website">Leave empty</label>
        <input id="c-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send message'}</button>
    </form>
  );
}
