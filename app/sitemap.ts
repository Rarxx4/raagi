import type { MetadataRoute } from 'next';
import { getActiveProducts, getCategories, getPublishedPosts } from '@/lib/catalog';
import { siteUrl } from '@/lib/seo';

// Rebuilt at most once an hour, so new products appear without a redeploy.
export const revalidate = 3600;

const PAGES = ['/about', '/materials', '/faq', '/shipping-returns', '/contact', '/blog', '/store-policy', '/privacy', '/terms'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories, posts] = await Promise.all([
    getActiveProducts().catch(() => []),
    getCategories().catch(() => []),
    getPublishedPosts(500).catch(() => []),
  ]);

  return [
    { url: siteUrl('/'), changeFrequency: 'weekly', priority: 1 },
    { url: siteUrl('/shop'), changeFrequency: 'daily', priority: 0.9 },
    ...categories.map((c) => ({ url: siteUrl(`/shop/${c.slug}`), changeFrequency: 'daily' as const, priority: 0.8 })),
    ...products.map((p) => ({
      url: siteUrl(`/product/${p.slug}`),
      lastModified: p.created_at,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
      images: p.product_images.slice(0, 5).map((i) => i.url),
    })),
    ...posts.map((p) => ({
      url: siteUrl(`/blog/${p.slug}`),
      lastModified: p.updated_at,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
      ...(p.cover_url ? { images: [p.cover_url] } : {}),
    })),
    ...PAGES.map((path) => ({ url: siteUrl(path), changeFrequency: 'monthly' as const, priority: 0.4 })),
  ];
}
