/**
 * Default site copy. Anything Raagi has not supplied yet is marked [PLACEHOLDER].
 * The owner can override every key in Admin → Content (stored in the site_content
 * table). These defaults are only used for keys that have never been edited.
 *
 * Formatting for long text: blank line = new paragraph, "## " = heading,
 * "- " = bullet, "Q: " / "A: " = FAQ question/answer pair.
 */
export const CONTENT_DEFAULTS = {
  // ── Global ──
  announcement: 'Free shipping over a set amount — [PLACEHOLDER: confirm threshold and regions]',
  business_name: '[PLACEHOLDER: registered business name]',
  contact_email: '[PLACEHOLDER: support email]',
  contact_phone: '[PLACEHOLDER: phone number, or delete this line]',
  contact_address: '[PLACEHOLDER: business / returns address]',
  business_hours: '[PLACEHOLDER: e.g. Mon–Fri, 9am–5pm]',
  social_instagram: '',
  social_pinterest: '',
  social_tiktok: '',
  newsletter_consent_text:
    'Yes, email me about new collections and offers from Raagi. I can unsubscribe at any time using the link in every email.',

  // ── Home ──
  // Set by the video uploader in Admin → Content (not a free-text field).
  hero_video_url: '',
  hero_title: 'Designed for calmer days.',
  hero_text:
    'Clothing designed with ADHD and sensory needs in mind: soft fabrics, tagless labels, flat seams and simple choices.',
  home_story_title: 'More than just clothing.',
  home_story_text:
    'Raagi started from a simple idea: getting dressed should not be another obstacle in your day. [PLACEHOLDER: 2–3 sentence brand story from the founders.]',
  materials_teaser_title: 'Fabric you can check before you buy.',
  materials_teaser_text:
    'Every product page lists the fabric, fit, seams, labels and care, so you know how a piece is made before it arrives.',
  promo_eyebrow: 'Launch offer',
  promo_title: '[PLACEHOLDER: promotion headline]',
  promo_text: '[PLACEHOLDER: one sentence describing the offer and its end date. Create the matching code in Admin → Discounts.]',
  promo_link_label: 'Shop the collection',
  promo_link_href: '/shop',

  // ── Pages ──
  page_about: `## Why Raagi exists
[PLACEHOLDER: the founders' story — who started Raagi, and why.]

## What we design for
Many people with ADHD notice clothing more than others do: scratchy labels, stiff seams, waistbands that dig in, and a wardrobe with too many decisions in it.

We design pieces that are predictable, comfortable and easy to put together.

- Tagless, printed labels
- Flat or covered seams
- Short, clear product information

## A note on claims
Raagi clothing is designed for comfort. It is not a medical product and is not intended to treat or manage any condition.`,

  page_materials: `## How we choose fabric
[PLACEHOLDER: describe sourcing and fabric choices. Only list certifications you can document.]

## What you will find on every product page
- Fabric composition
- Fit and how it sits on the body
- Sensory details: labels, seams, waistbands, closures
- Care instructions

## Care
[PLACEHOLDER: general care advice.]`,

  page_faq: `Q: How do sizes run?
A: Each product page has a size guide with measurements. [PLACEHOLDER: add fit advice.]

Q: Are labels printed or sewn in?
A: [PLACEHOLDER: confirm per product. Product pages list the label type.]

Q: How long does delivery take?
A: Delivery estimates are shown in your bag before you pay. See Shipping & Returns for details.

Q: Can I return something?
A: [PLACEHOLDER: return window and conditions.]

Q: Do I need an account to order?
A: No. You can check out as a guest. An account lets you see past orders, save addresses and keep a wishlist.`,

  page_contact_intro:
    'Questions about sizing, fabric or an order? Send us a message and we will reply by email. [PLACEHOLDER: expected reply time.]',

  page_shipping_returns: `## Shipping
[PLACEHOLDER: regions you ship to, carriers, processing time.]

Shipping cost and an estimated delivery time are shown in your bag before you pay.

## Returns
[PLACEHOLDER: return window, item condition, who pays return shipping, how refunds are issued.]

## Exchanges
[PLACEHOLDER: exchange process.]`,

  page_privacy: `## Privacy policy
[PLACEHOLDER: this policy must be written or reviewed for Raagi's business and the regions you sell to (for example GDPR or CCPA). Do not publish this placeholder.]

## What we collect
- Account details you give us (name, email, addresses)
- Order details
- Newsletter consent, if you opt in

## Payments
Card payments are handled by Stripe on Stripe's secure checkout page. Raagi never receives or stores your card number or security code.

## Contact
[PLACEHOLDER: privacy contact.]`,

  page_terms: `## Terms of service
[PLACEHOLDER: terms must be written or reviewed for Raagi. Do not publish this placeholder.]`,

  page_store_policy: `## Store policy
[PLACEHOLDER: pricing errors, order cancellation, stock availability, payment methods, and customer care commitments.]

## Secure payments
Payments are processed by Stripe. Card details are entered on Stripe's hosted page and are never sent to or stored by Raagi.`,
} as const;

export type ContentKey = keyof typeof CONTENT_DEFAULTS;
export const CONTENT_KEYS = Object.keys(CONTENT_DEFAULTS) as ContentKey[];

/** Grouping and labels for Admin → Content */
export const CONTENT_GROUPS: { title: string; keys: ContentKey[] }[] = [
  { title: 'Business & contact', keys: ['business_name', 'contact_email', 'contact_phone', 'contact_address', 'business_hours'] },
  { title: 'Social links (leave blank to hide)', keys: ['social_instagram', 'social_pinterest', 'social_tiktok'] },
  { title: 'Announcement & newsletter', keys: ['announcement', 'newsletter_consent_text'] },
  { title: 'Home page', keys: ['hero_title', 'hero_text', 'home_story_title', 'home_story_text', 'materials_teaser_title', 'materials_teaser_text'] },
  { title: 'Home promotion', keys: ['promo_eyebrow', 'promo_title', 'promo_text', 'promo_link_label', 'promo_link_href'] },
  { title: 'Pages', keys: ['page_about', 'page_materials', 'page_faq', 'page_contact_intro', 'page_shipping_returns', 'page_privacy', 'page_terms', 'page_store_policy'] },
];
