import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getActiveProducts, getCategories } from '@/lib/catalog';
import { ShopView } from '@/components/ShopView';
import { cleanDescription } from '@/lib/seo';

type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const cats = await getCategories();
  const cat = cats.find((c) => c.slug === category);
  if (!cat) return { title: 'Shop', robots: { index: false } };
  const parent = cat.parent_id ? cats.find((c) => c.id === cat.parent_id) : undefined;
  const title = parent ? `${parent.name}: ${cat.name}` : cat.name;
  const description = cleanDescription(cat.description, `Shop ${title.toLowerCase()} at Raagi — sensory-friendly clothing with soft fabrics and tagless labels.`);
  // Filtered/sorted versions (?size=…) all point back to the plain category page.
  return { title, description, alternates: { canonical: `/shop/${cat.slug}` } };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ category: slug }, sp, categories, products] = await Promise.all([params, searchParams, getCategories(), getActiveProducts()]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  return <ShopView categories={categories} products={products} category={category} searchParams={sp} />;
}
