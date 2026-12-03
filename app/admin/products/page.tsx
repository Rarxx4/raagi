import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { formatMoney } from '@/lib/money';

export default async function AdminProducts() {
  await requireStaff('products:write');
  const { data: products } = await createSupabaseAdmin()
    .from('products')
    .select('id, name, slug, price_cents, is_active, is_featured, is_new, categories(name), product_variants(stock)')
    .order('created_at', { ascending: false });

  return (
    <div className="stack">
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <h1>Products</h1>
        <Link href="/admin/products/new" className="btn btn-primary">Add product</Link>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Name</th><th scope="col">Category</th><th scope="col">Price</th><th scope="col">Stock</th><th scope="col">Status</th></tr></thead>
          <tbody>
            {(products ?? []).map((p) => {
              const stock = (p.product_variants as { stock: number }[]).reduce((n, v) => n + v.stock, 0);
              const cat = p.categories as unknown as { name: string } | null;
              return (
                <tr key={p.id}>
                  <td><Link className="link" href={`/admin/products/${p.id}`}>{p.name}</Link></td>
                  <td>{cat?.name ?? '—'}</td>
                  <td>{formatMoney(p.price_cents)}</td>
                  <td>{stock}</td>
                  <td>
                    <span className={`status ${p.is_active ? 'status-paid' : ''}`}>{p.is_active ? 'Live' : 'Hidden'}</span>
                    {p.is_featured && ' · Featured'}{p.is_new && ' · New'}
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
