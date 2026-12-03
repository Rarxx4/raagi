'use client';

/* eslint-disable @next/next/no-img-element */
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';

/**
 * TOTP enrolment using Supabase Auth MFA. Runs in the browser with the user's
 * own session (anon key only). The secret is shown once and never stored by Raagi.
 */
function supabase() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}

export function MfaSetup({ enabled, required }: { enabled: boolean; required: boolean }) {
  const router = useRouter();
  const [enroll, setEnroll] = useState<{ factorId: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function start() {
    setError(null);
    setBusy(true);
    const sb = supabase();
    // Clean up any half-finished enrolment first
    const { data: list } = await sb.auth.mfa.listFactors();
    for (const f of list?.all ?? []) if (f.status === 'unverified') await sb.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Raagi ${new Date().toISOString().slice(0, 10)}` });
    setBusy(false);
    if (error || !data) return setError('Could not start setup. Please try again.');
    setEnroll({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!enroll) return;
    if (!/^\d{6}$/.test(code.trim())) return setError('Enter the 6-digit code from your app.');
    setBusy(true);
    const { error } = await supabase().auth.mfa.challengeAndVerify({ factorId: enroll.factorId, code: code.trim() });
    setBusy(false);
    if (error) return setError('That code did not work. Try the newest code in your app.');
    setDone(true);
    setEnroll(null);
    router.refresh();
  }

  if (done || enabled) {
    return (
      <div className="stack">
        <p className="notice notice-success" role="status">Two-step verification is on.</p>
        {required && <p><a className="btn btn-primary" href="/admin">Go to admin</a></p>}
      </div>
    );
  }

  if (!enroll) {
    return (
      <div className="stack">
        {error && <p className="notice notice-error" role="alert">{error}</p>}
        <button className="btn btn-primary" onClick={start} disabled={busy}>{busy ? 'Starting…' : 'Turn on two-step verification'}</button>
      </div>
    );
  }

  return (
    <form onSubmit={verify} className="form" noValidate>
      <ol style={{ paddingLeft: 20, display: 'grid', gap: 8 }}>
        <li>Open your authenticator app and scan this QR code.</li>
        <li>Enter the 6-digit code it shows.</li>
      </ol>
      <img src={enroll.qr} alt="QR code for your authenticator app" width={180} height={180} style={{ background: '#fff', padding: 8, borderRadius: 8 }} />
      <details>
        <summary>Can’t scan? Enter this key instead</summary>
        <p style={{ fontFamily: 'monospace', wordBreak: 'break-all', marginTop: 8 }}>{enroll.secret}</p>
      </details>
      <div className="field">
        <label htmlFor="mfa-code">6-digit code</label>
        <input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} aria-invalid={!!error} aria-describedby={error ? 'mfa-err' : undefined} />
        {error && <p id="mfa-err" className="field-error" role="alert">{error}</p>}
      </div>
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Checking…' : 'Confirm'}</button>
    </form>
  );
}
