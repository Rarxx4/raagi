# Raagi store

Clothing designed with ADHD and sensory needs in mind. This is the full storefront and admin site.

**Stack:** Next.js 16 (App Router, TypeScript) on Vercel · Supabase (Postgres, Auth with MFA, image storage) · Stripe Checkout (hosted payment page).
The previous static landing page is kept in `legacy-static/` for reference. It isn't served.

---

## 1. What's included

| Area | Where |
|---|---|
| Home: intro, Shop buttons, featured, new arrivals, story, materials, promotion, newsletter | `app/page.tsx` |
| Shop with categories, search, filters (size, colour, fit, price, in stock) and sort | `app/shop/…`, `components/ShopView.tsx` |
| Product page: gallery (manual only), price, sizes and colours with live stock, size guide, fabric, fit, sensory details, care, delivery, quantity, add to bag, wishlist | `app/product/[slug]` |
| Bag: change quantity, remove, discount code, shipping estimate, order summary. Saved on the device, so it survives leaving and coming back | `app/cart`, `lib/cart-store.ts` |
| Checkout (guest or signed in, can use saved addresses) → Stripe-hosted payment → confirmation | `app/checkout`, `app/api/checkout` |
| Account: sign in and sign up, orders, addresses, wishlist, two-step verification | `app/account`, `app/auth`, `app/wishlist` |
| Pages: About, Materials, FAQ, Contact (form), Shipping & Returns, Privacy, Terms, Store Policy | `app/(content)/[page]`, `app/contact` |
| Newsletter with an explicit consent checkbox and a token unsubscribe link | `components/NewsletterForm.tsx`, `app/newsletter/unsubscribe` |
| Admin: dashboard, orders, products (variants and photos), inventory, categories, support, discounts, content, shipping, team roles, newsletter list, audit log | `app/admin/…` |

Typefaces are **Playfair Display** (headings) and **Jost** (body). They carry over from the existing Raagi site and are self-hosted at build time.

## 2. Setup (local)

1. Install Node.js 20 or newer, then run `npm install`.
2. Create a Supabase project at supabase.com, then set up the database:
   - Copy `.env.example` to `.env.local` and fill in the Supabase values, including `SUPABASE_DB_URL` (Supabase → **Connect** → *Session pooler* URI, with your database password).
   - Run `npm run db:setup -- --seed`. It applies every file in `supabase/migrations/` once, in order, then adds the placeholder catalogue: Women, Men and their subcategories, sample products, shipping rates and one blog post.
   - Later schema changes: run `npm run db:setup` again. Only new migrations are applied.
   - Without the script, you can paste each migration file, then `supabase/seed.sql`, into the Supabase **SQL Editor** instead.
   - **Authentication → URL configuration:** set the Site URL to your domain, and add `http://localhost:3000/auth/callback` and `https://YOURDOMAIN/auth/callback` to the redirect URLs.
   - **Authentication → Providers → Email:** keep "Confirm email" on.
   - **Authentication → Multi-Factor:** enable TOTP (authenticator app).
3. Create a Stripe account and stay in **test mode** for now.
4. Copy `.env.example` to `.env.local` and fill it in (see section 7).
5. Forward Stripe webhooks to your machine:
   `stripe listen --forward-to localhost:3000/api/stripe/webhook`
   Put the `whsec_…` it prints into `STRIPE_WEBHOOK_SECRET`.
6. Run `npm run dev` and open http://localhost:3000.
7. Test a payment with card `4242 4242 4242 4242`, any future expiry date and any CVC.

## 3. Deployment (Vercel) with a custom domain and HTTPS

