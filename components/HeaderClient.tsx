'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useCartCount } from '@/lib/cart-store';
import { useWishlist } from '@/lib/wishlist-store';

export type MenuItem = { href: string; label: string; children?: { href: string; label: string }[] };

const Icon = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false" className="icon">
    <path d={d} />
  </svg>
);
const SEARCH = 'M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15ZM21 21l-5.2-5.2';
const USER = 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM3.5 21c1.2-4 4.4-6 8.5-6s7.3 2 8.5 6';
const HEART = 'M12 20.5s-7.5-4.4-9.2-9.3C1.6 7.6 3.8 4 7.4 4c2 0 3.5 1.1 4.6 2.7C13.1 5.1 14.6 4 16.6 4c3.6 0 5.8 3.6 4.6 7.2-1.7 4.9-9.2 9.3-9.2 9.3Z';
const BAG = 'M5 8h14l-1.1 12.1a1 1 0 0 1-1 .9H7.1a1 1 0 0 1-1-.9L5 8ZM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8';
const CHEVRON = 'M9 5l7 7-7 7';
const ARROW = 'M8 16 16 8M9 8h7v7';

/**
 * Pill-style header. On the home page it floats transparently over the hero and turns
 * solid once you scroll past it. Submenus open on click (never on hover — predictable).
 * Phones/tablets get a full-screen dark menu with "Shop" and "Discover" groups.
 * Escape closes whatever is open and returns focus to the button that opened it.
 */
