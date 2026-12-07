import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { logError } from '@/lib/security';
import { syncFromShippit } from '@/lib/shippit';

/**
 * Shippit status webhook. Give Shippit this URL (Settings → Webhooks):
 *   https://YOUR-SITE/api/shippit/webhook?token=SHIPPIT_WEBHOOK_SECRET
 *
 * Shippit does not sign webhooks, so:
 *   1. the secret token must match, and
 *   2. the message is only a hint — the real state is read from Shippit's API
 *      (syncFromShippit) before anything changes. A forged message can't move an order.
 */
export const dynamic = 'force-dynamic';

function tokenOk(req: Request): boolean {
  const secret = process.env.SHIPPIT_WEBHOOK_SECRET;
  if (!secret || secret.length < 24) return false;
  const given = new URL(req.url).searchParams.get('token') ?? req.headers.get('x-raagi-token') ?? '';
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!tokenOk(req)) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });

  const raw = await req.text();
  if (raw.length > 100_000) return NextResponse.json({ error: 'Too large' }, { status: 413 });
  let tn: unknown;
  try {
    tn = (JSON.parse(raw) as { tracking_number?: unknown })?.tracking_number;
  } catch {
    return NextResponse.json({ error: 'Bad JSON' }, { status: 400 });
  }
  if (typeof tn !== 'string' || !/^[A-Za-z0-9-]{4,60}$/.test(tn)) return NextResponse.json({ ok: true, ignored: true });

  const db = createSupabaseAdmin();
  const { data: o } = await db.from('orders').select('id').eq('shippit_tracking_number', tn).maybeSingle();
  if (!o) return NextResponse.json({ ok: true, ignored: true }); // not ours (or a test from Shippit)

  try {
    const r = await syncFromShippit(db, o.id);
    // If Shippit's API couldn't be read, answer with an error so Shippit retries later.
    if (!r.ok) return NextResponse.json({ error: 'Could not confirm with Shippit' }, { status: 502 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    logError('shippit webhook', e);
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 });
  }
}

// Shippit (and people) sometimes check the URL with GET; say nothing useful.
export function GET() {
  return NextResponse.json({ ok: true });
}
