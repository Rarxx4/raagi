import type { Metadata } from 'next';
import Link from 'next/link';
import { z } from 'zod';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { formatMoney } from '@/lib/money';
import { CheckoutSteps } from '@/components/CheckoutSteps';
import { PaymentStatusWatcher } from '@/components/PaymentStatusWatcher';

export const metadata: Metadata = { title: 'Order confirmation', robots: { index: false } };
export const dynamic = 'force-dynamic';

/**
 * Reaching this page proves nothing about payment (anyone can type the URL).
 * It only DISPLAYS the status that the signed Stripe webhook wrote to the database.
 */
export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order: orderId } = await searchParams;
  const valid = z.uuid().safeParse(orderId);
  const order = valid.success
    ? (
        await createSupabaseAdmin()
          .from('orders')
          .select('order_number, status, total_cents, currency, email, order_items(name, size, color, quantity)')
          .eq('id', valid.data)
          .maybeSingle()
      ).data
    : null;

  if (!order) {
    return (
      <div className="container section">
        <h1>We couldn’t find that order</h1>
        <p className="lead" style={{ marginTop: 12 }}>If you completed a payment, check your email for a receipt from Stripe, or <Link className="link" href="/contact">contact us</Link>.</p>
      </div>
    );
  }

  const paid = ['paid', 'fulfilled', 'shipped', 'out_for_delivery', 'delivered'].includes(order.status);
  const pending = order.status === 'pending_payment';
  const maskedEmail = order.email ? order.email.replace(/^(.).*(@.*)$/, '$1•••$2') : '';

  return (
    <div className="container" style={{ paddingBottom: 80 }}>
      <header className="page-head">
        <CheckoutSteps current={3} />
        <h1>{paid ? 'Thank you — your order is confirmed' : pending ? 'Confirming your payment…' : 'We are checking your order'}</h1>
      </header>

      <PaymentStatusWatcher pending={pending} paid={paid} />

      <div className="card stack" style={{ maxWidth: 640 }}>
        <p><strong>Order number:</strong> #{order.order_number}</p>
        {pending && (
          <p className="notice" role="status">
            Stripe is confirming your payment. This usually takes a few seconds. This page updates by itself; you can also refresh it.
          </p>
        )}
        {order.status === 'needs_attention' && (
          <p className="notice notice-warn" role="status">
            Your payment was received, but we need to check something on your order (for example, an item sold out at the same moment). We will email you within [PLACEHOLDER: timeframe].
          </p>
        )}
        {order.status === 'cancelled' && (
          <p className="notice notice-error" role="status">This checkout was cancelled or expired. You have not been charged. <Link className="link" href="/cart">Return to your bag</Link>.</p>
        )}
        {paid && <p>A receipt has been sent to {maskedEmail}.</p>}
        <ul style={{ paddingLeft: 18 }}>
          {(order.order_items ?? []).map((i, n) => (
            <li key={n}>{i.quantity} × {i.name} ({i.size}, {i.color})</li>
          ))}
        </ul>
        <p><strong>Total:</strong> {formatMoney(order.total_cents, order.currency)}</p>
        {paid && <p>You can follow your delivery any time on <Link className="link" href="/track">Track your order</Link> using order #{order.order_number} and your email.</p>}
        <p><Link href="/shop" className="btn btn-secondary">Continue shopping</Link> <Link href="/account/orders" className="link" style={{ marginLeft: 12 }}>View your orders</Link></p>
      </div>
    </div>
  );
}
