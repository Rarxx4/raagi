import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Category, Product } from '@/lib/types';
import { categoryTree, facetValues, filterProducts, parseShopQuery, productsInCategory } from '@/lib/catalog';
import { ProductCard } from '@/components/ProductCard';
import { FiltersPanel } from '@/components/FiltersPanel';

type SP = Record<string, string | string[] | undefined>;

export function ShopView({
  categories,
  products,
  category,
  searchParams,
}: {
  categories: Category[];
  products: Product[];
  category: Category | null;
  searchParams: SP;
}) {
  const q = parseShopQuery(searchParams);
  const results = filterProducts(products, categories, category, q);
  const facets = facetValues(category ? productsInCategory(products, categories, category) : products);
  const tree = categoryTree(categories);
  const parent = category?.parent_id ? categories.find((c) => c.id === category.parent_id) ?? null : null;
  const section = parent ?? (category && tree.find((t) => t.id === category.id)) ?? null;
  const subcategories = section ? categories.filter((c) => c.parent_id === section.id) : [];
  const activeTop = parent ?? category;
  const basePath = category ? `/shop/${category.slug}` : '/shop';
  const activeCount =
    (q.size?.length ?? 0) + (q.color?.length ?? 0) + (q.fit ? 1 : 0) + (q.min != null ? 1 : 0) + (q.max != null ? 1 : 0) + (q.inStock ? 1 : 0);
  const autoFocusSearch = searchParams.focus === 'search';

  return (
    <div className="container shop-page">
      <nav aria-label="Breadcrumb" className="breadcrumbs">
        <ol>
          <li><Link href="/">Home</Link></li>
          <li>{category ? <Link href="/shop">Shop</Link> : <span aria-current="page">Shop</span>}</li>
          {parent && <li><Link href={`/shop/${parent.slug}`}>{parent.name}</Link></li>}
          {category && <li><span aria-current="page">{category.name}</span></li>}
        </ol>
      </nav>

      <FiltersPanel
        label={`Filter${activeCount ? ` (${activeCount})` : ''}`}
        startOpen={autoFocusSearch}
        title={
          <>
            <h1 className="collection-title">{category ? (parent ? `${parent.name}: ${category.name}` : category.name) : 'Shop all'}</h1>
            {category?.description && <p className="lead">{category.description}</p>}
          </>
        }
        meta={
          <p className="collection-count" aria-live="polite">
            {results.length} {results.length === 1 ? 'product' : 'products'}
            {q.q ? ` for “${q.q}”` : ''}
          </p>
        }
        nav={
          <>
            <nav aria-label="Categories">
              <ul className="category-tabs">
                <li><Link href="/shop" aria-current={!category ? 'page' : undefined}>All</Link></li>
                {tree.map((c) => (
                  <li key={c.id}>
                    <Link href={`/shop/${c.slug}`} aria-current={activeTop?.id === c.id ? (category?.id === c.id ? 'page' : 'true') : undefined}>{c.name}</Link>
                  </li>
                ))}
              </ul>
            </nav>
            {section && subcategories.length > 0 && (
              <nav aria-label={`${section.name} categories`}>
                <ul className="category-tabs subcategory-tabs">
                  <li><Link href={`/shop/${section.slug}`} aria-current={category?.id === section.id ? 'page' : undefined}>All {section.name.toLowerCase()}</Link></li>
                  {subcategories.map((c) => (
                    <li key={c.id}>
                      <Link href={`/shop/${c.slug}`} aria-current={category?.id === c.id ? 'page' : undefined}>{c.name}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </>
        }
      >
        <form className="filters" action={basePath} method="get" role="search" aria-label="Search and filter products">
          <div className="field">
            <label htmlFor="q">Search</label>
            <input id="q" type="search" name="q" defaultValue={q.q ?? ''} placeholder="e.g. tee, tagless, cotton" autoFocus={autoFocusSearch} />
          </div>

          <div className="field">
            <label htmlFor="sort">Sort by</label>
            <select id="sort" name="sort" defaultValue={q.sort}>
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>

          {facets.fits.length > 0 && (
            <div className="field">
              <label htmlFor="fit">Fit</label>
              <select id="fit" name="fit" defaultValue={q.fit ?? ''}>
                <option value="">Any fit</option>
                {facets.fits.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
          )}

          <fieldset>
            <legend>Price</legend>
            <div className="form-row">
              <div className="field">
                <label htmlFor="min">Min</label>
                <input id="min" type="number" name="min" min={0} inputMode="numeric" defaultValue={q.min ?? ''} />
              </div>
              <div className="field">
                <label htmlFor="max">Max</label>
                <input id="max" type="number" name="max" min={0} inputMode="numeric" defaultValue={q.max ?? ''} />
              </div>
            </div>
          </fieldset>

          {facets.sizes.length > 0 && (
            <fieldset>
              <legend>Size</legend>
              <div className="check-list">
                {facets.sizes.map((s) => (
                  <label key={s} className="check-chip">
                    <input type="checkbox" name="size" value={s} defaultChecked={q.size?.includes(s)} />
                    <span>{s}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {facets.colors.length > 0 && (
            <fieldset>
              <legend>Colour</legend>
              <div className="check-list">
                {facets.colors.map((c) => (
                  <label key={c.name} className="check-chip">
                    <input type="checkbox" name="color" value={c.name} defaultChecked={q.color?.includes(c.name)} />
                    <span>
                      {c.hex && <span className="dot" style={{ background: c.hex }} aria-hidden="true" />}
                      {c.name}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="filters-actions">
            <label className="checkbox">
              <input type="checkbox" name="inStock" value="1" defaultChecked={q.inStock} />
              <span>In stock only</span>
            </label>
            <button type="submit" className="btn btn-primary">Show results</button>
            {(activeCount > 0 || q.q) && (
              <Link href={basePath} className="link">Clear all filters</Link>
            )}
          </div>
        </form>
      </FiltersPanel>

      <section aria-label="Products" className="shop-results">
        {results.length === 0 ? (
          <div className="notice">
            <p>No products match these filters.</p>
            <p><Link className="link" href={basePath}>Clear filters</Link> or <Link className="link" href="/shop">browse everything</Link>.</p>
          </div>
        ) : (
          <ul className="product-grid">
            {results.map((p, i) => (
              <li key={p.id} className="reveal" style={{ '--d': i % 4 } as CSSProperties}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
