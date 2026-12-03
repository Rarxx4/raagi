'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function SideNav({ label, items }: { label: string; items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="side-nav" aria-label={label}>
      <ul>
        {items.map((i) => {
          const active = i.href === path || (i.href !== items[0].href && path.startsWith(i.href + '/'));
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={active ? 'page' : undefined}>{i.label}</Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
