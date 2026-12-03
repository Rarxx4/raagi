import Link from 'next/link';
import type { Product } from '@/lib/types';
import { formatMoney } from '@/lib/money';
import { stockLabel, totalStock } from '@/lib/catalog';
import { ProductImage } from '@/components/ProductImage';

export function ProductCard({ product }: { product: Product }) {
  const img = product.product_images[0];
  const stock = stockLabel(totalStock(product));
  const colors = [...new Set(product.product_variants.map((v) => v.color))];

  return (
    <article className="product-card">
      <div className="pc-media">
        <ProductImage url={img?.url} alt={img?.alt || product.name} label={product.name} />
        <div className="pc-badges">
          {product.compare_at_cents && <span className="badge badge-sale">Sale</span>}
          {product.is_new && <span className="badge">New</span>}
          {product.is_plus_size && <span className="badge">Plus size</span>}
        </div>
      </div>
      <div className="pc-body">
        <h3 className="pc-name">
          <Link href={`/product/${product.slug}`}>{product.name}</Link>
        </h3>
        {product.summary && <p className="pc-summary">{product.summary}</p>}
        {colors.length > 0 && (
          <p className="pc-summary">
            {colors.length} {colors.length === 1 ? 'colour' : 'colours'}: {colors.join(', ')}
          </p>
        )}
        <div className="pc-foot">
          <span className="price">
            <span className="visually-hidden">Price: </span>
            {formatMoney(product.price_cents)}
            {product.compare_at_cents && (
              <s><span className="visually-hidden">Was </span>{formatMoney(product.compare_at_cents)}</s>
            )}
          </span>
          <span className={`stock stock-${stock.tone}`}>{stock.text}</span>
        </div>
      </div>
    </article>
  );
}
