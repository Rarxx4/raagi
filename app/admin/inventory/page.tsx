import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { setStock } from '@/app/admin/actions';

export default async function Inventory({ searchParams }: { searchParams: Promise<{ low?: string }> }) {
  await requireStaff('inventory:write');
  const { low } = await searchParams;
  let q = createSupabaseAdmin().from('product_variants').select('id, sku, size, color, stock, is_active, products(id, name)').order('stock');
  if (low) q = q.lte('stock', 3);
  const { data } = await q;

  return (
    <div className="stack">
      <h1>Inventory</h1>
      <div className="toolbar">
        <Link className="link" href="/admin/inventory" aria-current={!low ? 'page' : undefined}>All</Link>
        <Link className="link" href="/admin/inventory?low=1" aria-current={low ? 'page' : undefined}>Low / out of stock (3 or fewer)</Link>
      </div>
      <p className="hint">Stock goes down automatically when a payment is confirmed. Every manual change is recorded in the audit log.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Product</th><th scope="col">SKU</th><th scope="col">Size / colour</th><th scope="col">Stock</th></tr></thead>
          <tbody>
            {(data ?? []).map((v) => {
              const prod = v.products as unknown as { id: string; name: string } | null;
              return (
                <tr key={v.id}>
                  <td>{prod ? <Link className="link" href={`/admin/products/${prod.id}`}>{prod.name}</Link> : '—'}{!v.is_active && ' (hidden)'}</td>
                  <td>{v.sku}</td>
                  <td>{v.size} / {v.color}</td>
                  <td>
                    <form action={setStock} style={{ display: 'flex', gap: 8 }}>
                      <input type="hidden" name="id" value={v.id} />
                      <input name="stock" type="number" min={0} defaultValue={v.stock} aria-label={`Stock for ${v.sku}`} style={{ width: 100 }} />
                      <button className="btn btn-secondary btn-small">Set</button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
