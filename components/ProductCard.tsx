import Link from 'next/link';
import type { Product } from '@/lib/types';
import { formatMoney } from '@/lib/money';
import { stockLabel, totalStock } from '@/lib/catalog';
import { CardGallery } from '@/components/CardGallery';

export function ProductCard({ product }: { product: Product }) {
  const href = `/product/${product.slug}`;
  const stock = stockLabel(totalStock(product));
  const images = product.product_images.slice(0, 6).map((i) => ({ url: i.url, alt: i.alt }));

  return (
    <article className="product-card">
      <div className="pc-media">
        <CardGallery images={images} name={product.name} href={href} />
        <div className="pc-badges">
          {product.compare_at_cents && <span className="badge badge-sale">Sale</span>}
          {product.is_new && <span className="badge">New</span>}
          {product.is_plus_size && <span className="badge">Plus size</span>}
        </div>
      </div>
      <div className="pc-body">
        <div>
          <h3 className="pc-name">
            <Link href={href}>{product.name}</Link>
          </h3>
          <p className="price">
            <span className="visually-hidden">Price: </span>
            {product.compare_at_cents && (
              <s><span className="visually-hidden">Was </span>{formatMoney(product.compare_at_cents)}</s>
            )}
            <span className={product.compare_at_cents ? 'price-now' : undefined}>
              {product.compare_at_cents && <span className="visually-hidden">Now </span>}
              {formatMoney(product.price_cents)}
            </span>
          </p>
        </div>
        <span className={`stock stock-${stock.tone}`}>{stock.text}</span>
      </div>
    </article>
  );
}