export function HeaderClient({
  shop,
  discover,
  logo,
  accountLabel,
  accountHref,
  showAdmin,
}: {
  shop: MenuItem[];
  discover: MenuItem[];
  logo: ReactNode;
  accountLabel: string;
  accountHref: string;
  showAdmin: boolean;
}) {
  const pathname = usePathname();
  const count = useCartCount();
  const saved = useWishlist().length;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [openMobileGroup, setOpenMobileGroup] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const isHome = pathname === '/';

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.75);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);

  // Stop the page scrolling behind the full-screen menu.
  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', mobileOpen);
    return () => document.documentElement.classList.remove('menu-open');
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen && !openMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (openMenu) {
        buttonRefs.current[openMenu]?.focus();
        setOpenMenu(null);
      } else {
        setMobileOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (openMenu && navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [mobileOpen, openMenu]);

  const isCurrent = (href: string) => (pathname === href ? 'page' : undefined);
  const inSection = (item: MenuItem) => pathname === item.href || !!item.children?.some((c) => pathname === c.href);
  const overlay = isHome && !scrolled && !mobileOpen;
  // Desktop row stays short: no Contact (it's in the footer), "Journal" instead of the full name.
  const desktopDiscover = discover
    .filter((d) => d.href !== '/contact')
    .map((d) => (d.href === '/blog' ? { ...d, label: 'Journal' } : d));

  return (
    <header className={`site-header${overlay ? ' is-overlay' : ''}${isHome ? ' is-home' : ''}${mobileOpen ? ' is-menu-open' : ''}`}>
      <div className="header-inner">
        <div className="header-left">
          <button
            ref={toggleRef}
            className="pill pill-icon menu-toggle"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileOpen((o) => !o)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" className="icon">
              {mobileOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
          <nav className="main-nav" aria-label="Main" ref={navRef}>
            <ul>
              {[...shop, ...desktopDiscover].map((item) =>
                item.children ? (
                  <li key={item.href} className="has-submenu">
                    <button
                      ref={(el) => {
                        buttonRefs.current[item.href] = el;
                      }}
                      type="button"
                      className={`pill submenu-toggle${inSection(item) ? ' is-section' : ''}`}
                      aria-expanded={openMenu === item.href}
                      aria-controls={`submenu-${item.href}`}
                      onClick={() => setOpenMenu((o) => (o === item.href ? null : item.href))}
                    >
                      {item.label}
                      <span aria-hidden="true" className="caret">▾</span>
                    </button>
                    {openMenu === item.href && (
                      <ul id={`submenu-${item.href}`} className="submenu">
                        {item.children.map((c) => (
                          <li key={c.href}>
                            <Link href={c.href} aria-current={isCurrent(c.href)}>{c.label}</Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ) : (
                  <li key={item.href}>
                    <Link className="pill" href={item.href} aria-current={isCurrent(item.href)}>{item.label}</Link>
                  </li>
                ),
              )}
            </ul>
          </nav>
        </div>
        <Link
          href="/"
          className="logo"
          aria-label="Raagi home"
          onClick={(e) => {
            // Already home: go back to the top instead of doing nothing.
            if (pathname !== '/') return;
            e.preventDefault();
            setMobileOpen(false);
            const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
          }}
        >
          {logo}
        </Link>
        <div className="header-actions">
          {showAdmin && <Link href="/admin" className="pill hide-sm">Admin</Link>}
          <Link href="/shop?focus=search" className="pill pill-icon" aria-label="Search">
            <Icon d={SEARCH} />
          </Link>
          <Link href={accountHref} className="pill pill-icon hide-sm" aria-label={accountLabel}>
            <Icon d={USER} />
          </Link>
          <Link href="/wishlist" className="pill pill-icon icon-count" aria-label={`Wishlist, ${saved} saved`}>
            <Icon d={HEART} />
            {saved > 0 && <span className="count-dot" aria-hidden="true">{saved}</span>}
          </Link>
          <Link href="/cart" className="pill pill-icon icon-count" aria-label={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`}>
            <Icon d={BAG} />
            {count > 0 && <span className="count-dot" aria-hidden="true">{count}</span>}
          </Link>
        </div>
      </div>

      {mobileOpen && (
        <nav id="mobile-menu" className="mobile-menu" aria-label="Main">
          <div className="mm-account">
            <Link href={accountHref} className="pill">
              <Icon d={USER} size={16} />
              {accountLabel === 'Account' ? 'My account' : 'Sign in / Create account'}
            </Link>
            {showAdmin && <Link href="/admin" className="pill">Admin</Link>}
          </div>
          <section aria-labelledby="mm-shop">
            <h2 id="mm-shop" className="mm-title">Shop</h2>
            <p className="mm-sub">Explore the collection</p>
            <ul className="mm-list">
              {shop.map((item) =>
                item.children ? (
                  <li key={item.href}>
                    <button
                      type="button"
                      className="mm-link"
                      aria-expanded={openMobileGroup === item.href}
                      aria-controls={`mm-${item.href}`}
                      onClick={() => setOpenMobileGroup((g) => (g === item.href ? null : item.href))}
                    >
                      {item.label}
                      <span className="mm-chevron"><Icon d={CHEVRON} size={16} /></span>
                    </button>
                    {openMobileGroup === item.href && (
                      <ul id={`mm-${item.href}`} className="mm-sublist">
                        {item.children.map((c) => (
                          <li key={c.href}>
                            <Link href={c.href} aria-current={isCurrent(c.href)}>{c.label}</Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ) : (
                  <li key={item.href}>
                    <Link className="mm-link" href={item.href} aria-current={isCurrent(item.href)}>
                      {item.label}
                      <Icon d={ARROW} size={14} />
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </section>
          <section aria-labelledby="mm-discover">
            <h2 id="mm-discover" className="mm-title">Discover</h2>
            <ul className="mm-list">
              {discover.map((item) => (
                <li key={item.href}>
                  <Link className="mm-link" href={item.href} aria-current={isCurrent(item.href)}>
                    {item.label}
                    <Icon d={ARROW} size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <ul className="mm-extra">
            <li><Link href="/wishlist">Wishlist</Link></li>
            <li><Link href="/track">Track your order</Link></li>
          </ul>
        </nav>
      )}
    </header>
  );
}
