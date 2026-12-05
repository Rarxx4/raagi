'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { cart } from '@/lib/cart-store';
import { pendingOrder } from '@/lib/use-quote';

/** Clears the bag once the server says the order is paid; while pending, re-checks a few times (no visual flashing). */
export function PaymentStatusWatcher({ pending, paid }: { pending: boolean; paid: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (paid) {
      cart.clear();
      sessionStorage.removeItem('raagi.discount.v1');
      pendingOrder.clear();
    }
  }, [paid]);

  useEffect(() => {
    if (!pending) return;
    let tries = 0;
    const t = setInterval(() => {
      tries += 1;
      router.refresh();
      if (tries >= 12) clearInterval(t);
    }, 4000);
    return () => clearInterval(t);
  }, [pending, router]);

  return null;
}
