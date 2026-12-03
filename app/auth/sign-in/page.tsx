import type { Metadata } from 'next';
import { SignInForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const safe = next && next.startsWith('/') && !next.startsWith('//') ? next : '/account';
  return (
    <div className="container" style={{ maxWidth: 560, paddingBottom: 80 }}>
      <header className="page-head"><h1>Sign in</h1></header>
      {error === 'link' && <p className="notice notice-warn" role="status" style={{ marginBottom: 16 }}>That link has expired or was already used. Please sign in, or request a new link.</p>}
      <SignInForm next={safe} />
    </div>
  );
}