/**
 * Delivery helpers shared by the server (admin, webhook, emails) and the
 * browser (checkout estimate, tracking page). No secrets or DB access here.
 */

export const AU_STATES = [
  { code: 'NSW', name: 'New South Wales' },
  { code: 'VIC', name: 'Victoria' },
  { code: 'QLD', name: 'Queensland' },
  { code: 'WA', name: 'Western Australia' },
  { code: 'SA', name: 'South Australia' },
  { code: 'TAS', name: 'Tasmania' },
  { code: 'ACT', name: 'Australian Capital Territory' },
  { code: 'NT', name: 'Northern Territory' },
] as const;
export const AU_STATE_CODES: string[] = AU_STATES.map((s) => s.code);

/** How long items stay reserved while a shopper is on the payment page.
 *  Stripe's shortest checkout session is 30 minutes, so the hold matches it. */
export const STOCK_HOLD_MINUTES = 30;

export type DeliveryZone = {
  id: string;
  country: string;
  region_code: string;
  label: string;
  days_min: number;
  days_max: number;
  sort_order: number;
  is_active: boolean;
};

export function findZone(zones: Pick<DeliveryZone, 'country' | 'region_code' | 'days_min' | 'days_max' | 'label'>[], country?: string | null, region?: string | null) {
  if (!country || !region) return null;
  const r = region.trim().toUpperCase();
  return zones.find((z) => z.country === country.toUpperCase() && z.region_code === r) ?? null;
}

/** Adds business days (Mon–Fri). Public holidays are not counted — estimates say "estimated". */
export function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) left--;
  }
  // If the start itself falls on a weekend and days = 0, move to Monday.
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1);
  return d;
}

/** ISO date (YYYY-MM-DD) for storing in a `date` column. */
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

/** Today's date in Australia (Sydney), so evening orders don't count as "yesterday" in UTC. */
export function todayInAustralia(now = new Date()): Date {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  return new Date(`${parts}T00:00:00Z`);
}

export function estimateWindow(from: Date, zone: { days_min: number; days_max: number }) {
  return { from: addBusinessDays(from, zone.days_min), to: addBusinessDays(from, zone.days_max) };
}

const DAY = new Intl.DateTimeFormat('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
export function formatDay(d: Date | string) {
  return DAY.format(typeof d === 'string' ? new Date(`${d.slice(0, 10)}T00:00:00Z`) : d);
}
export function formatWindow(from: Date | string | null, to: Date | string | null) {
  if (!from || !to) return null;
  const a = formatDay(from), b = formatDay(to);
  return a === b ? a : `${a} – ${b}`;
}

// ── Couriers ───────────────────────────────────────────────
/** Shippit's public tracking page (shows whichever courier Shippit chose). */
export const shippitTrackingUrl = (n: string) => `https://app.shippit.com/tracking/${encodeURIComponent(n)}`;

export const CARRIERS = [
  { id: 'shippit', name: 'Shippit', url: shippitTrackingUrl },
  { id: 'auspost', name: 'Australia Post', url: (n: string) => `https://auspost.com.au/mypost/track/details/${encodeURIComponent(n)}` },
  { id: 'startrack', name: 'StarTrack', url: (n: string) => `https://auspost.com.au/mypost/track/details/${encodeURIComponent(n)}` },
  { id: 'sendle', name: 'Sendle', url: (n: string) => `https://track.sendle.com/tracking?ref=${encodeURIComponent(n)}` },
  { id: 'aramex', name: 'Aramex', url: (n: string) => `https://www.aramex.com.au/tools/track?l=${encodeURIComponent(n)}` },
  { id: 'couriersplease', name: 'CouriersPlease', url: (n: string) => `https://www.couriersplease.com.au/tools-track/no/${encodeURIComponent(n)}` },
  { id: 'dhl', name: 'DHL', url: (n: string) => `https://www.dhl.com/au-en/home/tracking.html?tracking-id=${encodeURIComponent(n)}` },
  { id: 'other', name: 'Other', url: null },
] as const;
export type CarrierId = (typeof CARRIERS)[number]['id'];
export const carrierName = (id: string | null) => CARRIERS.find((c) => c.id === id)?.name ?? id ?? null;
export function defaultTrackingUrl(carrier: string | null, number: string | null): string | null {
  const c = CARRIERS.find((x) => x.id === carrier);
  return c?.url && number ? c.url(number) : null;
}

// ── Timeline ───────────────────────────────────────────────
export const TIMELINE_STEPS = [
  { key: 'placed', label: 'Order placed' },
  { key: 'paid', label: 'Payment confirmed' },
  { key: 'fulfilled', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'out_for_delivery', label: 'Out for delivery' },
  { key: 'delivered', label: 'Delivered' },
] as const;
const STEP_INDEX: Record<string, number> = Object.fromEntries(TIMELINE_STEPS.map((s, i) => [s.key, i]));

export type OrderEvent = { status: string; note: string | null; created_at: string };

export type TrackingView = {
  orderNumber: number;
  status: string;
  placedAt: string;
  steps: { key: string; label: string; done: boolean; current: boolean; at: string | null }[];
  notes: { at: string; text: string }[];
  estimate: string | null;
  deliveredAt: string | null;
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  items: { name: string; size: string; color: string; quantity: number }[];
  problem: 'checking' | 'cancelled' | 'refunded' | null;
};

type OrderForView = {
  order_number: number;
  status: string;
  created_at: string;
  paid_at: string | null;
  carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  est_delivery_from: string | null;
  est_delivery_to: string | null;
  delivered_at: string | null;
  order_items?: { name: string; size: string; color: string; quantity: number }[];
};

/** Turns an order + its events into what the customer sees. Pure — safe to unit-test. */
export function buildTrackingView(o: OrderForView, events: OrderEvent[]): TrackingView {
  const firstAt = (key: string) => events.filter((e) => e.status === key).map((e) => e.created_at).sort()[0] ?? null;
  const reached = Math.max(
    0,
    o.status === 'needs_attention' ? 0 : STEP_INDEX[o.status] ?? (o.paid_at ? 1 : 0),
    ...events.map((e) => STEP_INDEX[e.status] ?? -1),
  );
  const inactive = ['cancelled', 'refunded', 'pending_payment'].includes(o.status);
  const steps = TIMELINE_STEPS.map((s, i) => ({
    key: s.key,
    label: s.label,
    done: !inactive && i <= reached,
    current: !inactive && i === reached,
    at: s.key === 'placed' ? o.created_at : s.key === 'paid' ? firstAt('paid') ?? (i <= reached ? o.paid_at : null) : s.key === 'delivered' ? o.delivered_at ?? firstAt('delivered') : firstAt(s.key),
  }));
  return {
    orderNumber: o.order_number,
    status: o.status,
    placedAt: o.created_at,
    steps,
    notes: events.filter((e) => e.note).map((e) => ({ at: e.created_at, text: e.note! })),
    estimate: o.status === 'delivered' || inactive ? null : formatWindow(o.est_delivery_from, o.est_delivery_to),
    deliveredAt: o.delivered_at,
    carrier: carrierName(o.carrier),
    trackingNumber: o.tracking_number,
    trackingUrl: o.tracking_url,
    items: o.order_items ?? [],
    problem: o.status === 'needs_attention' ? 'checking' : o.status === 'cancelled' ? 'cancelled' : o.status === 'refunded' ? 'refunded' : null,
  };
}
