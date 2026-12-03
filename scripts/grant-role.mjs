#!/usr/bin/env node
/**
 * Give an EXISTING account a role. Used once to create the first owner.
 * There is no default admin account or password anywhere in this project.
 *
 *   1. Sign up on the site with the owner's own email and a strong password.
 *   2. Confirm the email.
 *   3. Run locally (needs SUPABASE_SERVICE_ROLE_KEY in .env.local):
 *        npm run grant-role -- owner@example.com owner
 *   4. Sign in, go to Account → Security, turn on two-step verification.
 *   5. Admin is then available at /admin. Add further staff from Admin → Team.
 */
import { createClient } from '@supabase/supabase-js';

const [email, role = 'owner'] = process.argv.slice(2);
if (!email || !['customer', 'staff', 'owner'].includes(role)) {
  console.error('Usage: npm run grant-role -- <email> <customer|staff|owner>');
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (e.g. in .env.local).');
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });
const { data: profile, error } = await db.from('profiles').select('id, role').ilike('email', email.trim()).maybeSingle();
if (error) {
  console.error('Lookup failed:', error.message);
  process.exit(1);
}
if (!profile) {
  console.error(`No account found for ${email}. Sign up on the site first, then run this again.`);
  process.exit(1);
}

const { error: upErr } = await db.from('profiles').update({ role }).eq('id', profile.id);
if (upErr) {
  console.error('Update failed:', upErr.message);
  process.exit(1);
}
await db.from('audit_log').insert({
  actor_email: 'cli:grant-role',
  action: 'user.role',
  entity: 'profile',
  entity_id: profile.id,
  details: { email, from: profile.role, to: role },
});
console.log(`${email}: ${profile.role} → ${role}. Next: sign in and enable two-step verification at /account/security.`);
