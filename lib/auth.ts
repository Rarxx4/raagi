import 'server-only';
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServer, createSupabaseAdmin } from '@/lib/supabase/server';

export type Role = 'customer' | 'staff' | 'owner';

/**
 * Permission map — the single place that decides who may do what in admin.
 * Edit here if Raagi wants to give staff more or less access.
 */
export const PERMISSIONS = {
  'products:write': ['staff', 'owner'],
  'inventory:write': ['staff', 'owner'],
  'orders:read': ['staff', 'owner'],
  'orders:write': ['staff', 'owner'],
  'support:write': ['staff', 'owner'],
  'blog:write': ['staff', 'owner'],
  'content:write': ['owner'],
  'discounts:write': ['owner'],
  'users:roles': ['owner'],
  'audit:read': ['owner'],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | null | undefined, permission: Permission): boolean {
  return !!role && (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

export type SessionUser = {
  id: string;
  email: string;
  fullName: string | null;
  role: Role;
  /** Authenticator Assurance Level: aal2 = signed in with an MFA factor this session */
  aal: 'aal1' | 'aal2';
  hasMfaFactor: boolean;
};

/** Current user, verified with Supabase Auth (not just a cookie decode). Cached per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  // Role is read with the service client so a user can never spoof it.
  const admin = createSupabaseAdmin();
  const { data: profile } = await admin
    .from('profiles')
    .select('full_name, role')
    .eq('id', data.user.id)
    .maybeSingle();

  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const factors = data.user.factors ?? [];

  return {
    id: data.user.id,
    email: data.user.email ?? '',
    fullName: profile?.full_name ?? null,
    role: (profile?.role as Role) ?? 'customer',
    aal: aalData?.currentLevel === 'aal2' ? 'aal2' : 'aal1',
    hasMfaFactor: factors.some((f) => f.status === 'verified'),
  };
});

/** For customer pages: must be signed in. */
export async function requireUser(next = '/account'): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/auth/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

/**
 * For every admin page AND every admin server action.
 * - Non-staff (including signed-out visitors) get a 404, so admin is not discoverable.
 * - Staff/owner must have MFA enrolled and verified in this session (aal2).
 */
export async function requireStaff(permission?: Permission): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || (user.role !== 'staff' && user.role !== 'owner')) notFound();
  if (!user.hasMfaFactor) redirect('/account/security?mfa=required');
  if (user.aal !== 'aal2') redirect('/auth/mfa?next=/admin');
  if (permission && !can(user.role, permission)) notFound();
  return user;
}
