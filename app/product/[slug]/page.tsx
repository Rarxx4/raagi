import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCategories, getProductBySlug, getShippingRates } from '@/lib/catalog';
import { formatMoney } from '@/lib/money';
import { Gallery } from '@/components/Gallery';
import { BuyBox } from '@/components/BuyBox';
import { inline } from '@/components/RichText';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  return p ? { title: p.name, description: p.summary ?? undefined } : { title: 'Product not found' };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, categories, rates] = await Promise.all([getProductBySlug(slug), getCategories(), getShippingRates()]);
  if (!product) notFound();
  const category = categories.find((c) => c.id === product.category_id);
  const parentCategory = category?.parent_id ? categories.find((c) => c.id === category.parent_id) : undefined;

  return (
    <div className="container">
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
              <h2 id="sensory-title" style={{ fontSize: 20, fontFamily: 'var(--font-sans)', marginBottom: 8 }}>Sensory details</h2>
              <ul className="sensory-list">
                {product.sensory_notes.map((n) => <li key={n}>{inline(n)}</li>)}
              </ul>
            </section>
          )}

          <div className="details-list">
            {product.description && (
              <details open>
                <summary>Description</summary>
                <div><p>{inline(product.description)}</p></div>
              </details>
            )}
            {product.care && (
              <details>
                <summary>Care</summary>
                <div><p>{inline(product.care)}</p></div>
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
