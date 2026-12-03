import type { Metadata } from 'next';
import { Suspense } from 'react';
import { requireStaff, can } from '@/lib/auth';
import { SideNav } from '@/components/SideNav';
import { Flash } from '@/components/Flash';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** Non-staff get a 404 (admin is not discoverable). Staff must have MFA verified this session. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  const items = [
    { href: '/admin', label: 'Dashboard' },
    { href: '/admin/orders', label: 'Orders' },
    { href: '/admin/products', label: 'Products' },
    { href: '/admin/inventory', label: 'Inventory' },
    { href: '/admin/categories', label: 'Categories' },
    { href: '/admin/blog', label: 'Blog' },
    { href: '/admin/support', label: 'Support' },
    ...(can(user.role, 'discounts:write') ? [{ href: '/admin/discounts', label: 'Discounts' }] : []),
    ...(can(user.role, 'content:write') ? [{ href: '/admin/content', label: 'Content' }, { href: '/admin/shipping', label: 'Shipping' }] : []),
    ...(can(user.role, 'users:roles') ? [{ href: '/admin/team', label: 'Team' }, { href: '/admin/newsletter', label: 'Newsletter' }] : []),
    ...(can(user.role, 'audit:read') ? [{ href: '/admin/audit', label: 'Audit log' }] : []),
  ];
  return (
    <>
      <div className="admin-banner">Admin · signed in as {user.email} ({user.role})</div>
      <div className="container admin-layout">
        <SideNav label="Admin" items={items} />
        <div>
          <Suspense><Flash /></Suspense>
          {children}
        </div>
      </div>
    </>
  );
}
