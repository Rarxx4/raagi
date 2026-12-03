'use server';

import { z } from 'zod';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { getSessionUser } from '@/lib/auth';
import { getContent } from '@/lib/content';
import { rateLimit, LIMITS } from '@/lib/rate-limit';
import { clientIp, logError } from '@/lib/security';

export type FormState = {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
};

const fieldErrors = (e: z.ZodError) =>
  Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message]));

// ── Newsletter ─────────────────────────────────────────────
const newsletterSchema = z.object({
  email: z.email('Enter a valid email address, like name@example.com.').max(254),
  consent: z.literal('yes', { error: 'Please tick the box to confirm you want our emails.' }),
  source: z.string().max(40).optional(),
});

export async function subscribeNewsletter(_: FormState, form: FormData): Promise<FormState> {
  const parsed = newsletterSchema.safeParse({
    email: String(form.get('email') ?? '').trim().toLowerCase(),
    consent: form.get('consent') ?? undefined,
    source: String(form.get('source') ?? 'site'),
  });
  if (!parsed.success) return { ok: false, message: 'Please check the form.', errors: fieldErrors(parsed.error) };

  const rl = await rateLimit(`newsletter:${await clientIp()}`, LIMITS.newsletter.limit, LIMITS.newsletter.window);
  if (!rl.ok) return { ok: false, message: 'Too many attempts. Please try again later.' };

  const { newsletter_consent_text } = await getContent();
  const { error } = await createSupabaseAdmin()
    .from('newsletter_subscribers')
    .upsert(
      {
        email: parsed.data.email,
        consent_text: newsletter_consent_text,
        consented_at: new Date().toISOString(),
        source: parsed.data.source,
        unsubscribed_at: null,
      },
      { onConflict: 'email' },
    );
  if (error) {
    logError('newsletter subscribe', error);
    return { ok: false, message: 'Something went wrong on our side. Please try again in a few minutes.' };
  }
  // Same message whether or not the address already existed (does not reveal who is subscribed).
  return { ok: true, message: 'Thank you — you are subscribed. Every email has an unsubscribe link.' };
}

export async function unsubscribeNewsletter(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get('token') ?? '');
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const db = createSupabaseAdmin();

  if (/^[a-f0-9]{48}$/.test(token)) {
    await db.from('newsletter_subscribers').update({ unsubscribed_at: new Date().toISOString() }).eq('unsubscribe_token', token);
    return { ok: true, message: 'You have been unsubscribed. You will not receive marketing emails from us.' };
  }

  // Without a token: only a signed-in user may unsubscribe their own address.
  const user = await getSessionUser();
  if (user && email && email === user.email.toLowerCase()) {
    await db.from('newsletter_subscribers').update({ unsubscribed_at: new Date().toISOString() }).eq('email', email);
    return { ok: true, message: 'You have been unsubscribed.' };
  }
  return {
    ok: false,
    message: 'Please use the unsubscribe link at the bottom of any Raagi email, or sign in to manage your email preferences.',
  };
}

// ── Contact / support ──────────────────────────────────────
const contactSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(100),
  email: z.email('Enter a valid email address.').max(254),
  subject: z.string().trim().min(1, 'Choose a topic.').max(120),
  orderNumber: z
    .string()
    .trim()
    .max(12)
    .regex(/^\d*$/, 'Order number should be digits only.')
    .optional(),
  message: z.string().trim().min(10, 'Please write at least a short sentence (10+ characters).').max(4000),
  website: z.string().max(0).optional(), // honeypot: real people leave it empty
});

export async function submitContact(_: FormState, form: FormData): Promise<FormState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: 'Please check the highlighted fields.', errors: fieldErrors(parsed.error) };

  const rl = await rateLimit(`contact:${await clientIp()}`, LIMITS.contact.limit, LIMITS.contact.window);
  if (!rl.ok) return { ok: false, message: 'Too many messages sent. Please try again later.' };

  const user = await getSessionUser();
  const { error } = await createSupabaseAdmin().from('support_tickets').insert({
    user_id: user?.id ?? null,
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
    subject: parsed.data.subject,
    order_number: parsed.data.orderNumber ? Number(parsed.data.orderNumber) : null,
    message: parsed.data.message,
  });
  if (error) {
    logError('contact submit', error);
    return { ok: false, message: 'Your message could not be sent. Please try again shortly.' };
  }
  return { ok: true, message: 'Thanks — your message has been sent. We will reply by email.' };
}
