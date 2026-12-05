import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { stripe } from '@/lib/stripe';
import { releasePendingOrder } from '@/lib/orders';
import { isSameOrigin, clientIp, logError } from '@/lib/security';
import { rateLimit, LIMITS } from '@/lib/rate-limit';

/**
 * Called when a shopper returns from the payment page without paying.
 * Cancels that unpaid order and frees its reserved items straight away,
 * instead of waiting for the 30-minute hold to run out.
 * Only ever affects orders that are still unpaid; the order id (a random
 * UUID known only to the shopper's browser) is the capability.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const rl = await rateLimit(`release:${await clientIp()}`, LIMITS.checkout.limit, LIMITS.checkout.window);
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });

  const parsed = z.object({ orderId: z.uuid() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 422 });

  try {
    await releasePendingOrder(createSupabaseAdmin(), parsed.data.orderId, (id) => stripe().checkout.sessions.expire(id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    logError('checkout release', e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
