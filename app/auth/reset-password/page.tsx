import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth';
import { ResetPasswordForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false } };

export default async function Page() {
  await requireUser('/auth/reset-password');
  return (
    <div className="container" style={{ maxWidth: 560, paddingBottom: 80 }}>
      <header className="page-head"><h1>Choose a new password</h1></header>
      <ResetPasswordForm />
    </div>
  );
}