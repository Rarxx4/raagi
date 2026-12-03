import type { Metadata } from 'next';
import { getActiveProducts } from '@/lib/catalog';
import { getSessionUser } from '@/lib/auth';
import { createSupabaseServer } from '@/lib/supabase/server';
import { WishlistView } from '@/components/WishlistView';

export const metadata: Metadata = { title: 'Wishlist', robots: { index: false } };

export default async function WishlistPage() {
  const [products, user] = await Promise.all([getActiveProducts(), getSessionUser()]);
  let accountIds: string[] = [];
  if (user) {
    const supabase = await createSupabaseServer();
    const { data } = await supabase.from('wishlist_items').select('product_id');
    accountIds = (data ?? []).map((r) => r.product_id);
  }
  return (
    <div className="container" style={{ paddingBottom: 80 }}>
      <header className="page-head">
        <h1>Wishlist</h1>
        <p className="lead">{user ? 'Saved to your account.' : 'Saved on this device. Sign in to keep your wishlist across devices.'}</p>
      </header>
      <WishlistView products={products} accountIds={accountIds} signedIn={!!user} />
    </div>
  );
}
