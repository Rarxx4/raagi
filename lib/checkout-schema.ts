import { z } from 'zod';
import { AU_STATE_CODES } from '@/lib/delivery';

/** Shared by the checkout form (client) and /api/checkout (server). The server always re-validates. */
export const addressFields = z.object({
  fullName: z.string().trim().min(1, 'Enter the recipient’s full name.').max(100),
  line1: z.string().trim().min(1, 'Enter the street address.').max(200),
  line2: z.string().trim().max(200).optional().or(z.literal('')),
  city: z.string().trim().min(1, 'Enter the town or city.').max(100),
  region: z.string().trim().max(100).optional().or(z.literal('')),
  postalCode: z.string().trim().min(2, 'Enter the postcode / ZIP.').max(20),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, 'Choose a country.'),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[0-9+()\-\s]*$/, 'Phone can contain digits, spaces, + ( ) and - only.')
    .optional()
    .or(z.literal('')),
});

/** Australia: the state is needed for the delivery estimate, and postcodes are 4 digits. */
export function australianAddressRules(a: { country: string; region?: string; postalCode: string }, ctx: z.RefinementCtx) {
  if (a.country === 'AU') {
    if (!AU_STATE_CODES.includes((a.region ?? '').toUpperCase())) {
      ctx.addIssue({ code: 'custom', path: ['region'], message: 'Choose your state or territory.' });
    }
    if (!/^\d{4}$/.test(a.postalCode)) {
      ctx.addIssue({ code: 'custom', path: ['postalCode'], message: 'Enter a 4-digit postcode.' });
    }
  }
}

export const addressSchema = addressFields.superRefine(australianAddressRules);
export type AddressInput = z.infer<typeof addressSchema>;

export const checkoutSchema = z.object({
  lines: z
    .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(10) }))
    .min(1, 'Your bag is empty.')
    .max(30),
  discountCode: z.string().trim().max(32).optional().nullable(),
  email: z.email('Enter a valid email address for your receipt.').max(254),
  address: addressSchema,
  saveAddress: z.boolean().optional(),
  /** Where the courier may leave the parcel. Default: a safe place. */
  deliveryPreference: z.enum(['safe_place', 'signature']).default('safe_place'),
  /** An earlier unpaid checkout from this browser, to cancel and un-reserve. */
  replacesOrderId: z.uuid().optional().nullable(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;
