'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { cart, useCart } from '@/lib/cart-store';
import { useQuote } from '@/lib/use-quote';
import { formatMoney } from '@/lib/money';
import { CheckoutSteps } from '@/components/CheckoutSteps';
import { OrderSummary } from '@/components/OrderSummary';
import { ProductImage } from '@/components/ProductImage';

const DISCOUNT_KEY = 'raagi.discount.v1';
const REGION_KEY = 'raagi.region.v1';

export function CartView({ rates }: { rates: { region: string; label: string }[] }) {
  const lines = useCart();
  const [discountInput, setDiscountInput] = useState('');
  const [discountCode, setDiscountCode] = useState<string | null>(null);
  const [region, setRegion] = useState<string | null>(null);
  const { quote, error, loading } = useQuote(lines, discountCode, region);

  useEffect(() => {
    setDiscountCode(sessionStorage.getItem(DISCOUNT_KEY));
    setRegion(localStorage.getItem(REGION_KEY) ?? rates[0]?.region ?? null);
  }, [rates]);

  // Notices stay visible until dismissed, even after the bag has been corrected.
  const [notices, setNotices] = useState<string[]>([]);
  useEffect(() => {
    if (quote?.issues.length) setNotices((prev) => [...new Set([...prev, ...quote.issues])]);
  }, [quote]);

  // Keep the stored bag in line with what the server says is available.
  // Out-of-stock lines stay (shown with a message) until the shopper removes them.
  useEffect(() => {
    if (!quote) return;
    const corrected = quote.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity > 0 ? l.quantity : l.requestedQuantity }));
    const changed =
      corrected.length !== lines.length || corrected.some((c) => lines.find((l) => l.variantId === c.variantId)?.quantity !== c.quantity);
    if (changed && quote.lines.every((l) => lines.some((x) => x.variantId === l.variantId))) cart.sync(corrected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quote]);

  function applyDiscount(e: React.FormEvent) {
    e.preventDefault();
    const code = discountInput.trim().toUpperCase();
    setDiscountCode(code || null);
    if (code) sessionStorage.setItem(DISCOUNT_KEY, code);
    else sessionStorage.removeItem(DISCOUNT_KEY);
  }
  function removeDiscount() {
    setDiscountCode(null);
    setDiscountInput('');
    sessionStorage.removeItem(DISCOUNT_KEY);
  }

  if (lines.length === 0 && !loading) {
    return (
      <div style={{ paddingBottom: 80 }}>
        <CheckoutSteps current={0} />
        <div className="notice">
          <p>Your bag is empty.</p>
          <p style={{ marginTop: 12 }}><Link href="/shop" className="btn btn-primary">Start shopping</Link></p>
        </div>
      </div>
    );
  }

  const discountApplied = !!quote?.discountCode;
  const discountRejected = discountCode && quote && !quote.discountCode;

  return (
    <>
      <CheckoutSteps current={0} />
      {error && <p className="notice notice-error" role="alert" style={{ marginBottom: 20 }}>{error}</p>}
      {notices.length > 0 && (
        <div className="notice notice-warn" role="status" style={{ marginBottom: 20 }}>
          <strong>Please check your bag:</strong>
          <ul>{notices.map((i) => <li key={i}>{i}</li>)}</ul>
          <button type="button" className="link-button" style={{ marginTop: 8 }} onClick={() => setNotices([])}>Dismiss</button>
        </div>
      )}

      <div className="cart-layout">
        <section aria-labelledby="items-title">
          <h2 id="items-title" className="visually-hidden">Items</h2>
          {!quote && loading ? (
            <p aria-live="polite">Loading your bag…</p>
          ) : (
            <ul className="cart-lines">
              {quote?.lines.map((l) => (
                <li key={l.variantId} className="cart-line">
                  <div className="cart-line-media"><ProductImage url={l.imageUrl} alt={l.name} label={l.name} /></div>
                  <div>
                    <h3><Link href={`/product/${l.slug}`}>{l.name}</Link></h3>
                    <p className="cart-line-meta">Size {l.size} · {l.color} · {formatMoney(l.unitPriceCents, quote.currency)} each</p>
                    {l.issue && <p className="field-error">{l.issue}</p>}
                    <div className="cart-line-actions">
                      <label htmlFor={`qty-${l.variantId}`} className="visually-hidden">Quantity for {l.name}</label>
                      <select
                        id={`qty-${l.variantId}`}
                        value={l.quantity || 1}
                        onChange={(e) => cart.setQuantity(l.variantId, Number(e.target.value))}
                        disabled={l.stock <= 0}
                        style={{ width: 'auto', minWidth: 90 }}
                      >
                        {Array.from({ length: Math.max(1, Math.min(10, l.stock)) }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>Qty {n}</option>
                        ))}
                      </select>
                      <button type="button" className="link-button" onClick={() => cart.remove(l.variantId)}>
                        Remove<span className="visually-hidden"> {l.name}</span>
                      </button>
                    </div>
                  </div>
                  <p style={{ fontWeight: 600 }}>{formatMoney(l.lineTotalCents, quote.currency)}</p>
                </li>
              ))}
            </ul>
          )}
          <p style={{ marginTop: 20 }}><Link className="link" href="/shop">← Continue shopping</Link></p>
        </section>

        {quote && (
          <OrderSummary quote={quote}>
            {rates.length > 1 && (
              <div className="field">
                <label htmlFor="region">Estimate shipping to</label>
                <select
                  id="region"
                  value={region ?? ''}
                  onChange={(e) => {
                    setRegion(e.target.value);
                    localStorage.setItem(REGION_KEY, e.target.value);
                  }}
                >
                  {rates.map((r) => <option key={r.region} value={r.region}>{r.label.replace(/\[PLACEHOLDER\]\s*/g, '')}</option>)}
                </select>
              </div>
            )}

            {discountApplied ? (
              <p className="notice notice-success" role="status">
                {quote.discountMessage}{' '}
                <button type="button" className="link-button" onClick={removeDiscount}>Remove code</button>
              </p>
            ) : (
              <form onSubmit={applyDiscount} className="field" noValidate>
                <label htmlFor="discount">Discount code</label>
                <div className="inline-form">
                  <input
                    id="discount"
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    autoComplete="off"
                    aria-invalid={!!discountRejected}
                    aria-describedby={discountRejected ? 'discount-err' : undefined}
                  />
                  <button type="submit" className="btn btn-secondary btn-small">Apply</button>
                </div>
                {discountRejected && <p id="discount-err" className="field-error" role="alert">{quote.discountMessage}</p>}
              </form>
            )}

            <Link
              href="/checkout"
              className="btn btn-primary btn-block"
              aria-disabled={quote.lines.length === 0}
              onClick={(e) => quote.lines.length === 0 && e.preventDefault()}
            >
              Continue to delivery details
            </Link>
            <p className="hint" style={{ textAlign: 'center' }}>No account needed. You can check out as a guest.</p>
          </OrderSummary>
        )}
      </div>
    </>
  );
}