1. Push this branch to GitHub. The repo is already linked to the Vercel project `raagi-static`.
2. In Vercel, open **Project → Settings → General** and set Framework Preset to **Next.js**. It used to be a static site.
3. In **Settings → Environment Variables**, add every variable from section 7 for Production. Use **live** Stripe keys only when you are ready to take real orders.
4. In **Settings → Domains**, add `yourdomain.com` and `www.yourdomain.com`. Then at your domain registrar, create the DNS records Vercel shows. This is usually an `A` record for the root domain and a `CNAME` for `www` pointing to `cname.vercel-dns.com`.
5. **HTTPS:** Vercel issues and renews the TLS certificate automatically once DNS resolves. The site also sends a `Strict-Transport-Security` header.
6. Set `NEXT_PUBLIC_SITE_URL=https://yourdomain.com`, and update the Supabase Site URL and redirect URLs to match.
7. In Stripe, go to **Developers → Webhooks → Add endpoint** and enter `https://yourdomain.com/api/stripe/webhook`. Select these events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`.
   Copy the signing secret into `STRIPE_WEBHOOK_SECRET` in Vercel, then redeploy.
8. In Stripe, go to **Settings → Customer emails** and turn on "Successful payments" so customers get receipts.

## 4. First admin (owner) account, securely

The project has no default admin account or password.

1. On the live site, the owner signs up with their own email and a strong password, then confirms the email.
2. On a trusted computer, with `.env.local` holding the production Supabase URL and service-role key, run:
   `npm run grant-role -- owner@yourdomain.com owner`
   Alternatively, run this in the Supabase SQL editor: `update profiles set role='owner' where email='owner@yourdomain.com';`
3. The owner signs in and turns on two-step verification at **Account → Security**.
4. `/admin` now opens. It asks for the 6-digit code once per sign-in.

Add staff later from **Admin → Team**: they sign up first, then you assign a role. Visitors without a staff role see a 404 at `/admin`. Staff without verified MFA are sent to set it up.

| Role | Can do |
|---|---|
| customer | Shop, and manage their own account |
| staff | Products, inventory, categories, orders, support |
| owner | Everything staff can do, plus discounts, site content, shipping rates, team roles, newsletter list and audit log |

You can change the role permissions in `lib/auth.ts` → `PERMISSIONS`.

## 5. Adding products

Go to **Admin → Products → Add product**. Enter the name, URL slug, price, category, fabric, fit, sensory details (one per line), care and size guide, then save. On the product's page:
- **Variants:** add one row per size and colour, each with its own SKU and stock count.
- **Photos:** upload JPG, PNG, WebP or AVIF images up to 5 MB, each with alt text.
- Tick **Live on site** when it's ready.

A **"Was" price** puts the product in Sale. **New arrival** puts it in New Arrivals, and **Plus size** puts it in Plus size.

**Categories and menu** (**Admin → Categories**): the menu is built from this list. Top-level categories (Women, Men, Accessories, …) can contain subcategories, such as Women › Dresses, Tops & T-shirts, Bottoms and Co-ords. Assign each product to its subcategory.

Inside a parent, these collection types show only that parent's products:
- *New arrivals*: products marked New arrival
- *Plus size*: products marked Plus size
- *Sale*: products with a "Was" price

So Women › Plus size shows only women's plus-size pieces. Women and Men open a click-to-open submenu in the header, and the home page shows them under "Shop by category".

## 5b. Blog

Go to **Admin → Blog → Write a post**. Enter a title, URL slug, short summary and the post text (formatting: `## ` for headings, `- ` for bullets). You can add a cover image with alt text. Untick **Published** to keep it as a draft, or set a future date to schedule it. Staff and owners can edit the blog. Posts appear at `/blog`.

## 6. How an item becomes a paid order

1. **Product page → bag.** The bag stores only *variant ID and quantity* in the browser. Adding to the bag does **not** reduce stock.
2. **Bag.** On every change, the browser asks `/api/cart/quote`. The server reads prices, *available* stock (stock minus other shoppers' active holds), discount rules and shipping rates from the database and returns the totals. Prices from the browser are never used.
3. **Delivery details.** The shopper enters an Australian address (state dropdown, 4-digit postcode) and sees an estimated delivery date for their state. `/api/checkout` re-validates everything:
   - It picks the shipping rate from the delivery country.
   - It recomputes the quote, and stops if stock or prices changed.
   - It creates a `pending_payment` order with a price snapshot.
   - **Stock hold:** `hold_stock` reserves the items for **30 minutes** (Stripe's shortest checkout session), so nobody else can buy the last one while this shopper pays. Product pages show held items as unavailable. Coming back from Stripe without paying frees the hold straight away; otherwise it expires on its own.
   - It opens a **Stripe-hosted Checkout** with those exact server prices. Card details are entered only on Stripe and never reach Raagi.
4. **Stripe → webhook.** Stripe calls `/api/stripe/webhook`. The signature is verified, and duplicate events are ignored. The database function `confirm_order_payment` checks that the paid amount, currency and session match the order, and that no *other* shopper holds the items. It locks and decrements stock, releases the hold, counts the discount use, marks the order **paid** and starts the timeline. If anything doesn't match, the order becomes **needs attention** for staff to review. The delivery estimate is set from the customer's state, and the "order confirmed" email is sent.
5. **Confirmation page.** This page only *displays* the status stored in the database, so visiting it proves nothing. It clears the bag once the order is paid.
6. **Admin → Orders → an order.** Staff move it through **Packed → Shipped → Out for delivery → Delivered**:
   - Choose the courier (Australia Post, StarTrack, Sendle, Aramex, CouriersPlease, DHL or Other) and enter the tracking number. The tracking link is filled in automatically.
   - Adjust the estimated delivery dates if needed, and optionally add a note the customer will see.
   - Each step is recorded with its time. Customers see the timeline on **Account → Orders** or, without an account, on **/track** (order number + email). They get an email when the order is confirmed, shipped, out for delivery and delivered (if email is set up).
   - Refunds are made in the Stripe Dashboard and then recorded here.

**Delivery estimates:** **Admin → Shipping → Delivery times by state** holds the business days from payment to delivery for each state. The starting values are placeholders: set them from where you dispatch.

**Couriers (Shippit, automatic):** once `SHIPPIT_API_KEY` is set, every **paid** Australian order is sent to Shippit straight after payment (`lib/shippit.ts`). Shippit chooses the courier. The order gets Shippit's tracking number and tracking link, and **Admin → Orders → an order** shows a *Shipping with Shippit* panel with *Print shipping label* and *Check Shippit now*.
   - Shippit calls `/api/shippit/webhook?token=…` when the parcel moves. Shippit doesn't sign these, so the token must match `SHIPPIT_WEBHOOK_SECRET`, and the site then asks Shippit's API for the real status before changing anything. Progress only moves forward: *Packed* (despatch in progress / ready for pickup) → *Shipped* (in transit) → *Out for delivery* (with driver) → *Delivered* (completed), with the usual customer emails.
   - Problems (failed delivery, lost, damaged, returned, cancelled, bad address) don't change what the customer sees; they show as a warning on the admin order page and in the audit log.
   - Not sent automatically: Stripe **test** payments when Shippit is in production mode (unless `SHIPPIT_SEND_TEST_ORDERS=true`), non-Australian addresses, and orders that need attention until staff mark them Paid. Use *Send to Shippit* to send one by hand.
   - Parcel weight = each product's **Packed weight** (Admin → Products), or 400 g per item when empty.
   - Without Shippit, choose the courier and tracking number by hand as above.

**Shippit setup:** 1) In Shippit, set your pickup address and courier preferences. 2) Settings → Integrations → API key → copy it into Vercel as `SHIPPIT_API_KEY` (Sensitive). 3) Make a long random secret (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) and add it as `SHIPPIT_WEBHOOK_SECRET`. 4) Settings → Webhooks → URL `https://yourdomain.com/api/shippit/webhook?token=THE-SECRET`, all statuses. 5) Redeploy.

