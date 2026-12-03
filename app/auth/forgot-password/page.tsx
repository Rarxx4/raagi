import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Reset password', robots: { index: false } };

export default function Page() {
  return (
    <div className="container" style={{ maxWidth: 560, paddingBottom: 80 }}>
      <header className="page-head"><h1>Reset your password</h1><p className="lead">We will email you a link to choose a new password.</p></header>
      <ForgotPasswordForm />
    </div>
  );
}