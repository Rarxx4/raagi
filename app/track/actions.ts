'use server';

import { z } from 'zod';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { buildTrackingView, type OrderEvent, type TrackingView } from '@/lib/delivery';
import { rateLimit, LIMITS } from '@/lib/rate-limit';
import { clientIp, logError } from '@/lib/security';

export type TrackState = { error?: string; view?: TrackingView };

const schema = z.object({
  orderNumber: z
    .string()
    .trim()
    .regex(/^#?\d{1,12}$/)
    .transform((s) => Number(s.replace(/^#/, ''))),
  email: z.email().max(254).transform((s) => s.toLowerCase()),
});

/**
 * Guest order tracking: needs BOTH the order number and the email used at
 * checkout. Rate-limited, and the same vague message is shown whether the
 * order doesn't exist or the email doesn't match (no guessing which).
 */
export async function lookupOrder(_prev: TrackState, form: FormData): Promise<TrackState> {
  const rl = await rateLimit(`track:${await clientIp()}`, LIMITS.trackOrder.limit, LIMITS.trackOrder.window);
  if (!rl.ok) return { error: 'Too many attempts. Please wait 15 minutes and try again.' };

  const parsed = schema.safeParse({ orderNumber: form.get('orderNumber'), email: form.get('email') });
  if (!parsed.success) return { error: 'Enter your order number (for example 1042) and the email you used at checkout.' };

  const notFound = { error: 'We couldn’t find an order with those details. Check the order number and email in your confirmation email.' };
  try {
    const db = createSupabaseAdmin();
    const { data: o } = await db
      .from('orders')
      .select('id, order_number, email, status, created_at, paid_at, carrier, tracking_number, tracking_url, est_delivery_from, est_delivery_to, delivered_at, order_items(name, size, color, quantity)')
      .eq('order_number', parsed.data.orderNumber)
      .maybeSingle();
    if (!o || (o.email ?? '').toLowerCase() !== parsed.data.email || o.status === 'pending_payment') return notFound;
    const { data: events } = await db.from('order_events').select('status, note, created_at').eq('order_id', o.id).order('created_at');
    return { view: buildTrackingView(o, (events as OrderEvent[]) ?? []) };
  } catch (e) {
    logError('track order', e);
    return { error: 'Something went wrong. Please try again in a moment.' };
  }
}
