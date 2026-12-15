import Link from 'next/link';
import { getContent } from '@/lib/content';
import { inline } from '@/components/RichText';

export async function Footer() {
  const c = await getContent();
  const socials = [
    { label: 'Instagram', href: c.social_instagram },
    { label: 'Facebook', href: c.social_facebook },
    { label: 'Pinterest', href: c.social_pinterest },
    { label: 'TikTok', href: c.social_tiktok },
  ].filter((s) => /^https:\/\//.test(s.href));

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-card">
          <div className="footer-grid">
            <nav aria-labelledby="f-shop">
              <h2 id="f-shop">Shop</h2>
              <ul>
                <li><Link href="/shop">Shop all</Link></li>
                <li><Link href="/shop/new-arrivals">New arrivals</Link></li>
                <li><Link href="/shop/sale">Sale</Link></li>
                <li><Link href="/wishlist">Wishlist</Link></li>
              </ul>
            </nav>
            <nav aria-labelledby="f-about">
              <h2 id="f-about">About</h2>
              <ul>
                <li><Link href="/about">Our story</Link></li>
                <li><Link href="/materials">Materials</Link></li>
                <li><Link href="/blog">The RAAGI Journal</Link></li>
                <li><Link href="/faq">FAQ</Link></li>
                <li><Link href="/contact">Contact</Link></li>
              </ul>
            </nav>
            <nav aria-labelledby="f-help">
              <h2 id="f-help">Help &amp; policies</h2>
              <ul>
                <li><Link href="/track">Track your order</Link></li>
                <li><Link href="/shipping-returns">Shipping &amp; returns</Link></li>
                <li><Link href="/store-policy">Store policy</Link></li>
                <li><Link href="/privacy">Privacy policy</Link></li>
                <li><Link href="/terms">Terms</Link></li>
                <li><Link href="/newsletter/unsubscribe">Unsubscribe</Link></li>
              </ul>
            </nav>
            <div aria-labelledby="f-contact" role="group">
              <h2 id="f-contact">Connect with us</h2>
              <ul>
                <li>{/@/.test(c.contact_email) ? <a href={`mailto:${c.contact_email}`}>{c.contact_email}</a> : inline(c.contact_email)}</li>
                {c.contact_phone && <li><a href={`tel:+${c.contact_phone.replace(/\D/g, '').replace(/^0/, '61')}`}>{c.contact_phone}</a></li>}
                {/^\d{8,15}$/.test(c.contact_whatsapp) && (
                  <li><a href={`https://wa.me/${c.contact_whatsapp}`} rel="noopener noreferrer" target="_blank">WhatsApp<span className="visually-hidden"> (opens in new tab)</span></a></li>
                )}
                {socials.length > 0 ? (
                  socials.map((s) => (
                    <li key={s.label}>
                      <a href={s.href} rel="noopener noreferrer" target="_blank">{s.label}<span className="visually-hidden"> (opens in new tab)</span></a>
                    </li>
                  ))
                ) : (
                  <li><mark className="placeholder-text">[PLACEHOLDER: add Instagram and Facebook links in Admin → Content]</mark></li>
                )}
                {c.business_hours && <li>{c.business_hours}</li>}
              </ul>
            </div>
          </div>
          <div className="footer-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.png" alt="RAAGI" width={160} height={192} />
            <p>Comfort that understands you</p>
          </div>
        </div>
        <p className="footer-bottom">
          © {new Date().getFullYear()} {inline(c.business_name)}
          {c.business_abn && <> · ABN {c.business_abn}</>}
          {c.contact_address && <> · {inline(c.contact_address)}</>}
        </p>
      </div>
    </footer>
  );
}
