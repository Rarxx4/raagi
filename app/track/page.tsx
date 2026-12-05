import type { Metadata } from 'next';
import Link from 'next/link';
import { TrackOrderForm } from '@/components/TrackOrderForm';

export const metadata: Metadata = { title: 'Track your order', robots: { index: false } };

export default function TrackPage() {
  return (
    <div className="container" style={{ paddingBottom: 80, maxWidth: 760 }}>
      <header className="page-head">
        <h1>Track your order</h1>
        <p className="lead">Enter the order number from your confirmation email and the email address you used at checkout.</p>
      </header>
      <TrackOrderForm />
      <p style={{ marginTop: 24 }}>Have an account? <Link className="link" href="/account/orders">See all your orders</Link>.</p>
    </div>
  );
}
