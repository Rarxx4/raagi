'use client';

import Link from 'next/link';

/** Generic, safe error message — no stack traces or internal details are shown. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container section" style={{ maxWidth: 720 }}>
      <h1>Something went wrong</h1>
      <p className="lead" style={{ margin: '12px 0 24px' }}>Sorry — this page didn’t load. Your bag is saved. Orders are only charged once Stripe confirms the payment.</p>
      <p>
        <button className="btn btn-primary" onClick={reset}>Try again</button>{' '}
        <Link href="/" className="link" style={{ marginLeft: 12 }}>Home</Link>
      </p>
    </div>
  );
}
