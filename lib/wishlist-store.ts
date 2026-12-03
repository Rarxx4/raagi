'use client';

import { useSyncExternalStore } from 'react';

/**
 * Wishlist of product IDs. Always kept in localStorage (works for guests);
 * when signed in, each change is also saved to the account via /api/wishlist,
 * and the local list is merged into the account on the Wishlist page.
 */
const KEY = 'raagi.wishlist.v1';
const listeners = new Set<() => void>();
let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    cache = Array.isArray(raw) ? raw.filter((x) => typeof x === 'string').slice(0, 200) : [];
  } catch {
    cache = [];
  }
  return cache!;
}

function write(ids: string[]) {
  cache = ids;
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {}
  listeners.forEach((l) => l());
}

async function sync(productId: string, action: 'add' | 'remove') {
  try {
    await fetch('/api/wishlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, action }),
    });
  } catch {
    /* signed-out or offline — local list still updated */
  }
}

export const wishlist = {
  has: (id: string) => read().includes(id),
  toggle(id: string) {
    const ids = read();
    if (ids.includes(id)) {
      write(ids.filter((x) => x !== id));
      void sync(id, 'remove');
    } else {
      write([...ids, id]);
      void sync(id, 'add');
    }
  },
  replace: (ids: string[]) => write(ids),
  all: read,
};

const EMPTY: string[] = [];
export function useWishlist(): string[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => EMPTY,
  );
}
