'use client';

import { useEffect, useState } from 'react';
import type { CartLine, Quote } from '@/lib/types';

/** The id of this browser's unpaid checkout (set when we send the shopper to the payment page). */
const PENDING_KEY = 'raagi.pendingOrder.v1';
export const pendingOrder = {
  get: (): string | null => {
    try {
      return sessionStorage.getItem(PENDING_KEY);
    } catch {
      return null;
    }
  },
  set: (id: string) => {
    try {
      sessionStorage.setItem(PENDING_KEY, id);
    } catch {}
  },
  clear: () => {
    try {
      sessionStorage.removeItem(PENDING_KEY);
    } catch {}
  },
};

/** Asks the server to price the bag. The browser never calculates prices itself. */
export function useQuote(lines: CartLine[], discountCode: string | null, shippingRegion: string | null) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify([lines, discountCode, shippingRegion]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch('/api/cart/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lines, discountCode, shippingRegion, pendingOrderId: pendingOrder.get() }),
    })
      .then(async (r) => {
        const data = await r.json();
        if (cancelled) return;
        if (!r.ok) {
          setError(data.error ?? 'Could not load your bag.');
        } else {
          setError(null);
          setQuote(data as Quote);
        }
      })
      .catch(() => !cancelled && setError('Could not reach the store. Check your connection and try again.'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { quote, error, loading };
}
