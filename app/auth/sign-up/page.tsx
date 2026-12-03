import type { Metadata } from 'next';
import { SignUpForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Create account', robots: { index: false } };

export default function Page() {
  return (
    <div className="container" style={{ maxWidth: 560, paddingBottom: 80 }}>
      <header className="page-head">
        <h1>Create an account</h1>
        <p className="lead">See your orders, save addresses and keep a wishlist. An account is optional — guest checkout always works.</p>
      </header>
      <SignUpForm />
    </div>
  );
}