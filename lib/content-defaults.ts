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
  // Shown in capitals in the top strip. After the launch offer ends: "Free shipping on orders over A$100".
  announcement: 'A little something to celebrate ✨ 40% off + free shipping over A$100',
  business_name: 'RAAGI',
  business_abn: '53 528 564 753',
  contact_email: 'ask@raagi.com.au',
  contact_phone: '0416 891 136',
  // WhatsApp number in international format, digits only (used for the wa.me link). Blank hides it.
  contact_whatsapp: '61416891136',
  contact_address: '45 Rothon Drive, Rochedale South QLD 4123, Australia',
  business_hours: 'Mon–Fri, 9am–5pm AEST',
  // Full https:// links to RAAGI's profiles. Blank hides the link.
  social_instagram: '',
  social_facebook: '',
  social_pinterest: '',
  social_tiktok: '',
  newsletter_consent_text:
    'Yes, email me about new collections and offers from RAAGI. I can unsubscribe at any time using the link in every email.',

  // ── Home ──
  // Set by the video uploader in Admin → Content (not a free-text field).
  hero_video_url: '',
  hero_title: 'Designed for calmer days.',
  hero_text:
    'Clothing designed with ADHD and sensory needs in mind: soft fabrics, tagless labels, flat seams and simple choices.',
  home_story_title: 'More than just clothing.',
  home_story_text:
    'I grew up in South India wearing soft cotton and breezy linen, and I never forgot how good it felt. I started RAAGI to bring those breathable fabrics to everyone in Australia, for the hottest summers and for sensitive skin that’s still looking for clothes that feel right. – Varsha',
  materials_teaser_title: 'Fabric you can check before you buy.',
  materials_teaser_text:
    'Every product page lists the fabric, fit, seams, labels and care, so you know how a piece is made before it arrives.',
  // The home promotion box is hidden while the headline is blank.
  // Launch offer text, for when the 40% discount is switched on:
  //   title: 40% off to celebrate our launch
  //   text:  Celebrate our launch with 40% off everything, taken off automatically at checkout. The offer ends on [end date] or when stocks run out, whichever comes first.
  promo_eyebrow: 'Launch offer',
  promo_title: '',
  promo_text: '',
  promo_link_label: 'Shop the collection',
  promo_link_href: '/shop',

  // ── Pages ──
  page_about: `Hi, I’m Varsha.

## Where it started
I grew up in South India, where the days are long, hot and humid, and cotton and linen are simply part of life. All through my childhood I wore soft cotton that got softer with every wash, and light linen that let the breeze through on the hottest afternoons. I didn’t realise it then, but it was a luxury: clothes that felt like almost nothing, and let my skin breathe.

## Coming to Brisbane
When I came to Brisbane, the summers felt familiar. The clothes didn’t. Almost everything I found was polyester, which holds heat and sweat against your skin and can leave you itchy and uncomfortable all day.

## Why RAAGI
I missed the clothes I grew up in, and I kept thinking that everyone here deserved to know that feeling too. So I started RAAGI, to bring the breathable cotton and linen of my childhood to everyone in Australia.

## Who it’s for
Most of all, RAAGI is for anyone with sensitive skin who has spent years trying things on, reading labels and still not finding clothes that feel right. If that’s you, I made RAAGI with you in mind. I hope you finally find clothes your skin can rest in.`,

  page_materials: `## Our fabrics
Every RAAGI piece is made from 100% cotton or 100% linen: natural fibres that breathe and absorb sweat.

## Organic cotton
Part of our range is GOTS certified organic. Look for the GOTS label on the product page. Only products that show it are certified.

## What you will find on every product page
- Fabric composition
- Fit and how it sits on the body
- Care instructions for that item`,

  page_faq: `## Our clothes

Q: What are your clothes made from?
A: Every RAAGI piece is made from 100% cotton or 100% linen. The fabric is listed on each product page.

Q: Are your clothes good for sensitive skin?
A: Cotton and linen are natural fibres that breathe and absorb sweat, so many people with sensitive skin find them more comfortable than synthetics like polyester. Everyone’s skin is different, so check the fabric details on each product page. We recommend washing new clothes before you first wear them.

Q: Are your clothes organic?
A: Part of our range is GOTS certified organic. Look for the GOTS label on the product page. Only products that show it are certified.

Q: How do I care for my clothes?
A: Each product page has care instructions for that item.

## Orders and payment

Q: How can I pay?
A: We accept card payments through our secure payment provider, Stripe. We don’t offer cash on delivery.

Q: Do your prices include GST?
A: RAAGI isn’t registered for GST, so no GST is added. The price you see is the price you pay.

## Delivery

Q: How much does shipping cost?
A: Standard shipping within Australia is A$10, and it’s free on orders over A$100 after any discount.

Q: How long will my order take?
A: We dispatch within 2 business days with Australia Post. Delivery usually takes 3–6 business days in Queensland and 4–12 business days elsewhere, depending on your state. Regional and remote areas may take a few extra days. Your estimated delivery date is shown at checkout.

Q: Can I choose where my parcel is left?
A: Yes. At checkout, choose “Leave in a safe place” or “Signature required”.

Q: Do you ship outside Australia?
A: Our checkout delivers within Australia only. Message us on Instagram, Facebook or WhatsApp, or email ask@raagi.com.au, and we’ll quote shipping to your country.

Q: My parcel hasn’t arrived. What should I do?
A: If it hasn’t arrived within the estimated delivery time, let us know. We’ll follow it up with Australia Post, and if it’s lost, we’ll refund you or send a replacement.

Q: My parcel arrived damaged. What should I do?
A: Submit a claim through the returns form on our website, with your order number and photos, ideally within 3 days of delivery. We’ll send you a prepaid return label, then a refund or replacement, whichever you prefer.

## Exchanges and returns

Q: Can I return something if I change my mind?
A: We don’t accept change-of-mind returns, but you can exchange an item for a different size within 7 days of delivery.

Q: How do I exchange for a different size?
A: Use the returns form on our website within 7 days of delivery. The item must be unworn, unwashed, with tags attached and in its original packaging. You pay to post it back, and we pay to send you the new size.

Q: Can I exchange for a different colour?
A: No. Exchanges are for a different size of the same item only.

Q: What if my item is faulty or you sent the wrong one?
A: Submit a claim through the returns form with photos. We’ll send a prepaid return label, and once the item is back with us, we’ll refund you or send a replacement if it’s in stock, whichever you prefer.

Q: How will I get my refund?
A: You choose RAAGI wallet credit or a refund to your original payment method. We process it within 2 business days of receiving your item. Card refunds can take a further 5–10 business days to appear, depending on your bank.

## Cancelling or changing an order

Q: Can I cancel my order?
A: Yes, any time before it’s dispatched, for a full refund. Use the Cancel order button on your order page, or email ask@raagi.com.au. Once your order is dispatched, it can’t be cancelled.

Q: Can I change my order?
A: You can change the size, colour or delivery address before dispatch. Use the Request a change button on your order page, or email us.

Q: What if an item sells out just as I pay?
A: We’ll email you right away and automatically refund that item to your original payment method.

## Launch offer

Q: How does the launch offer work?
A: Everything is 40% off, taken off automatically at checkout. You don’t need a code, and there’s no minimum spend. The offer ends on [PLACEHOLDER: end date, 2 months after launch] or when stocks run out, whichever comes first. Free shipping applies when your total after the discount is over A$100.

## Contact

Q: How can I contact you?
A: Email ask@raagi.com.au, call or WhatsApp 0416 891 136, or message us on Instagram or Facebook. We reply within 1 business day, Monday to Friday, 9am to 5pm AEST.`,

  page_contact_intro:
    'Questions about sizing, fabric or an order? Send us a message and we’ll reply within 1 business day, Monday to Friday, 9am to 5pm AEST.',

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
  { title: 'Business & contact', keys: ['business_name', 'business_abn', 'contact_email', 'contact_phone', 'contact_whatsapp', 'contact_address', 'business_hours'] },
  { title: 'Social links (leave blank to hide)', keys: ['social_instagram', 'social_facebook', 'social_pinterest', 'social_tiktok'] },
  { title: 'Announcement & newsletter', keys: ['announcement', 'newsletter_consent_text'] },
  { title: 'Home page', keys: ['hero_title', 'hero_text', 'home_story_title', 'home_story_text', 'materials_teaser_title', 'materials_teaser_text'] },
  { title: 'Home promotion', keys: ['promo_eyebrow', 'promo_title', 'promo_text', 'promo_link_label', 'promo_link_href'] },
  { title: 'Pages', keys: ['page_about', 'page_materials', 'page_faq', 'page_contact_intro', 'page_shipping_returns', 'page_privacy', 'page_terms', 'page_store_policy'] },
];
