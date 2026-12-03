'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createSupabaseServer } from '@/lib/supabase/server';
import { rateLimit, LIMITS } from '@/lib/rate-limit';
import { clientIp, logError } from '@/lib/security';
import { env } from '@/lib/env';
import type { FormState } from '@/app/actions/public';

/** Only allow same-site relative redirects (prevents open-redirects). */
function safeNext(next: FormDataEntryValue | null, fallback = '/account'): string {
  const n = typeof next === 'string' ? next : '';
  return n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/\\') ? n : fallback;
}

const emailSchema = z.email('Enter a valid email address.').max(254);
const passwordSchema = z
  .string()
  .min(10, 'Use at least 10 characters.')
  .max(128, 'Use 128 characters or fewer.');

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const password = String(form.get('password') ?? '');
  const next = safeNext(form.get('next'));
  if (!emailSchema.safeParse(email).success || !password) {
    const errors: Record<string, string> = {};
    if (!emailSchema.safeParse(email).success) errors.email = 'Enter a valid email address.';
    if (!password) errors.password = 'Enter your password.';
    return { ok: false, message: 'Enter your email and password.', errors };
  }

  const ip = await clientIp();
  const [byIp, byEmail] = await Promise.all([
    rateLimit(`signin:ip:${ip}`, LIMITS.signIn.limit * 3, LIMITS.signIn.window),
    rateLimit(`signin:email:${email}`, LIMITS.signIn.limit, LIMITS.signIn.window),
  ]);
  if (!byIp.ok || !byEmail.ok) {
    return { ok: false, message: 'Too many sign-in attempts. Please wait 15 minutes, or reset your password.' };
  }

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // Same message for unknown email and wrong password.
    return { ok: false, message: 'Email or password is incorrect. If you have not confirmed your email yet, check your inbox.' };
  }

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
    redirect(`/auth/mfa?next=${encodeURIComponent(next)}`);
  }
  redirect(next);
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({
      fullName: z.string().trim().min(1, 'Enter your name.').max(100),
      email: emailSchema,
      password: passwordSchema,
    })
    .safeParse({
      fullName: form.get('fullName'),
      email: String(form.get('email') ?? '').trim().toLowerCase(),
      password: form.get('password'),
    });
  if (!parsed.success) {
    return { ok: false, message: 'Please check the highlighted fields.', errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }

  const rl = await rateLimit(`signup:${await clientIp()}`, LIMITS.signUp.limit, LIMITS.signUp.window);
  if (!rl.ok) return { ok: false, message: 'Too many attempts. Please try again later.' };

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { emailRedirectTo: `${env.siteUrl}/auth/callback?next=/account`, data: { full_name: parsed.data.fullName } },
  });
  if (error && !/registered/i.test(error.message)) {
    logError('signup', error);
    return { ok: false, message: error.message.includes('Password') ? error.message : 'We could not create your account. Please try again.' };
  }
  if (data.user && data.session) {
    // Email confirmation is disabled in Supabase → already signed in.
    redirect('/account');
  }
  return { ok: true, message: 'Check your email for a link to confirm your account. The link expires after a short time.' };
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  if (!emailSchema.safeParse(email).success) return { ok: false, message: 'Enter a valid email address.', errors: { email: 'Enter a valid email address.' } };
  const rl = await rateLimit(`reset:${await clientIp()}`, LIMITS.passwordReset.limit, LIMITS.passwordReset.window);
  if (!rl.ok) return { ok: false, message: 'Too many attempts. Please try again later.' };

  const supabase = await createSupabaseServer();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${env.siteUrl}/auth/callback?next=/auth/reset-password` });
  // Same answer whether or not the account exists.
  return { ok: true, message: 'If an account exists for that email, we have sent a reset link.' };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const parsed = passwordSchema.safeParse(form.get('password'));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, errors: { password: parsed.error.issues[0].message } };
  if (form.get('password') !== form.get('confirm')) return { ok: false, message: 'The passwords do not match.', errors: { confirm: 'The passwords do not match.' } };

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) return { ok: false, message: 'Your reset link may have expired. Request a new one.' };
  return { ok: true, message: 'Your password has been updated.' };
}

export async function verifyMfa(_: FormState, form: FormData): Promise<FormState> {
  const code = String(form.get('code') ?? '').replace(/\s/g, '');
  const next = safeNext(form.get('next'));
  if (!/^\d{6}$/.test(code)) return { ok: false, message: 'Enter the 6-digit code from your authenticator app.', errors: { code: 'Enter 6 digits.' } };

  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect('/auth/sign-in');

  const rl = await rateLimit(`mfa:${auth.user.id}`, LIMITS.mfaVerify.limit, LIMITS.mfaVerify.window);
  if (!rl.ok) return { ok: false, message: 'Too many attempts. Please wait 15 minutes.' };

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp.find((f) => f.status === 'verified');
  if (!factor) redirect('/account/security');

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) return { ok: false, message: 'That code did not work. Codes change every 30 seconds — try the newest one.', errors: { code: 'Code not accepted.' } };
  redirect(next);
}

export async function signOut() {
  const supabase = await createSupabaseServer();
  await supabase.auth.signOut();
  redirect('/');
}