## 7. Environment variables

| Name | Notes |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | e.g. `https://yourdomain.com` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret.** Server only. Bypasses RLS. |
| `STRIPE_SECRET_KEY` | **Secret.** `sk_test_…`, then `sk_live_…` |
| `STRIPE_WEBHOOK_SECRET` | **Secret.** `whsec_…` |
| `NEXT_PUBLIC_CURRENCY` | `aud` (Australian dollars) |
| `RESEND_API_KEY` / `EMAIL_FROM` | Optional. Order emails via resend.com; `EMAIL_FROM` like `Raagi <orders@yourdomain.com>` on a domain verified in Resend |
| `SHIPPIT_API_KEY` | Optional. **Secret.** Turns on automatic Shippit shipping |
| `SHIPPIT_WEBHOOK_SECRET` | **Secret.** At least 24 characters; also in the webhook URL given to Shippit |
| `SHIPPIT_ENV` | `production` (default) or `staging` (Shippit test account) |
| `SHIPPIT_SEND_TEST_ORDERS` | `true` to also send Stripe test payments to Shippit (for a trial run; cancel them in Shippit) |
| `SUPABASE_DB_URL` | **Secret.** Only on your computer, for `npm run db:setup`. Don't add it to Vercel. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Recommended in production so rate limits are shared across servers |

Never commit `.env*` files. `.gitignore` already excludes them.

## 8. Security summary

- **Access control:** Row Level Security on every table. Anonymous visitors can only read the live catalogue. Customers can only access their own rows. The `role` column can't be changed by users.
- **Admin:** each admin page and server action re-checks the role, the specific permission and MFA (`requireStaff`). Every change is written to an append-only audit log.
- **Money:** prices, discounts, stock, shipping and totals are always computed on the server. An order is only marked paid by the signed webhook.
- **Requests:**
  - CSRF: Server Actions have Next.js origin checks, and JSON APIs require a same-origin `Origin` header.
  - Rate limits apply to sign-in, sign-up, password reset, MFA, checkout, discount checks, contact and newsletter.
  - All input is validated with zod.
- **Responses:** errors are generic, and only short messages go to server logs. Card data is never seen.
- **Headers:** CSP, HSTS, `X-Frame-Options DENY`, nosniff and a referrer policy. Admin pages are marked `noindex`.

## 9. Accessibility and ADHD-friendly choices

- **Predictable pages:** the same header and footer on every page, short labels, visible focus rings, a skip link, and contrast that meets WCAG AA.
- **No surprises:** nothing autoplays, flashes or advances on its own, and there are no popups. The gallery and size guide only respond to clicks or key presses. Motion is turned off when the device's reduced-motion setting is on.
- **Clear forms:** filters apply when you press **Show results**, so results don't jump while you choose. Checkout shows numbered steps. Errors appear next to each field and in a summary at the top.
- **No medical claims:** product copy describes features, and the site says the clothing is not a medical product.
