import type { MetadataRoute } from 'next';
import { allowIndexing, siteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  if (!allowIndexing) {
    // Preview / development builds: keep out of search results.
    return { rules: [{ userAgent: '*', disallow: '/' }] };
  }
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/account', '/auth', '/api', '/cart', '/checkout', '/wishlist', '/track', '/newsletter'],
      },
    ],
    sitemap: siteUrl('/sitemap.xml'),
  };
}
