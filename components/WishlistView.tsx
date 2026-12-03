'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import type { Product } from '@/lib/types';
import { useWishlist, wishlist } from '@/lib/wishlist-store';
import { formatMoney } from '@/lib/money';
import { ProductImage } from '@/components/ProductImage';

export function WishlistView({ products, accountIds, signedIn }: { products: Product[]; accountIds: string[]; signedIn: boolean }) {
  const ids = useWishlist();

  // Signed in: merge this device's list into the account once, then use the combined list.
  useEffect(() => {
    if (!signedIn) return;
    const local = wishlist.all();
    const merged = [...new Set([...accountIds, ...local])];
    wishlist.replace(merged);
    const toUpload = local.filter((id) => !accountIds.includes(id));
    if (toUpload.length) {
      void fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'merge', productIds: toUpload }),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  const items = products.filter((p) => ids.includes(p.id));

  if (items.length === 0) {
    return (
      <div className="notice">
        <p>Nothing saved yet. Use “Save to wishlist” on any product page.</p>
        <p style={{ marginTop: 12 }}><Link className="btn btn-primary" href="/shop">Browse the shop</Link></p>
      </div>
    );
  }

  return (
    <ul className="cart-lines">
      {items.map((p) => (
        <li key={p.id} className="cart-line">
          <div className="cart-line-media"><ProductImage url={p.product_images[0]?.url} alt={p.name} label={p.name} /></div>
          <div>
            <h2 style={{ fontSize: 18 }}><Link href={`/product/${p.slug}`}>{p.name}</Link></h2>
            <p className="cart-line-meta">{formatMoney(p.price_cents)}</p>
            <div className="cart-line-actions">
              <Link className="link" href={`/product/${p.slug}`}>Choose size &amp; add to bag</Link>
              <button className="link-button" onClick={() => wishlist.toggle(p.id)}>Remove<span className="visually-hidden"> {p.name}</span></button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
