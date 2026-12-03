import type { Metadata } from 'next';
import { getShippingRates } from '@/lib/catalog';
import { CartView } from '@/components/CartView';

export const metadata: Metadata = { title: 'Your bag' };

export default async function CartPage() {
  const rates = await getShippingRates();
  return (
    <div className="container">
      <header className="page-head">
        <h1>Your bag</h1>
      </header>
      <CartView rates={rates.map((r) => ({ region: r.region, label: r.label }))} />
    </div>
  );
}
