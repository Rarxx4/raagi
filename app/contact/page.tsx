import type { Metadata } from 'next';
import { getContent } from '@/lib/content';
import { getSessionUser } from '@/lib/auth';
import { inline } from '@/components/RichText';
import { ContactForm } from '@/components/ContactForm';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Questions about sizing, fabric or an order? Send Raagi a message and we will reply by email.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const [c, user] = await Promise.all([getContent(), getSessionUser()]);
  return (
    <div className="container" style={{ paddingBottom: 80 }}>
      <header className="page-head">
        <h1>Contact us</h1>
        <p className="lead">{inline(c.page_contact_intro)}</p>
      </header>
      <div className="split" style={{ alignItems: 'start' }}>
        <ContactForm defaultName={user?.fullName ?? ''} defaultEmail={user?.email ?? ''} />
        <div className="card stack">
          <h2 style={{ fontSize: 22 }}>Other ways to reach us</h2>
          <dl className="key-facts" style={{ border: 'none', padding: 0 }}>
            <dt>Email</dt><dd>{inline(c.contact_email)}</dd>
            <dt>Phone</dt><dd>{inline(c.contact_phone)}</dd>
            <dt>Hours</dt><dd>{inline(c.business_hours)}</dd>
            <dt>Address</dt><dd>{inline(c.contact_address)}</dd>
          </dl>
        </div>
      </div>
    </div>
  );
}
