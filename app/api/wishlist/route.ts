import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServer } from '@/lib/supabase/server';
import { isSameOrigin } from '@/lib/security';

const schema = z.object({
  productId: z.uuid().optional(),
  productIds: z.array(z.uuid()).max(200).optional(),
  action: z.enum(['add', 'remove', 'merge']),
});

/** Signed-in wishlist. Uses the user's own session, so RLS limits writes to their rows. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const supabase = await createSupabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: 'Sign in to save to your account.' }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const { productId, productIds, action } = parsed.data;
  const uid = auth.user.id;

  if (action === 'add' && productId) {
    await supabase.from('wishlist_items').upsert({ user_id: uid, product_id: productId }, { onConflict: 'user_id,product_id' });
  } else if (action === 'remove' && productId) {
    await supabase.from('wishlist_items').delete().eq('user_id', uid).eq('product_id', productId);
  } else if (action === 'merge' && productIds?.length) {
    await supabase
      .from('wishlist_items')
      .upsert(productIds.map((id) => ({ user_id: uid, product_id: id })), { onConflict: 'user_id,product_id', ignoreDuplicates: true });
  }

  const { data } = await supabase.from('wishlist_items').select('product_id').eq('user_id', uid);
  return NextResponse.json({ productIds: (data ?? []).map((r) => r.product_id) });
}
