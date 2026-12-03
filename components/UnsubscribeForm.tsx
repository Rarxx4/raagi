'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { unsubscribeNewsletter, type FormState } from '@/app/actions/public';

export function UnsubscribeForm({ token, signedInEmail }: { token: string; signedInEmail: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(unsubscribeNewsletter, { ok: false, message: '' });

  if (state.ok) return <p className="notice notice-success" role="status">{state.message}</p>;

  if (!token && !signedInEmail) {
    return (
      <div className="notice">
        <p>To unsubscribe, use the link at the bottom of any Raagi email, or <Link className="link" href="/auth/sign-in?next=/newsletter/unsubscribe">sign in</Link> to unsubscribe the email on your account.</p>
        <p style={{ marginTop: 8 }}>Need help? <Link className="link" href="/contact">Contact us</Link>.</p>
      </div>
    );
  }

  return (
    <form action={action} className="form">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="email" value={signedInEmail} />
      <p>{token ? 'Confirm below to unsubscribe this email address.' : `Unsubscribe ${signedInEmail}?`}</p>
      {state.message && <p className="notice notice-error" role="alert">{state.message}</p>}
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Working…' : 'Unsubscribe'}</button>
    </form>
  );
}
