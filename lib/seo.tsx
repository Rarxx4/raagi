/** Shared SEO helpers: absolute URLs, clean descriptions, indexing rules, JSON-LD. */

export const SITE_NAME = 'Raagi';
export const DEFAULT_DESCRIPTION =
  'Clothing designed with ADHD and sensory needs in mind: soft fabrics, tagless labels, flat seams and simple choices. Shipping across Australia.';

export function siteUrl(path = '/'): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Only the real live site should appear in Google. Vercel preview builds (and local dev)
 * are told not to be indexed, so the preview link never competes with your domain.
 */
export const allowIndexing = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === 'production' : process.env.NODE_ENV === 'production';

/** Plain text for meta descriptions: no [PLACEHOLDER …] notes, no markdown, max ~160 chars. */
export function cleanDescription(text: string | null | undefined, fallback = DEFAULT_DESCRIPTION): string {
  const t = (text ?? '')
    .replace(/\[PLACEHOLDER[^\]]*\]/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/^[QA]:\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (t.length < 30) return fallback;
  return t.length > 160 ? `${t.slice(0, 157).replace(/\s+\S*$/, '')}…` : t;
}

/** Renders structured data for search engines. `<` is escaped so text can't break out of the script tag. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: siteUrl(it.path) })),
  };
}
