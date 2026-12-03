import type { Metadata } from 'next';
import { getSessionUser } from '@/lib/auth';
import { UnsubscribeForm } from '@/components/UnsubscribeForm';

export const metadata: Metadata = { title: 'Unsubscribe', robots: { index: false } };

/**
 * Unsubscribe path. Emails should link to /newsletter/unsubscribe?token=<unsubscribe_token>.
 * The shopper confirms with one button (no login needed with a token).
 */
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const [{ token }, user] = await Promise.all([searchParams, getSessionUser()]);
  return (
    <div className="container" style={{ paddingBottom: 80, maxWidth: 720 }}>
      <header className="page-head">
        <h1>Unsubscribe from emails</h1>
        <p className="lead">Stop receiving Raagi marketing emails. Order emails (receipts, delivery updates) are not affected.</p>
      </header>
      <UnsubscribeForm token={token && /^[a-f0-9]{48}$/.test(token) ? token : ''} signedInEmail={user?.email ?? ''} />
    </div>
  );
}
