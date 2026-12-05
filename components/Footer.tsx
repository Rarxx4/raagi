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
        <div className="footer-grid">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.png" alt="Raagi" width={140} height={56} style={{ height: 56, width: 'auto' }} />
            <p style={{ marginTop: 12, color: 'var(--text-soft)' }}>Comfort that understands you.</p>
            <p style={{ marginTop: 8, color: 'var(--text-soft)', fontSize: 15 }}>{inline(c.contact_email)}</p>
          </div>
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
              <li><Link href="/blog">Blog</Link></li>
              <li><Link href="/faq">FAQ</Link></li>
              <li><Link href="/contact">Contact</Link></li>
            </ul>
          </nav>
          <nav aria-labelledby="f-help">
            <h2 id="f-help">Policies</h2>
            <ul>
              <li><Link href="/track">Track your order</Link></li>
              <li><Link href="/shipping-returns">Shipping &amp; returns</Link></li>
              <li><Link href="/store-policy">Store policy</Link></li>
              <li><Link href="/privacy">Privacy policy</Link></li>
              <li><Link href="/terms">Terms</Link></li>
              <li><Link href="/newsletter/unsubscribe">Unsubscribe</Link></li>
            </ul>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Raagi. {inline(c.business_name)}</span>
          {socials.length > 0 ? (
            <ul style={{ display: 'flex', gap: 16, listStyle: 'none', padding: 0 }}>
              {socials.map((s) => (
                <li key={s.label}><a href={s.href} rel="noopener noreferrer" target="_blank">{s.label}<span className="visually-hidden"> (opens in new tab)</span></a></li>
              ))}
            </ul>
          ) : (
            <span><mark className="placeholder-text">[PLACEHOLDER: add social links in Admin → Content]</mark></span>
          )}
        </div>
      </div>
    </footer>
  );
}
