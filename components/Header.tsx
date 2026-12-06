import Link from 'next/link';
import { categoryTree, getCategories } from '@/lib/catalog';
import { getSessionUser } from '@/lib/auth';
import { HeaderClient, type MenuItem } from '@/components/HeaderClient';

export async function Header() {
  const [categories, user] = await Promise.all([getCategories().catch(() => []), getSessionUser().catch(() => null)]);

  // "Shop" is built from Admin → Categories, so renaming, adding or hiding categories updates it.
  const shop: MenuItem[] = categoryTree(categories).map((c) => ({
    href: `/shop/${c.slug}`,
    label: c.name,
    children: c.children.length
      ? [{ href: `/shop/${c.slug}`, label: `All ${c.name.toLowerCase()}` }, ...c.children.map((s) => ({ href: `/shop/${s.slug}`, label: s.name }))]
      : undefined,
  }));
  if (!shop.length) shop.push({ href: '/shop', label: 'Shop all' });

  const discover: MenuItem[] = [
    { href: '/about', label: 'Our Story' },
    { href: '/blog', label: 'The Raagi Journal' },
    { href: '/contact', label: 'Contact' },
  ];
  const isStaff = user?.role === 'staff' || user?.role === 'owner';

  return (
    <HeaderClient
      shop={shop}
      discover={discover}
      accountLabel={user ? 'Account' : 'Sign in'}
      accountHref={user ? '/account' : '/auth/sign-in'}
      showAdmin={isStaff}
      logo={
        <Link href="/" className="logo" aria-label="Raagi home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo.png" alt="Raagi" width={120} height={48} />
        </Link>
      }
    />
  );
}
