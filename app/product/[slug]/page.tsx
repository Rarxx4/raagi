import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCategories, getProductBySlug, getShippingRates } from '@/lib/catalog';
import { CURRENCY, formatMoney } from '@/lib/money';
import { breadcrumbLd, cleanDescription, JsonLd, SITE_NAME, siteUrl } from '@/lib/seo';
import { Gallery } from '@/components/Gallery';
import { BuyBox } from '@/components/BuyBox';
import { inline } from '@/components/RichText';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: 'Product not found', robots: { index: false } };
  const path = `/product/${p.slug}`;
  const description = cleanDescription(p.summary || p.description);
  const images = p.product_images.slice(0, 4).map((i) => ({ url: i.url, alt: i.alt || p.name }));
  return {
    title: p.name,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_AU', url: path, title: p.name, description, images: images.length ? images : ['/images/hero.jpg'] },
    twitter: { card: 'summary_large_image', title: p.name, description },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, categories, rates] = await Promise.all([getProductBySlug(slug), getCategories(), getShippingRates()]);
  if (!product) notFound();
  const category = categories.find((c) => c.id === product.category_id);
  const parentCategory = category?.parent_id ? categories.find((c) => c.id === category.parent_id) : undefined;

  const path = `/product/${product.slug}`;
  const inStock = product.product_variants.some((v) => v.is_active && v.stock > 0);
  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: cleanDescription(product.description || product.summary, product.name),
    url: siteUrl(path),
    brand: { '@type': 'Brand', name: SITE_NAME },
    ...(product.product_images.length ? { image: product.product_images.map((i) => i.url) } : {}),
    ...(product.product_variants[0] ? { sku: product.product_variants[0].sku } : {}),
    ...(category ? { category: parentCategory ? `${parentCategory.name} > ${category.name}` : category.name } : {}),
    offers: {
      '@type': 'Offer',
      url: siteUrl(path),
      priceCurrency: CURRENCY.toUpperCase(),
      price: (product.price_cents / 100).toFixed(2),
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };
  const crumbs = breadcrumbLd([
    { name: 'Home', path: '/' },
    { name: 'Shop', path: '/shop' },
    ...(parentCategory ? [{ name: parentCategory.name, path: `/shop/${parentCategory.slug}` }] : []),
    ...(category ? [{ name: category.name, path: `/shop/${category.slug}` }] : []),
    { name: product.name, path },
  ]);

  return (
    <div className="container">
      <JsonLd data={[productLd, crumbs]} />
      <nav aria-label="Breadcrumb" className="breadcrumbs" style={{ paddingTop: 28 }}>
        <ol>
          <li><Link href="/">Home</Link></li>
          <li><Link href="/shop">Shop</Link></li>
          {parentCategory && <li><Link href={`/shop/${parentCategory.slug}`}>{parentCategory.name}</Link></li>}
          {category && <li><Link href={`/shop/${category.slug}`}>{category.name}</Link></li>}
          <li><span aria-current="page">{product.name}</span></li>
        </ol>
      </nav>

      <div className="pdp" style={{ paddingTop: 12 }}>
        <Gallery images={product.product_images} productName={product.name} />

        <div className="pdp-info">
          <div>
            <h1>{product.name}</h1>
            {product.summary && <p className="lead" style={{ marginTop: 8 }}>{product.summary}</p>}
          </div>

          <p className="pdp-price">
            <span className="visually-hidden">Price: </span>
            {formatMoney(product.price_cents)}
            {product.compare_at_cents && (
              <s style={{ marginLeft: 10, color: 'var(--text-muted)', fontWeight: 400 }}>
                <span className="visually-hidden">Was </span>{formatMoney(product.compare_at_cents)}
              </s>
            )}
          </p>

          {/* Key facts up front so they don't have to be hunted for */}
          <dl className="key-facts">
            {product.fabric && (<><dt>Fabric</dt><dd>{inline(product.fabric)}</dd></>)}
            {product.fit && (<><dt>Fit</dt><dd>{inline(product.fit)}</dd></>)}
            {product.gots_certified && (
              <><dt>Organic</dt><dd><span className="gots-badge">GOTS certified organic</span>{product.gots_details && <span className="hint" style={{ display: 'block' }}>{product.gots_details}</span>}</dd></>
            )}
            <dt>Delivery</dt>
            <dd>
              {rates.length
                ? rates.map((r) => (
                    <span key={r.id} style={{ display: 'block' }}>
                      {inline(r.label)}: {r.price_cents === 0 ? 'free' : formatMoney(r.price_cents)}
                      {r.free_over_cents ? ` (free over ${formatMoney(r.free_over_cents)})` : ''}, {r.est_days_min}–{r.est_days_max} business days
                    </span>
                  ))
                : 'Shown in your bag before you pay.'}
            </dd>
          </dl>

          <BuyBox
            productId={product.id}
            productName={product.name}
            variants={product.product_variants}
            sizeGuide={product.size_guide}
          />

          {product.sensory_notes.length > 0 && (
            <section aria-labelledby="sensory-title">
              <h2 id="sensory-title" style={{ fontSize: 20, fontFamily: 'var(--font-sans)', marginBottom: 8 }}>Details</h2>
              <ul className="sensory-list">
                {product.sensory_notes.map((n) => <li key={n}>{inline(n)}</li>)}
              </ul>
            </section>
          )}

          <div className="details-list">
            {product.description && (
              <details open>
                <summary>Description</summary>
                <div><p style={{ whiteSpace: 'pre-line' }}>{inline(product.description)}</p></div>
              </details>
            )}
            {product.care && (
              <details>
                <summary>Care</summary>
                <div><p style={{ whiteSpace: 'pre-line' }}>{inline(product.care)}</p></div>
              </details>
            )}
            <details>
              <summary>Delivery &amp; returns</summary>
              <div>
                {product.delivery_info && <p>{inline(product.delivery_info)}</p>}
                <p><Link className="link" href="/shipping-returns">Read shipping &amp; returns</Link></p>
              </div>
            </details>
          </div>

          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>
            Raagi clothing is designed for comfort. It is not a medical product.
          </p>
        </div>
      </div>
    </div>
  );
}
