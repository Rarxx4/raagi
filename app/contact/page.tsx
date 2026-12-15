import type { Metadata } from 'next';
import { getContent } from '@/lib/content';
import { getSessionUser } from '@/lib/auth';
import { inline } from '@/components/RichText';
import { ContactForm } from '@/components/ContactForm';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Questions about sizing, fabric or an order? Message RAAGI and we’ll reply within 1 business day.',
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
            {c.contact_phone && (<><dt>Phone</dt><dd><a className="link" href={`tel:+${c.contact_phone.replace(/\D/g, '').replace(/^0/, '61')}`}>{c.contact_phone}</a></dd></>)}
            {/^\d{8,15}$/.test(c.contact_whatsapp) && (<><dt>WhatsApp</dt><dd><a className="link" href={`https://wa.me/${c.contact_whatsapp}`} rel="noopener noreferrer" target="_blank">Message us on WhatsApp<span className="visually-hidden"> (opens in new tab)</span></a></dd></>)}
            <dt>Hours</dt><dd>{inline(c.business_hours)}</dd>
            <dt>Address</dt><dd>{inline(c.contact_address)}</dd>
            {c.business_abn && (<><dt>ABN</dt><dd>{c.business_abn}</dd></>)}
          </dl>
        </div>
      </div>
    </div>
  );
}
