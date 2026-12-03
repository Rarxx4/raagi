import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient as createPlainClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { env } from '@/lib/env';

/**
 * Supabase client acting AS the signed-in user (or anon).
 * Row Level Security applies. Use for anything a user does to their own data.
 */
export async function createSupabaseServer() {
  const cookieStore = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component — cookies are refreshed by proxy.ts instead.
        }
      },
    },
  });
}

/**
 * Service-role client. BYPASSES Row Level Security.
 * Only call AFTER the caller's permission has been checked (see lib/auth.ts),
 * or for trusted server-only flows (Stripe webhook, public catalogue reads,
 * validated public form submissions).
 */
export function createSupabaseAdmin() {
  return createPlainClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
