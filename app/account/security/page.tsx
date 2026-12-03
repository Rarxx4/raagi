import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { MfaSetup } from '@/components/MfaSetup';

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ mfa?: string }> }) {
  const [user, { mfa }] = await Promise.all([requireUser('/account/security'), searchParams]);
  const isStaff = user.role === 'staff' || user.role === 'owner';

  return (
    <div className="stack">
      <h1>Security</h1>
      {mfa === 'required' && (
        <p className="notice notice-warn" role="alert">Staff and admin accounts must turn on two-step verification before using the admin area.</p>
      )}
      <section className="card stack" aria-labelledby="mfa-title">
        <h2 id="mfa-title" style={{ fontSize: 22 }}>Two-step verification</h2>
        <p>Use an authenticator app (such as 1Password, Google Authenticator or Authy) to add a 6-digit code when you sign in.{isStaff ? ' This is required for your account.' : ' Optional for shoppers.'}</p>
        <MfaSetup enabled={user.hasMfaFactor} required={isStaff} />
      </section>
      <section className="card stack" aria-labelledby="pw-title">
        <h2 id="pw-title" style={{ fontSize: 22 }}>Password</h2>
        <p><Link className="link" href="/auth/reset-password">Change your password</Link></p>
      </section>
    </div>
  );
}
