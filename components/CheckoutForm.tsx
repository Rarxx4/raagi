'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useCart, cart } from '@/lib/cart-store';
import { useQuote, pendingOrder } from '@/lib/use-quote';
import { CheckoutSteps } from '@/components/CheckoutSteps';
import { OrderSummary } from '@/components/OrderSummary';
import { AU_STATES, estimateWindow, findZone, formatWindow, todayInAustralia, type DeliveryZone } from '@/lib/delivery';

type ZoneLite = Pick<DeliveryZone, 'country' | 'region_code' | 'label' | 'days_min' | 'days_max'>;

export type SavedAddress = {
  id: string;
  label: string | null;
  fullName: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  phone: string;
};

const EMPTY_ADDR = { fullName: '', line1: '', line2: '', city: '', region: '', postalCode: '', country: '', phone: '' };
const countryName = (code: string) => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
};

export function CheckoutForm({
  email: initialEmail,
  signedIn,
  addresses,
  countries,
  regionByCountry,
  zones,
  cancelledOrderId,
}: {
  email: string;
  signedIn: boolean;
  addresses: SavedAddress[];
  countries: string[];
  regionByCountry: Record<string, string>;
  zones: ZoneLite[];
  cancelledOrderId: string | null;
}) {
  const lines = useCart();
  const [discountCode, setDiscountCode] = useState<string | null>(null);
  const [email, setEmail] = useState(initialEmail);
  const [addr, setAddr] = useState(() => {
    const a = addresses[0];
    return a ? { ...a } : { ...EMPTY_ADDR, country: countries.length === 1 ? countries[0] : '' };
  });
  const [savedId, setSavedId] = useState<string>(addresses[0]?.id ?? 'new');
  const [saveAddress, setSaveAddress] = useState(false);
  const [deliveryPreference, setDeliveryPreference] = useState<'safe_place' | 'signature'>('safe_place');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => setDiscountCode(sessionStorage.getItem('raagi.discount.v1')), []);

  // Back from the payment page without paying: free the items reserved for that attempt.
  const [released, setReleased] = useState(!cancelledOrderId);
  useEffect(() => {
    if (!cancelledOrderId) return;
    fetch('/api/checkout/release', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: cancelledOrderId }),
    })
      .catch(() => {})
      .finally(() => {
        if (pendingOrder.get() === cancelledOrderId) pendingOrder.clear();
        setReleased(true);
      });
  }, [cancelledOrderId]);

  // Estimate shipping from the chosen country; the server re-derives it on submit.
  const { quote, error: quoteError } = useQuote(released ? lines : [], discountCode, regionByCountry[addr.country] ?? null);
  const isAU = addr.country === 'AU';
  const zone = findZone(zones, addr.country, addr.region);
  const estimate = zone ? (() => { const w = estimateWindow(todayInAustralia(), zone); return formatWindow(w.from, w.to); })() : null;
  const hasIssues = !!quote && quote.issues.length > 0;

  const field = (name: keyof typeof EMPTY_ADDR) => ({
    id: `addr-${name}`,
    name,
    value: addr[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setAddr((a) => ({ ...a, [name]: e.target.value }));
      setSavedId('new');
    },
    'aria-invalid': !!errors[`address.${name}`],
    'aria-describedby': errors[`address.${name}`] ? `addr-${name}-err` : undefined,
  });
  const err = (name: string) =>
    errors[name] ? <p id={`${name.replace('address.', 'addr-')}-err`} className="field-error">{errors[name]}</p> : null;

  const errorList = useMemo(() => Object.entries(errors), [errors]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    setFormError(null);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lines,
          discountCode,
          email,
          address: addr,
          saveAddress: signedIn && savedId === 'new' && saveAddress,
          deliveryPreference,
          replacesOrderId: pendingOrder.get(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        if (data.orderId) pendingOrder.set(data.orderId);
        window.location.assign(data.url); // Stripe-hosted payment page
        return;
      }
      if (res.status === 409 && data.quote) {
        cart.sync(data.quote.lines.filter((l: { quantity: number }) => l.quantity > 0).map((l: { variantId: string; quantity: number }) => ({ variantId: l.variantId, quantity: l.quantity })));
      }
      setErrors(data.fieldErrors ?? {});
      setFormError(data.error ?? 'Something went wrong. You have not been charged.');
    } catch {
      setFormError('Could not reach the store. Check your connection. You have not been charged.');
    }
    setSubmitting(false);
    requestAnimationFrame(() => errorRef.current?.focus());
  }

  if (lines.length === 0) {
    return (
      <div className="notice" style={{ marginBottom: 80 }}>
        <p>Your bag is empty.</p>
        <p style={{ marginTop: 12 }}><Link href="/shop" className="btn btn-primary">Start shopping</Link></p>
      </div>
    );
  }

  return (
    <>
      <CheckoutSteps current={1} />
      <div className="cart-layout">
        <form onSubmit={submit} className="form" noValidate aria-describedby="checkout-help" style={{ maxWidth: 'none' }}>
          <p id="checkout-help" className="hint">All fields are required unless marked optional.</p>

          <div ref={errorRef} tabIndex={-1} aria-live="assertive">
            {formError && (
              <div className="notice notice-error">
                <p><strong>{formError}</strong></p>
                {errorList.length > 0 && (
                  <ul>{errorList.map(([k, v]) => <li key={k}><a href={`#${k.replace('address.', 'addr-')}`}>{v}</a></li>)}</ul>
                )}
                {hasIssues && <p><Link className="link" href="/cart">Review your bag</Link></p>}
              </div>
            )}
          </div>

          <fieldset className="form" style={{ border: 'none', padding: 0 }}>
            <legend><h2 style={{ fontSize: 22, marginBottom: 8 }}>Contact</h2></legend>
            <div className="field">
              <label htmlFor="email">Email for your receipt</label>
              <input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-err' : undefined} />
              {errors.email && <p id="email-err" className="field-error">{errors.email}</p>}
            </div>
            {!signedIn && (
              <p className="hint">Checking out as a guest. <Link className="link" href="/auth/sign-in?next=/checkout">Sign in</Link> to use saved addresses.</p>
            )}
          </fieldset>

          <fieldset className="form" style={{ border: 'none', padding: 0 }}>
            <legend><h2 style={{ fontSize: 22, marginBottom: 8 }}>Delivery address</h2></legend>

            {addresses.length > 0 && (
              <div className="field">
                <label htmlFor="saved">Saved addresses</label>
                <select
                  id="saved"
                  value={savedId}
                  onChange={(e) => {
                    setSavedId(e.target.value);
                    const a = addresses.find((x) => x.id === e.target.value);
                    setAddr(a ? { ...a } : { ...EMPTY_ADDR });
                  }}
                >
                  {addresses.map((a) => <option key={a.id} value={a.id}>{a.label || a.fullName} — {a.line1}, {a.city}</option>)}
                  <option value="new">Use a new address</option>
                </select>
              </div>
            )}

            <div className="field"><label htmlFor="addr-fullName">Full name</label><input {...field('fullName')} autoComplete="name" />{err('address.fullName')}</div>
            <div className="field"><label htmlFor="addr-line1">Street address</label><input {...field('line1')} autoComplete="address-line1" />{err('address.line1')}</div>
            <div className="field"><label htmlFor="addr-line2">Apartment, suite, etc. (optional)</label><input {...field('line2')} autoComplete="address-line2" /></div>
            <div className="form-row">
              <div className="field"><label htmlFor="addr-city">Town / city</label><input {...field('city')} autoComplete="address-level2" />{err('address.city')}</div>
              {isAU ? (
                <div className="field">
                  <label htmlFor="addr-region">State / territory</label>
                  <select {...field('region')} autoComplete="address-level1">
                    <option value="">Choose…</option>
                    {AU_STATES.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
                  </select>
                  {err('address.region')}
                </div>
              ) : (
                <div className="field"><label htmlFor="addr-region">State / county (optional)</label><input {...field('region')} autoComplete="address-level1" /></div>
              )}
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="addr-postalCode">{isAU ? 'Postcode' : 'Postcode / ZIP'}</label>
                <input {...field('postalCode')} autoComplete="postal-code" inputMode={isAU ? 'numeric' : undefined} maxLength={isAU ? 4 : 20} />
                {err('address.postalCode')}
              </div>
              <div className="field">
                <label htmlFor="addr-country">Country</label>
                <select {...field('country')} autoComplete="country">
                  <option value="">Choose…</option>
                  {countries.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}
                </select>
                {err('address.country')}
              </div>
            </div>
            <div className="field"><label htmlFor="addr-phone">Phone (optional, for delivery questions)</label><input {...field('phone')} type="tel" autoComplete="tel" />{err('address.phone')}</div>
            {signedIn && savedId === 'new' && (
              <label className="checkbox"><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} /><span>Save this address to my account</span></label>
            )}
          </fieldset>

          <fieldset className="field">
            <legend className="label">If you’re not home</legend>
            <label className="checkbox">
              <input type="radio" name="delivery-preference" value="safe_place" checked={deliveryPreference === 'safe_place'} onChange={() => setDeliveryPreference('safe_place')} />
              <span>Leave in a safe place</span>
            </label>
            <label className="checkbox">
              <input type="radio" name="delivery-preference" value="signature" checked={deliveryPreference === 'signature'} onChange={() => setDeliveryPreference('signature')} />
              <span>Signature required <span className="hint">(the courier won’t leave it unattended)</span></span>
            </label>
            {deliveryPreference === 'safe_place' && <p className="hint">Once tracking shows your parcel was delivered to a safe place, it’s your responsibility.</p>}
          </fieldset>

          <div className="notice">
            <p><strong>Next: secure payment.</strong> You will go to Stripe’s payment page to pay. RAAGI never sees or stores your card details.</p>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting || !quote || hasIssues}>
            {submitting ? 'Opening secure payment…' : 'Continue to secure payment'}
          </button>
          <p><Link className="link" href="/cart">← Back to bag</Link></p>
        </form>

        {quoteError && <p className="notice notice-error">{quoteError}</p>}
        {quote && (
          <OrderSummary quote={quote}>
            <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 6, fontSize: 15 }}>
              {quote.lines.map((l) => <li key={l.variantId}>{l.quantity} × {l.name} ({l.size}, {l.color})</li>)}
            </ul>
            {estimate ? (
              <>
                <p><strong>Estimated delivery:</strong> {estimate} <span className="hint">({zone!.label}, business days)</span></p>
                <p className="hint">Regional and remote areas may take a few extra days.</p>
              </>
            ) : (
              isAU && <p className="hint">Choose your state to see an estimated delivery date.</p>
            )}
            <p className="hint">Shipping shown is an estimate; it is confirmed from your delivery address when you continue.</p>
            <p className="hint">Outside Australia? <Link className="link" href="/contact">Message us</Link> and we’ll quote shipping to your country.</p>
            {hasIssues && <p className="notice notice-warn">Some items changed. <Link className="link" href="/cart">Review your bag</Link> before paying.</p>}
          </OrderSummary>
        )}
      </div>
    </>
  );
}
