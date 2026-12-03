import type { Metadata } from 'next';
import { getSessionUser } from '@/lib/auth';
import { getShippingRates } from '@/lib/catalog';
import { createSupabaseServer } from '@/lib/supabase/server';
import { CheckoutForm, type SavedAddress } from '@/components/CheckoutForm';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const [{ cancelled }, user, rates] = await Promise.all([searchParams, getSessionUser(), getShippingRates()]);

  let addresses: SavedAddress[] = [];
  if (user) {
    const supabase = await createSupabaseServer();
    const { data } = await supabase.from('addresses').select('*').order('is_default', { ascending: false });
    addresses = (data ?? []).map((a) => ({
      id: a.id,
      label: a.label,
      fullName: a.full_name,
      line1: a.line1,
      line2: a.line2 ?? '',
      city: a.city,
      region: a.region ?? '',
      postalCode: a.postal_code,
      country: a.country,
      phone: a.phone ?? '',
    }));
  }

  const countries = [...new Set(rates.flatMap((r) => r.countries))].sort();
  const regionByCountry: Record<string, string> = {};
  for (const r of rates) for (const c of r.countries) regionByCountry[c] ??= r.region;

  return (
    <div className="container">
      <header className="page-head">
        <h1>Checkout</h1>
      </header>
      {cancelled && (
        <p className="notice notice-warn" role="status" style={{ marginBottom: 20 }}>
          Payment was not completed and you have not been charged. Your bag is saved — you can try again below.
        </p>
      )}
      <CheckoutForm email={user?.email ?? ''} signedIn={!!user} addresses={addresses} countries={countries} regionByCountry={regionByCountry} />
    </div>
  );
}
