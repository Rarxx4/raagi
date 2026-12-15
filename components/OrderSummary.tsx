import type { ReactNode } from 'react';
import type { Quote } from '@/lib/types';
import { formatMoney } from '@/lib/money';
import { inline } from '@/components/RichText';

export function OrderSummary({ quote, children }: { quote: Quote; children?: ReactNode }) {
  const m = (c: number) => formatMoney(c, quote.currency);
  return (
    <aside className="summary" aria-labelledby="summary-title">
      <h2 id="summary-title" style={{ fontSize: 22 }}>Order summary</h2>
      <div className="summary-row"><span>Subtotal</span><span>{m(quote.subtotalCents)}</span></div>
      {quote.discountCents > 0 && (
        <div className="summary-row"><span>Discount ({quote.discountCode})</span><span>−{m(quote.discountCents)}</span></div>
      )}
      <div className="summary-row">
        <span>
          Shipping
          {quote.shippingLabel && <span className="hint" style={{ display: 'block' }}>{inline(quote.shippingLabel)}{quote.shippingEstimate ? ` · ${quote.shippingEstimate}` : ''}</span>}
        </span>
        <span>{quote.shippingCents === 0 && quote.subtotalCents > 0 ? 'Free' : m(quote.shippingCents)}</span>
      </div>
      <div className="summary-row summary-total"><span>Total</span><span>{m(quote.totalCents)}</span></div>
      <p className="hint">No GST is added: the price you see is the price you pay. Your final total is confirmed on the secure payment page.</p>
      {children}
    </aside>
  );
}
