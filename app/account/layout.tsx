import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth';
import { SideNav } from '@/components/SideNav';
import { signOut } from '@/app/auth/actions';

export const metadata: Metadata = { title: 'Your account', robots: { index: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await requireUser('/account');
  return (
    <div className="container account-layout">
      <div className="stack">
        <SideNav
          label="Account"
          items={[
            { href: '/account', label: 'Overview' },
            { href: '/account/orders', label: 'Orders' },
            { href: '/account/addresses', label: 'Addresses' },
            { href: '/wishlist', label: 'Wishlist' },
            { href: '/account/security', label: 'Security' },
          ]}
        />
        <form action={signOut}>
          <button className="btn btn-secondary btn-small" type="submit">Sign out</button>
        </form>
      </div>
      <div>{children}</div>
    </div>
  );
}
