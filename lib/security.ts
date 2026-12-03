import 'server-only';
import { headers } from 'next/headers';
import { env } from '@/lib/env';

/**
 * CSRF defence for JSON route handlers: the request must come from our own origin.
 * (Server Actions already get this check from Next.js. The Stripe webhook is exempt
 * because it is authenticated by its signature instead.)
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    const allowed = new URL(env.siteUrl).origin;
    return origin === allowed;
  } catch {
    return false;
  }
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get('x-real-ip') ||
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

/** Safe, generic error for responses. Details go to server logs only (never card data — we never receive any). */
export function logError(context: string, err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[raagi] ${context}: ${message}`);
}
