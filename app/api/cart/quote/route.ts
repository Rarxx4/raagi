import { NextResponse } from 'next/server';
import { buildQuote, publicQuote, quoteInputSchema } from '@/lib/pricing';
import { isSameOrigin, clientIp, logError } from '@/lib/security';
import { rateLimit, LIMITS } from '@/lib/rate-limit';

/** Returns server-computed prices, stock, discount and shipping for the bag. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const ip = await clientIp();
  const rl = await rateLimit(`quote:${ip}`, LIMITS.quote.limit, LIMITS.quote.window);
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 });

  const body = await req.json().catch(() => null);
  const parsed = quoteInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Your bag could not be read. Try refreshing the page.' }, { status: 400 });

  if (parsed.data.discountCode) {
    const drl = await rateLimit(`discount:${ip}`, LIMITS.discountCheck.limit, LIMITS.discountCheck.window);
    if (!drl.ok) return NextResponse.json({ error: 'Too many discount attempts. Please try again later.' }, { status: 429 });
  }

  try {
    return NextResponse.json(publicQuote(await buildQuote(parsed.data)));
  } catch (e) {
    logError('quote', e);
    return NextResponse.json({ error: 'We could not price your bag right now. Please try again.' }, { status: 500 });
  }
}
