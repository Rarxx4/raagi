import 'server-only';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import type { SessionUser } from '@/lib/auth';
import { logError } from '@/lib/security';

/** Append an entry to the audit log for an important admin action. Never include secrets or payment data. */
export async function audit(
  actor: Pick<SessionUser, 'id' | 'email'> | null,
  action: string,
  entity: string,
  entityId?: string | null,
  details?: Record<string, unknown>,
) {
  const { error } = await createSupabaseAdmin().from('audit_log').insert({
    actor_id: actor?.id ?? null,
    actor_email: actor?.email ?? 'system',
    action,
    entity,
    entity_id: entityId ?? null,
    details: details ?? null,
  });
  if (error) logError('audit insert failed', error);
}
