/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { saveProduct, deleteProduct, saveVariant, deleteVariant, uploadImage, deleteImage } from '@/app/admin/actions';
import type { Product, Category } from '@/lib/types';

const cents = (c: number | null | undefined) => (c == null ? '' : (c / 100).toFixed(2));
const VARIANT_GRID = {
  display: 'grid',
  gridTemplateColumns: '1.4fr .7fr 1fr .9fr .7fr .4fr auto',
  gap: 8,
  padding: 8,
  alignItems: 'center',
} as const;

/** /admin/products/new creates; /admin/products/<id> edits. */
export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff('products:write');
  const { id } = await params;
  const isNew = id === 'new';
  if (!isNew && !z.uuid().safeParse(id).success) notFound();

  const db = createSupabaseAdmin();
  const [{ data: cats }, productRes] = await Promise.all([
    db.from('categories').select('*').eq('kind', 'category').order('sort_order'),
    isNew ? Promise.resolve({ data: null }) : db.from('products').select('*, product_images(*), product_variants(*)').eq('id', id).maybeSingle(),
  ]);
  const p = productRes.data as Product | null;
  if (!isNew && !p) notFound();
  const categories = (cats as Category[]) ?? [];

  return (
    <div className="stack">
      <p><Link className="link" href="/admin/products">← All products</Link></p>
      <h1>{isNew ? 'Add product' : `Edit: ${p!.name}`}</h1>
      {!isNew && p!.is_active && <p><Link className="link" href={`/product/${p!.slug}`}>View on site</Link></p>}
      {isNew ? (
        <p className="notice" role="note">
          <strong>Step 1 of 2:</strong> fill in the details and click <strong>Save product</strong>. The next screen lets you add <strong>photos</strong> and <strong>sizes &amp; colours</strong>.
        </p>
      ) : (
        <nav aria-label="Jump to section" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a className="btn" href="#images-title">Photos ({p!.product_images.length})</a>
          <a className="btn" href="#variants-title">Sizes &amp; colours ({p!.product_variants.length})</a>
        </nav>
      )}

      <form action={saveProduct} className="form card" style={{ maxWidth: 760 }}>
        {!isNew && <input type="hidden" name="id" value={p!.id} />}
        <div className="form-row">
          <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" required defaultValue={p?.name} /></div>
          <div className="field"><label htmlFor="slug">URL slug</label><input id="slug" name="slug" required pattern="[a-z0-9-]+" defaultValue={p?.slug} aria-describedby="slug-hint" /><p id="slug-hint" className="hint">e.g. soft-touch-tee → /product/soft-touch-tee</p></div>
        </div>
        <div className="field"><label htmlFor="summary">One-line summary (shown on cards)</label><input id="summary" name="summary" defaultValue={p?.summary ?? ''} /></div>
        <div className="field"><label htmlFor="description">Description</label><textarea id="description" name="description" defaultValue={p?.description ?? ''} /></div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="category_id">Category</label>
            <select id="category_id" name="category_id" defaultValue={p?.category_id ?? ''}>
              <option value="">None</option>
              {categories.map((c) => {
                const parent = categories.find((x) => x.id === c.parent_id);
                return <option key={c.id} value={c.id}>{parent ? `${parent.name} › ${c.name}` : c.name}</option>;
              })}
            </select>
          </div>
          <div className="field"><label htmlFor="price_cents">Price</label><input id="price_cents" name="price_cents" inputMode="decimal" required defaultValue={cents(p?.price_cents)} /></div>
        </div>
        <div className="field"><label htmlFor="compare_at_cents">“Was” price (optional — puts the product in Sale)</label><input id="compare_at_cents" name="compare_at_cents" inputMode="decimal" defaultValue={cents(p?.compare_at_cents)} /></div>
        <div className="form-row">
          <div className="field"><label htmlFor="fabric">Fabric</label><input id="fabric" name="fabric" defaultValue={p?.fabric ?? ''} /></div>
          <div className="field"><label htmlFor="fit">Fit</label><input id="fit" name="fit" defaultValue={p?.fit ?? ''} aria-describedby="fit-hint" /><p id="fit-hint" className="hint">Start with Relaxed / Regular / Slim / Oversized / Wide so the fit filter finds it.</p></div>
        </div>
        <div className="field"><label htmlFor="sensory_notes">Sensory details (one per line)</label><textarea id="sensory_notes" name="sensory_notes" defaultValue={p?.sensory_notes.join('\n') ?? ''} aria-describedby="sn-hint" /><p id="sn-hint" className="hint">Describe features only (e.g. “Tagless”, “Flat seams”). Do not make medical claims.</p></div>
        <div className="field"><label htmlFor="care">Care</label><textarea id="care" name="care" defaultValue={p?.care ?? ''} /></div>
        <div className="field"><label htmlFor="weight_grams">Packed weight in grams (optional)</label><input id="weight_grams" name="weight_grams" inputMode="numeric" pattern="[0-9]*" defaultValue={p?.weight_grams ?? ''} aria-describedby="wg-hint" /><p id="wg-hint" className="hint">Weigh one item folded in its mailer. Used for Shippit postage. Empty = 400 g.</p></div>
        <div className="field"><label htmlFor="delivery_info">Delivery note</label><input id="delivery_info" name="delivery_info" defaultValue={p?.delivery_info ?? ''} /></div>
        <div className="field"><label htmlFor="size_guide">Size guide</label><textarea id="size_guide" name="size_guide" defaultValue={p?.size_guide ?? ''} /></div>
        <fieldset style={{ border: 'none', padding: 0, display: 'flex', gap: 20, flexWrap: 'wrap' }}>
          <legend className="label">Visibility</legend>
          <label className="checkbox"><input type="checkbox" name="is_active" defaultChecked={p?.is_active} /><span>Live on site</span></label>
          <label className="checkbox"><input type="checkbox" name="is_featured" defaultChecked={p?.is_featured} /><span>Featured on home</span></label>
          <label className="checkbox"><input type="checkbox" name="is_new" defaultChecked={p?.is_new} /><span>New arrival</span></label>        </fieldset>
        <fieldset style={{ border: 'none', padding: 0, display: 'grid', gap: 10 }}>
          <legend className="label">GOTS organic certification</legend>
          <label className="checkbox"><input type="checkbox" name="gots_certified" defaultChecked={p?.gots_certified} /><span>This product is GOTS certified</span></label>
          <div className="field">
            <label htmlFor="gots_details">Certifier and licence number</label>
            <input id="gots_details" name="gots_details" maxLength={300} defaultValue={p?.gots_details ?? ''} placeholder="e.g. Certified by [certifier], licence [number]" aria-describedby="gots-hint" />
            <p id="gots-hint" className="hint">Only tick this for products covered by a GOTS certificate. Customers see the label on this product only, never site-wide.</p>
          </div>
        </fieldset>
        <button className="btn btn-primary">Save product</button>
      </form>

      {!isNew && p && (
        <>
          <section className="card stack" aria-labelledby="variants-title">
            <h2 id="variants-title" style={{ fontSize: 22 }}>Sizes &amp; colours (variants)</h2>
            <p className="hint">Each size/colour combination has its own SKU and stock count.</p>
            <div className="table-wrap">
              <div aria-hidden="true" style={{ ...VARIANT_GRID, background: 'var(--linen)', fontWeight: 600 }}>
                <span>SKU</span><span>Size</span><span>Colour</span><span>Hex</span><span>Stock</span><span>Live</span><span />
              </div>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                  {[...p.product_variants].sort((a, b) => a.sku.localeCompare(b.sku)).map((v) => (
                    <li key={v.id} style={{ borderTop: '1px solid var(--line)' }}>
                        <form action={saveVariant} style={VARIANT_GRID} aria-label={`Variant ${v.sku}`}>
                          <input type="hidden" name="id" value={v.id} />
                          <input type="hidden" name="product_id" value={p.id} />
                          <input name="sku" defaultValue={v.sku} aria-label="SKU" />
                          <input name="size" defaultValue={v.size} aria-label="Size" />
                          <input name="color" defaultValue={v.color} aria-label="Colour" />
                          <input name="color_hex" defaultValue={v.color_hex ?? ''} aria-label="Colour hex code" />
                          <input name="stock" type="number" min={0} defaultValue={v.stock} aria-label="Stock" />
                          <input type="checkbox" name="is_active" defaultChecked={v.is_active} aria-label="Live" style={{ width: 20, height: 20 }} />
                          <span style={{ display: 'flex', gap: 8 }}>
                            <button className="btn btn-secondary btn-small">Save</button>
                            <button className="btn btn-danger btn-small" formAction={deleteVariant}>Delete</button>
                          </span>
                        </form>
                    </li>
                  ))}
              </ul>
            </div>
            <form action={saveVariant} className="form" style={{ maxWidth: 'none' }}>
              <h3 style={{ fontSize: 18 }}>Add a variant</h3>
              <input type="hidden" name="product_id" value={p.id} />
              <div className="form-row">
                <div className="field"><label htmlFor="nv-sku">SKU</label><input id="nv-sku" name="sku" required /></div>
                <div className="field"><label htmlFor="nv-size">Size</label><input id="nv-size" name="size" required /></div>
              </div>
              <div className="form-row">
                <div className="field"><label htmlFor="nv-color">Colour</label><input id="nv-color" name="color" required /></div>
                <div className="field"><label htmlFor="nv-hex">Colour code (optional)</label><input id="nv-hex" name="color_hex" placeholder="#c9b99a" /></div>
              </div>
              <div className="form-row">
                <div className="field"><label htmlFor="nv-stock">Stock</label><input id="nv-stock" name="stock" type="number" min={0} defaultValue={0} /></div>
                <label className="checkbox" style={{ alignSelf: 'end' }}><input type="checkbox" name="is_active" defaultChecked /><span>Live</span></label>
              </div>
              <button className="btn btn-secondary">Add variant</button>
            </form>
          </section>

          <section className="card stack" aria-labelledby="images-title">
            <h2 id="images-title" style={{ fontSize: 22 }}>Photos</h2>
            {p.product_images.length === 0 && <p className="hint">No photos yet — the site shows a labelled placeholder.</p>}
            <ul style={{ listStyle: 'none', padding: 0, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {[...p.product_images].sort((a, b) => a.sort_order - b.sort_order).map((img) => (
                <li key={img.id} style={{ width: 160 }}>
                  <img src={img.url} alt={img.alt} style={{ width: 160, aspectRatio: '4/5', objectFit: 'cover', borderRadius: 8 }} />
                  <p className="hint">{img.alt}</p>
                  <form action={deleteImage}>
                    <input type="hidden" name="id" value={img.id} /><input type="hidden" name="product_id" value={p.id} />
                    <button className="link-button" style={{ color: 'var(--error)' }}>Remove<span className="visually-hidden"> photo {img.alt}</span></button>
                  </form>
                </li>
              ))}
            </ul>
            <form action={uploadImage} className="form">
              <input type="hidden" name="product_id" value={p.id} />
              <div className="field"><label htmlFor="file">Photo (JPG, PNG, WebP or AVIF, up to 5 MB)</label><input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required /></div>
              <div className="field"><label htmlFor="alt">Describe the photo (alt text)</label><input id="alt" name="alt" required placeholder="e.g. Sand tee, front view, on a hanger" /></div>
              <button className="btn btn-secondary">Upload photo</button>
            </form>
          </section>

          <form action={deleteProduct} className="card stack">
            <input type="hidden" name="id" value={p.id} />
            <h2 style={{ fontSize: 20 }}>Delete product</h2>
            <p className="hint">Permanent. To take a product off sale but keep its history, untick “Live on site” instead.</p>
            <button className="btn btn-danger">Delete {p.name}</button>
          </form>
        </>
      )}
    </div>
  );
}
