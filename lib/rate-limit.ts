import 'server-only';

/**
 * Fixed-window rate limiter.
 * - With UPSTASH_REDIS_REST_URL/TOKEN set: shared across all serverless instances (use in production).
 * - Without: per-instance memory (fine for local dev; weak on Vercel because instances don't share memory).
 */
type Result = { ok: boolean; retryAfterSeconds: number };

const memory = new Map<string, { count: number; resetAt: number }>();
let warned = false;

export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<Result> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const bucket = `rl:${key}:${Math.floor(Date.now() / 1000 / windowSeconds)}`;

  if (url && token) {
    try {
      const res = await fetch(`${url}/pipeline`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify([
          ['INCR', bucket],
          ['EXPIRE', bucket, String(windowSeconds)],
        ]),
        cache: 'no-store',
      });
      const data = (await res.json()) as Array<{ result: number }>;
      const count = Number(data?.[0]?.result ?? 0);
      return { ok: count <= limit, retryAfterSeconds: windowSeconds };
    } catch {
      // Fall through to memory limiter rather than failing open completely.
    }
  } else if (!warned && process.env.NODE_ENV === 'production') {
    warned = true;
    console.warn('[raagi] UPSTASH_REDIS_REST_URL not set — using per-instance in-memory rate limits.');
  }

  const now = Date.now();
  const entry = memory.get(bucket);
  if (!entry || entry.resetAt < now) {
    memory.set(bucket, { count: 1, resetAt: now + windowSeconds * 1000 });
    if (memory.size > 5000) {
      for (const [k, v] of memory) if (v.resetAt < now) memory.delete(k);
    }
    return { ok: true, retryAfterSeconds: 0 };
  }
  entry.count += 1;
  return { ok: entry.count <= limit, retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000) };
}

/** Preset limits for sensitive endpoints (per IP unless noted). */
export const LIMITS = {
  signIn: { limit: 5, window: 15 * 60 },
  signUp: { limit: 5, window: 60 * 60 },
  passwordReset: { limit: 3, window: 60 * 60 },
  mfaVerify: { limit: 6, window: 15 * 60 },
  checkout: { limit: 10, window: 10 * 60 },
  quote: { limit: 60, window: 60 },
  discountCheck: { limit: 15, window: 10 * 60 },
  contact: { limit: 5, window: 60 * 60 },
  newsletter: { limit: 5, window: 60 * 60 },
  trackOrder: { limit: 10, window: 15 * 60 },
} as const;
