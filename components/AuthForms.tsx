'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { signIn, signUp, requestPasswordReset, updatePassword, verifyMfa } from '@/app/auth/actions';
import type { FormState } from '@/app/actions/public';

const INIT: FormState = { ok: false, message: '' };

function Field({
  name, label, type = 'text', autoComplete, errors, hint, inputMode, autoFocus,
}: {
  name: string; label: string; type?: string; autoComplete?: string; errors?: Record<string, string>; hint?: string;
  inputMode?: 'numeric'; autoFocus?: boolean;
}) {
  const err = errors?.[name];
  const ids = [hint ? `${name}-hint` : '', err ? `${name}-err` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {hint && <p id={`${name}-hint`} className="hint">{hint}</p>}
      <input id={name} name={name} type={type} autoComplete={autoComplete} inputMode={inputMode} autoFocus={autoFocus} aria-invalid={!!err} aria-describedby={ids} />
      {err && <p id={`${name}-err`} className="field-error">{err}</p>}
    </div>
  );
}

function Status({ state }: { state: FormState }) {
  if (!state.message) return null;
  return <p className={`notice ${state.ok ? 'notice-success' : 'notice-error'}`} role={state.ok ? 'status' : 'alert'}>{state.message}</p>;
}

export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, INIT);
  return (
    <form action={action} className="form" noValidate>
      <Status state={state} />
      <input type="hidden" name="next" value={next} />
      <Field name="email" label="Email" type="email" autoComplete="email" errors={state.errors} />
      <Field name="password" label="Password" type="password" autoComplete="current-password" errors={state.errors} />
      <button className="btn btn-primary" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
      <p><Link className="link" href="/auth/forgot-password">Forgot your password?</Link></p>
      <p>New here? <Link className="link" href="/auth/sign-up">Create an account</Link> — or just <Link className="link" href="/cart">check out as a guest</Link>.</p>
    </form>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, INIT);
  if (state.ok) return <Status state={state} />;
  return (
    <form action={action} className="form" noValidate>
      <Status state={state} />
      <Field name="fullName" label="Your name" autoComplete="name" errors={state.errors} />
      <Field name="email" label="Email" type="email" autoComplete="email" errors={state.errors} />
      <Field name="password" label="Password" type="password" autoComplete="new-password" hint="At least 10 characters. A short phrase is easy to remember." errors={state.errors} />
      <button className="btn btn-primary" disabled={pending}>{pending ? 'Creating account…' : 'Create account'}</button>
      <p>Already have an account? <Link className="link" href="/auth/sign-in">Sign in</Link></p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, INIT);
  if (state.ok) return <Status state={state} />;
  return (
    <form action={action} className="form" noValidate>
      <Status state={state} />
      <Field name="email" label="Email" type="email" autoComplete="email" errors={state.errors} />
      <button className="btn btn-primary" disabled={pending}>{pending ? 'Sending…' : 'Send reset link'}</button>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, INIT);
  if (state.ok) return <><Status state={state} /><p style={{ marginTop: 16 }}><Link className="btn btn-primary" href="/account">Go to your account</Link></p></>;
  return (
    <form action={action} className="form" noValidate>
      <Status state={state} />
      <Field name="password" label="New password" type="password" autoComplete="new-password" hint="At least 10 characters." errors={state.errors} />
      <Field name="confirm" label="Type it again" type="password" autoComplete="new-password" errors={state.errors} />
      <button className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Save new password'}</button>
    </form>
  );
}

export function MfaForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(verifyMfa, INIT);
  return (
    <form action={action} className="form" noValidate>
      <Status state={state} />
      <input type="hidden" name="next" value={next} />
      <Field name="code" label="6-digit code" autoComplete="one-time-code" inputMode="numeric" hint="Open your authenticator app and enter the current code for Raagi." errors={state.errors} autoFocus />
      <button className="btn btn-primary" disabled={pending}>{pending ? 'Checking…' : 'Verify'}</button>
    </form>
  );
}
