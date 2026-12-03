'use client';

import { useSyncExternalStore } from 'react';
import type { CartLine } from '@/lib/types';

/**
 * Shopping bag kept in localStorage so it survives leaving and returning.
 * Holds ONLY variant IDs and quantities. Prices and stock always come from
 * the server (/api/cart/quote), never from here.
 */
const KEY = 'raagi.cart.v1';
const MAX_QTY = 10;
const listeners = new Set<() => void>();
let cache: CartLine[] | null = null;

function read(): CartLine[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    cache = Array.isArray(raw)
      ? raw
          .filter((l) => typeof l?.variantId === 'string' && Number.isInteger(l?.quantity))
          .map((l) => ({ variantId: l.variantId, quantity: Math.max(1, Math.min(MAX_QTY, l.quantity)) }))
      : [];
  } catch {
    cache = [];
  }
  return cache!;
}

function write(lines: CartLine[]) {
  cache = lines;
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    /* storage full or disabled — cart still works for this visit */
  }
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      cache = null;
      listeners.forEach((l) => l());
    }
  });
}

export const cart = {
  add(variantId: string, quantity: number) {
    const lines = [...read()];
    const existing = lines.find((l) => l.variantId === variantId);
    if (existing) existing.quantity = Math.min(MAX_QTY, existing.quantity + quantity);
    else lines.push({ variantId, quantity: Math.min(MAX_QTY, quantity) });
    write(lines.map((l) => ({ ...l })));
  },
  setQuantity(variantId: string, quantity: number) {
    write(
      read()
        .map((l) => (l.variantId === variantId ? { ...l, quantity: Math.max(1, Math.min(MAX_QTY, quantity)) } : l)),
    );
  },
  remove(variantId: string) {
    write(read().filter((l) => l.variantId !== variantId));
  },
  /** Replace with server-corrected quantities (e.g. stock reduced). */
  sync(lines: CartLine[]) {
    write(lines.filter((l) => l.quantity > 0));
  },
  clear() {
    write([]);
  },
};

const EMPTY: CartLine[] = [];

export function useCart(): CartLine[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => EMPTY,
  );
}

export function useCartCount(): number {
  return useCart().reduce((n, l) => n + l.quantity, 0);
}
