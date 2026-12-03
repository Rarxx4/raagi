'use client';

import Link from 'next/link';
import { useId, useMemo, useRef, useState } from 'react';
import { sizeSort, type Variant } from '@/lib/types';
import { cart } from '@/lib/cart-store';
import { useWishlist, wishlist } from '@/lib/wishlist-store';
import { inline } from '@/components/RichText';


export function BuyBox({
  productId,
  productName,
  variants,
  sizeGuide,
}: {
  productId: string;
  productName: string;
  variants: Variant[];
  sizeGuide: string | null;
}) {
  const id = useId();
  const colors = useMemo(() => [...new Map(variants.map((v) => [v.color, v.color_hex])).entries()], [variants]);
  const sizes = useMemo(
    () => [...new Set(variants.map((v) => v.size))].sort(sizeSort),
    [variants],
  );
  const [color, setColor] = useState<string | null>(colors.length === 1 ? colors[0][0] : null);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const saved = useWishlist().includes(productId);

  const variant = variants.find((v) => v.color === color && v.size === size) ?? null;
  const stockFor = (s: string) => variants.find((v) => v.size === s && (color ? v.color === color : true))?.stock ?? 0;
  const maxQty = Math.max(1, Math.min(10, variant?.stock ?? 10));

  let stockText = 'Choose a colour and size to see stock.';
  let stockTone: 'ok' | 'low' | 'out' | null = null;
  if (variant) {
    if (variant.stock <= 0) { stockText = 'Out of stock in this size and colour'; stockTone = 'out'; }
    else if (variant.stock <= 3) { stockText = `Low stock — ${variant.stock} left`; stockTone = 'low'; }
    else { stockText = 'In stock'; stockTone = 'ok'; }
  }

  function addToBag() {
    setAdded(null);
    if (!color) return setError('Choose a colour.');
    if (!size) return setError('Choose a size.');
    if (!variant || variant.stock <= 0) return setError('That size and colour is out of stock. Try another size or colour.');
    if (qty > variant.stock) return setError(`Only ${variant.stock} left. Lower the quantity.`);
    setError(null);
    cart.add(variant.id, qty);
    setAdded(`Added ${qty} × ${productName} (${size}, ${color}) to your bag.`);
  }

  return (
    <div className="stack">
      {colors.length > 0 && (
        <fieldset className="option-group">
          <legend>Colour{color ? `: ${color}` : ''}</legend>
          <div className="option-list">
            {colors.map(([name, hex]) => (
              <label key={name} className="option">
                <input type="radio" name={`${id}-color`} value={name} checked={color === name} onChange={() => { setColor(name); setError(null); }} />
                <span>{hex && <span className="dot" style={{ background: hex }} aria-hidden="true" />}{name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="option-group">
        <legend>
          Size{size ? `: ${size}` : ''}
          {sizeGuide && (
            <>
              {' · '}
              <button type="button" className="link-button" onClick={() => dialogRef.current?.showModal()}>Size guide</button>
            </>
          )}
        </legend>
        <div className="option-list">
          {sizes.map((s) => {
            const out = stockFor(s) <= 0;
            return (
              <label key={s} className="option">
                <input
                  type="radio"
                  name={`${id}-size`}
                  value={s}
                  checked={size === s}
                  disabled={out}
                  onChange={() => { setSize(s); setError(null); }}
                  aria-describedby={out ? `${id}-out-${s}` : undefined}
                />
                <span>{s}</span>
                {out && <span id={`${id}-out-${s}`} className="visually-hidden">out of stock</span>}
              </label>
            );
          })}
        </div>
      </fieldset>

      <p className={stockTone ? `stock stock-${stockTone}` : 'hint'} aria-live="polite">{stockText}</p>

      <div className="buy-row">
        <div>
          <span className="label" id={`${id}-qty-label`} style={{ display: 'block', marginBottom: 6 }}>Quantity</span>
          <div className="qty" role="group" aria-labelledby={`${id}-qty-label`}>
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" disabled={qty <= 1}>−</button>
            <input
              type="number"
              min={1}
              max={maxQty}
              value={qty}
              aria-label="Quantity"
              onChange={(e) => setQty(Math.max(1, Math.min(maxQty, Number(e.target.value) || 1)))}
            />
            <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="Increase quantity" disabled={qty >= maxQty}>+</button>
          </div>
        </div>
      </div>

      <div className="buy-row">
        <button type="button" className="btn btn-primary" onClick={addToBag} style={{ flex: '1 1 220px' }}>
          Add to bag
        </button>
        <button type="button" className="btn btn-secondary" aria-pressed={saved} onClick={() => wishlist.toggle(productId)}>
          {saved ? '♥ Saved' : '♡ Save to wishlist'}
        </button>
      </div>

      <div aria-live="assertive">
        {error && <p className="notice notice-error">{error}</p>}
      </div>
      <div aria-live="polite">
        {added && (
          <p className="notice notice-success">
            {added} <Link className="link" href="/cart">View bag</Link>
          </p>
        )}
      </div>

      {sizeGuide && (
        <dialog ref={dialogRef} aria-labelledby={`${id}-sg-title`}>
          <h2 id={`${id}-sg-title`} style={{ marginBottom: 12 }}>Size guide</h2>
          <p style={{ whiteSpace: 'pre-line' }}>{inline(sizeGuide)}</p>
          <p className="hint" style={{ marginTop: 12 }}>Between sizes? For a looser feel, choose the larger size.</p>
          <form method="dialog" style={{ marginTop: 20 }}>
            <button className="btn btn-primary" autoFocus>Close</button>
          </form>
        </dialog>
      )}
    </div>
  );
}
