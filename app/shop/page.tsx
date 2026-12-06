import type { Metadata } from 'next';
import { getActiveProducts, getCategories } from '@/lib/catalog';
import { ShopView } from '@/components/ShopView';

export const metadata: Metadata = {
  title: 'Shop all',
  description: 'Shop all Raagi clothing: soft fabrics, tagless labels and flat seams, with fabric, fit and care listed on every piece.',
  alternates: { canonical: '/shop' },
};

export default async function ShopPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [sp, categories, products] = await Promise.all([searchParams, getCategories(), getActiveProducts()]);
  return <ShopView categories={categories} products={products} category={null} searchParams={sp} />;
}
