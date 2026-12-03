'use client';

import { useActionState, useId } from 'react';
import { subscribeNewsletter, type FormState } from '@/app/actions/public';

export function NewsletterForm({ consentText, source = 'site' }: { consentText: string; source?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(subscribeNewsletter, { ok: false, message: '' });
  const id = useId();

  if (state.ok) {
    return <p className="notice notice-success" role="status">{state.message}</p>;
  }

  return (
    <form action={action} className="newsletter-form" noValidate>
      <input type="hidden" name="source" value={source} />
      <div className="field">
        <label htmlFor={`${id}-email`}>Email address</label>
        <div className="inline-form">
          <input
            id={`${id}-email`}
            type="email"
            name="email"
            autoComplete="email"
            required
            aria-invalid={!!state.errors?.email}
            aria-describedby={state.errors?.email ? `${id}-email-err` : undefined}
          />
          <button className="btn btn-light" type="submit" disabled={pending}>
            {pending ? 'Sending…' : 'Subscribe'}
          </button>
        </div>
        {state.errors?.email && <p id={`${id}-email-err`} className="field-error">{state.errors.email}</p>}
      </div>
      <div className="field">
        <label className="checkbox">
          <input
            type="checkbox"
            name="consent"
            value="yes"
            required
            aria-invalid={!!state.errors?.consent}
            aria-describedby={state.errors?.consent ? `${id}-consent-err` : undefined}
          />
          <span>{consentText}</span>
        </label>
        {state.errors?.consent && <p id={`${id}-consent-err`} className="field-error">{state.errors.consent}</p>}
      </div>
      <p style={{ fontSize: 14 }}>
        Read our <a className="link" href="/privacy">privacy policy</a>. You can <a className="link" href="/newsletter/unsubscribe">unsubscribe</a> any time.
      </p>
      {state.message && !state.ok && <p className="notice notice-error" role="alert">{state.message}</p>}
    </form>
  );
}
