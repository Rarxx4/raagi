import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth';
import { MfaForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Two-step verification', robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await requireUser('/auth/mfa');
  const { next } = await searchParams;
  const safe = next && next.startsWith('/') && !next.startsWith('//') ? next : '/account';
  return (
    <div className="container" style={{ maxWidth: 560, paddingBottom: 80 }}>
      <header className="page-head"><h1>Two-step verification</h1></header>
      <MfaForm next={safe} />
    </div>
  );
}