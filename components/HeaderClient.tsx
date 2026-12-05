'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useCartCount } from '@/lib/cart-store';

export type MenuItem = { href: string; label: string; children?: { href: string; label: string }[] };

/**
 * Header with click-to-open submenus (never on hover — predictable, no surprise popups).
 * Escape closes an open menu and returns focus to its button; clicking elsewhere closes it.
 */
export function HeaderClient({
  menu,
  logo,
  accountLabel,
  accountHref,
  showAdmin,
}: {
  menu: MenuItem[];
  logo: ReactNode;
  accountLabel: string;
  accountHref: string;
  showAdmin: boolean;
}) {
  const pathname = usePathname();
  const count = useCartCount();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
  }, [pathname]);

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
  const inSection = (item: MenuItem) =>
    pathname === item.href || !!item.children?.some((c) => pathname === c.href);

  return (
    <>
      <div className="header-inner">
        <button
          ref={toggleRef}
          className="menu-toggle"
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMobileOpen((o) => !o)}
        >
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">
            {mobileOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
        {logo}
        <nav className="main-nav" aria-label="Main" ref={navRef}>
          <ul>
            {menu.map((item) =>
              item.children ? (
                <li key={item.href} className="has-submenu">
                  <button
                    ref={(el) => {
                      buttonRefs.current[item.href] = el;
                    }}
                    type="button"
                    className={`submenu-toggle${inSection(item) ? ' is-section' : ''}`}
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
                  <Link href={item.href} aria-current={isCurrent(item.href)}>{item.label}</Link>
                </li>
              ),
            )}
          </ul>
        </nav>
        <div className="header-actions">
          <Link href="/shop?focus=search" className="hide-sm">Search</Link>
          {showAdmin && <Link href="/admin" className="hide-sm">Admin</Link>}
          <Link href={accountHref} className="hide-sm">{accountLabel}</Link>
          <Link href="/cart" aria-label={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`}>
            Bag<span className="bag-count" aria-hidden="true">{count}</span>
          </Link>
        </div>
      </div>
      {mobileOpen && (
        <nav id="mobile-menu" className="mobile-menu" aria-label="Main">
          <ul>
            {menu.map((item) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={isCurrent(item.href)}>{item.label}</Link>
                {item.children && (
                  <ul className="mobile-submenu">
                    {item.children.slice(1).map((c) => (
                      <li key={c.href}><Link href={c.href} aria-current={isCurrent(c.href)}>{c.label}</Link></li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
            <li><Link href="/shop?focus=search">Search</Link></li>
            <li><Link href={accountHref}>{accountLabel}</Link></li>
            <li><Link href="/wishlist">Wishlist</Link></li>
            <li><Link href="/track">Track your order</Link></li>
            {showAdmin && <li><Link href="/admin">Admin</Link></li>}
          </ul>
        </nav>
      )}
    </>
  );
}
