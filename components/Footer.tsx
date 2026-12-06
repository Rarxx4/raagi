import Link from 'next/link';
import { getContent } from '@/lib/content';
import { inline } from '@/components/RichText';

export async function Footer() {
  const c = await getContent();
  const socials = [
    { label: 'Instagram', href: c.social_instagram },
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
                <li><Link href="/blog">The Raagi Journal</Link></li>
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
                <li>{inline(c.contact_email)}</li>
                {socials.length > 0 ? (
                  socials.map((s) => (
                    <li key={s.label}>
                      <a href={s.href} rel="noopener noreferrer" target="_blank">{s.label}<span className="visually-hidden"> (opens in new tab)</span></a>
                    </li>
                  ))
                ) : (
                  <li><mark className="placeholder-text">[PLACEHOLDER: add social links in Admin → Content]</mark></li>
                )}
              </ul>
            </div>
          </div>
          <div className="footer-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.png" alt="Raagi" width={160} height={192} />
            <p>Comfort that understands you</p>
          </div>
        </div>
        <p className="footer-bottom">© {new Date().getFullYear()} Raagi · {inline(c.business_name)}</p>
      </div>
    </footer>
  );
}
