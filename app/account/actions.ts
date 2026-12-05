'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createSupabaseServer, createSupabaseAdmin } from '@/lib/supabase/server';
import { getSessionUser } from '@/lib/auth';
import { addressFields, australianAddressRules } from '@/lib/checkout-schema';
import type { FormState } from '@/app/actions/public';

async function mustUser() {
  const user = await getSessionUser();
  if (!user) throw new Error('Not signed in');
  return user;
}

export async function updateName(_: FormState, form: FormData): Promise<FormState> {
  const user = await mustUser();
  const parsed = z.string().trim().min(1, 'Enter your name.').max(100).safeParse(form.get('fullName'));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, errors: { fullName: parsed.error.issues[0].message } };
  // Only the name column is ever written here — never role.
  await createSupabaseAdmin().from('profiles').update({ full_name: parsed.data }).eq('id', user.id);
  revalidatePath('/account');
  return { ok: true, message: 'Saved.' };
}

export async function saveAddress(_: FormState, form: FormData): Promise<FormState> {
  const user = await mustUser();
  const parsed = addressFields.extend({ label: z.string().trim().max(40).optional() }).superRefine(australianAddressRules).safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return { ok: false, message: 'Please check the highlighted fields.', errors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  const id = String(form.get('id') ?? '');
  const a = parsed.data;
  const row = {
    user_id: user.id,
    label: a.label || null,
    full_name: a.fullName,
    line1: a.line1,
    line2: a.line2 || null,
    city: a.city,
    region: a.region || null,
    postal_code: a.postalCode,
    country: a.country,
    phone: a.phone || null,
  };
  // User-scoped client: RLS guarantees a user can only touch their own addresses.
  const supabase = await createSupabaseServer();
  const { error } = id ? await supabase.from('addresses').update(row).eq('id', id) : await supabase.from('addresses').insert(row);
  if (error) return { ok: false, message: 'Could not save the address. Please try again.' };
  revalidatePath('/account/addresses');
  return { ok: true, message: 'Address saved.' };
}

export async function deleteAddress(form: FormData) {
  await mustUser();
  const id = z.uuid().parse(form.get('id'));
  const supabase = await createSupabaseServer();
  await supabase.from('addresses').delete().eq('id', id);
  revalidatePath('/account/addresses');
}

export async function setDefaultAddress(form: FormData) {
  const user = await mustUser();
  const id = z.uuid().parse(form.get('id'));
  const supabase = await createSupabaseServer();
  await supabase.from('addresses').update({ is_default: false }).eq('user_id', user.id);
  await supabase.from('addresses').update({ is_default: true }).eq('id', id);
  revalidatePath('/account/addresses');
}
