import type { Metadata } from 'next';
import { getSessionUser } from '@/lib/auth';
import { getDeliveryZones, getShippingRates } from '@/lib/catalog';
import { createSupabaseServer } from '@/lib/supabase/server';
import { CheckoutForm, type SavedAddress } from '@/components/CheckoutForm';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ cancelled?: string; order?: string }> }) {
  const [{ cancelled, order }, user, rates, zones] = await Promise.all([searchParams, getSessionUser(), getShippingRates(), getDeliveryZones()]);
  const cancelledOrderId = cancelled && order && /^[0-9a-f-]{36}$/i.test(order) ? order : null;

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
      <CheckoutForm
        email={user?.email ?? ''} signedIn={!!user} addresses={addresses} countries={countries} regionByCountry={regionByCountry}
        zones={zones.map((z) => ({ country: z.country, region_code: z.region_code, label: z.label, days_min: z.days_min, days_max: z.days_max }))}
        cancelledOrderId={cancelledOrderId}
      />
    </div>
  );
}
