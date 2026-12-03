export const CURRENCY = (process.env.NEXT_PUBLIC_CURRENCY || 'usd').toLowerCase();

export function formatMoney(cents: number, currency = CURRENCY): string {
  return new Intl.NumberFormat('en', { style: 'currency', currency: currency.toUpperCase() }).format(
    cents / 100,
  );
}
