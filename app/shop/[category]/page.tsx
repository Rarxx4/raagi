import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getActiveProducts, getCategories } from '@/lib/catalog';
import { ShopView } from '@/components/ShopView';

type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const cat = (await getCategories()).find((c) => c.slug === category);
  return { title: cat?.name ?? 'Shop' };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ category: slug }, sp, categories, products] = await Promise.all([params, searchParams, getCategories(), getActiveProducts()]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  return <ShopView categories={categories} products={products} category={category} searchParams={sp} />;
}
