export type Category = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  kind: 'category' | 'new' | 'sale' | 'plus';
  sort_order: number;
  is_active: boolean;
  parent_id: string | null;
};

export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string;
  cover_url: string | null;
  cover_alt: string | null;
  author: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

/** Size display order everywhere (filters, product page). */
export const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL', '5XL', 'One size'];
export const sizeSort = (a: string, b: string) => {
  const ia = SIZE_ORDER.indexOf(a), ib = SIZE_ORDER.indexOf(b);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
};

export type Variant = {
  id: string;
  product_id: string;
  sku: string;
  size: string;
  color: string;
  color_hex: string | null;
  stock: number;
  is_active: boolean;
};

export type ProductImage = { id: string; url: string; alt: string; sort_order: number };

export type Product = {
  id: string;
  slug: string;
  name: string;
  summary: string | null;
  description: string | null;
  category_id: string | null;
  price_cents: number;
  compare_at_cents: number | null;
  fabric: string | null;
  fit: string | null;
  sensory_notes: string[];
  care: string | null;
  delivery_info: string | null;
  size_guide: string | null;
  is_active: boolean;
  is_featured: boolean;
  is_new: boolean;
  weight_grams?: number | null;
  gots_certified?: boolean;
  gots_details?: string | null;
  is_plus_size: boolean;
  created_at: string;
  product_images: ProductImage[];
  product_variants: Variant[];
};

export type ShippingRate = {
  id: string;
  region: string;
  label: string;
  countries: string[];
  price_cents: number;
  free_over_cents: number | null;
  est_days_min: number;
  est_days_max: number;
};

/** What the browser keeps in its cart: identifiers and quantities only — never prices. */
export type CartLine = { variantId: string; quantity: number };

export type QuoteLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  size: string;
  color: string;
  sku: string;
  imageUrl: string | null;
  unitPriceCents: number;
  requestedQuantity: number;
  quantity: number;
  stock: number;
  lineTotalCents: number;
  issue: string | null;
};

export type Quote = {
  currency: string;
  lines: QuoteLine[];
  subtotalCents: number;
  discountCents: number;
  discountCode: string | null;
  discountMessage: string | null;
  shippingCents: number;
  shippingRegion: string | null;
  shippingLabel: string | null;
  shippingEstimate: string | null;
  totalCents: number;
  issues: string[];
};

export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'needs_attention'
  | 'fulfilled'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  paid: 'Paid',
  needs_attention: 'Needs attention',
  fulfilled: 'Packed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};
