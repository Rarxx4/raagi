-- The 9 launch products (5 dresses, 4 co-ord sets), from the
-- "Raagi website product description" document, the price/SKU sheet and
-- the stock sheet. Photos are served from /public/products/<slug>/.
-- Missing from the source documents (left empty, add in Admin):
--   packed weight (Shippit uses 400 g until set), size-guide measurements,
--   care instructions for every product except Swan.
-- Safe to re-run: existing slugs/SKUs are skipped.

-- Bloom Dress (RG-DR-BL)
insert into public.products
  (slug, name, summary, description, category_id, price_cents, fabric, fit, sensory_notes, care,
   delivery_info, is_active, is_featured, is_new)
select $q$bloom-dress$q$, $q$Bloom Dress$q$, $q$A green & pink floral cotton short dress with 3/4 puff sleeves and a back bow tie-up — playful, feminine, and perfect for casual outings or summer events.$q$, $q$Bloom wherever you go in our floral "Bloom" dress! This charming fit-and-flare features a flattering V-neck accented with a touch of pink lace. The 3/4 sleeves with a slight puff add a touch of whimsy, while the comfortable back smocking ensures a perfect fit. A playful back bow tie adds a touch of sweetness, and a convenient one-side pocket keeps essentials close by. Perfect for any day out!$q$,
  (select id from public.categories where slug = $q$women-dresses$q$), 8500, $q$100% cotton · Hand printed$q$, $q$Fit & flare with back smocking · Short length$q$,
  array[$q$V-neckline with a touch of pink lace$q$, $q$3/4 length puff sleeves$q$, $q$Back smocking with a bow tie-up$q$, $q$One side pocket$q$]::text[], null,
  null, true, true, true
on conflict (slug) do nothing;

insert into public.product_images (product_id, url, alt, sort_order)
select pr.id, v.url, v.alt, v.n
from public.products pr
cross join (values
  ($q$/products/bloom-dress/1.jpg$q$, $q$Bloom Dress in green with pink, worn by a model, front view$q$, 0),
  ($q$/products/bloom-dress/2.jpg$q$, $q$Bloom Dress in green with pink, worn by a model$q$, 1),
  ($q$/products/bloom-dress/3.jpg$q$, $q$Bloom Dress in green with pink, worn by a model$q$, 2),
  ($q$/products/bloom-dress/4.jpg$q$, $q$Bloom Dress in green with pink, back view$q$, 3)
) as v(url, alt, n)
where pr.slug = $q$bloom-dress$q$
  and not exists (select 1 from public.product_images pi where pi.product_id = pr.id);

insert into public.product_variants (product_id, sku, size, color, color_hex, stock)
select pr.id, $q$RG-DR-BL$q$ || '-' || s.size, s.size, $q$Green with Pink$q$, $q$#a8cbb7$q$, 1
from public.products pr
cross join (values ('XS'), ('S'), ('M'), ('L'), ('XL')) as s(size)
where pr.slug = $q$bloom-dress$q$
on conflict (sku) do nothing;

-- Meadow Dress (RG-DR-ME)
insert into public.products
  (slug, name, summary, description, category_id, price_cents, fabric, fit, sensory_notes, care,
   delivery_info, is_active, is_featured, is_new)
select $q$meadow-dress$q$, $q$Meadow Dress$q$, $q$A yellow, blue & white cotton fit-and-flare dress with a playful mix of floral and geometric block prints.$q$, $q$Brighten up your wardrobe with our "Meadow" dress, a charming yellow, blue & white cotton fit-and-flare featuring a playful combination of floral and geometric block prints. Designed with a flattering sweetheart neckline and delicate cap sleeves, this easy-breezy silhouette brings together feminine details and vibrant prints for the perfect everyday statement.$q$,
  (select id from public.categories where slug = $q$women-dresses$q$), 8900, $q$Cotton · Floral & geometric block print$q$, $q$Fit & flare · Length 38 inches$q$,
  array[$q$Sweetheart neckline$q$, $q$Cap sleeves$q$, $q$Side zipper opening$q$]::text[], null,
  null, true, true, true
on conflict (slug) do nothing;

insert into public.product_images (product_id, url, alt, sort_order)
select pr.id, v.url, v.alt, v.n
from public.products pr
cross join (values
  ($q$/products/meadow-dress/1.jpg$q$, $q$Meadow Dress in yellow, blue & white, worn by a model, front view$q$, 0),
  ($q$/products/meadow-dress/2.jpg$q$, $q$Meadow Dress in yellow, blue & white, worn by a model$q$, 1),
  ($q$/products/meadow-dress/3.jpg$q$, $q$Meadow Dress in yellow, blue & white, close-up of the details$q$, 2),
  ($q$/products/meadow-dress/4.jpg$q$, $q$Meadow Dress in yellow, blue & white, back view$q$, 3)
) as v(url, alt, n)
where pr.slug = $q$meadow-dress$q$
  and not exists (select 1 from public.product_images pi where pi.product_id = pr.id);

insert into public.product_variants (product_id, sku, size, color, color_hex, stock)
select pr.id, $q$RG-DR-ME$q$ || '-' || s.size, s.size, $q$Yellow, Blue & White$q$, $q$#2f55c4$q$, 1
from public.products pr
cross join (values ('XS'), ('S'), ('M'), ('L'), ('XL')) as s(size)
where pr.slug = $q$meadow-dress$q$
on conflict (sku) do nothing;

-- Blush Dress (RG-DR-BH)
insert into public.products
  (slug, name, summary, description, category_id, price_cents, fabric, fit, sensory_notes, care,
   delivery_info, is_active, is_featured, is_new)
select $q$blush-dress$q$, $q$Blush Dress$q$, $q$A vibrant red & peach floral block print cotton maxi dress with a heart-shaped cut-out neckline.$q$, $q$Turn heads in our "Blush" dress, a vibrant red & peach floral block print cotton maxi dress — a romantic blend of two contrasting floral prints designed to create a playful, statement-making silhouette. Featuring a flattering heart-shaped cut-out neckline with structured cup detailing, a flowy fit-and-flare shape and a smocked back for a comfortable, flexible fit.

Model is wearing XS/S.$q$,
  (select id from public.categories where slug = $q$women-dresses$q$), 8900, $q$Cotton · Floral block print$q$, $q$Fit & flare maxi · Length 48 inches$q$,
  array[$q$Heart-shaped cut-out neckline with structured cups$q$, $q$Sleeveless$q$, $q$Side pockets$q$, $q$Side zipper and back smocking$q$]::text[], null,
  null, true, true, true
on conflict (slug) do nothing;

insert into public.product_images (product_id, url, alt, sort_order)
select pr.id, v.url, v.alt, v.n
from public.products pr
cross join (values
  ($q$/products/blush-dress/1.jpg$q$, $q$Blush Dress in red & peach, worn by a model, front view$q$, 0),
  ($q$/products/blush-dress/2.jpg$q$, $q$Blush Dress in red & peach, worn by a model$q$, 1),
  ($q$/products/blush-dress/3.jpg$q$, $q$Blush Dress in red & peach, worn by a model$q$, 2),
  ($q$/products/blush-dress/4.jpg$q$, $q$Blush Dress in red & peach, back view$q$, 3)
) as v(url, alt, n)
where pr.slug = $q$blush-dress$q$
  and not exists (select 1 from public.product_images pi where pi.product_id = pr.id);

insert into public.product_variants (product_id, sku, size, color, color_hex, stock)
select pr.id, $q$RG-DR-BH$q$ || '-' || s.size, s.size, $q$Red & Peach$q$, $q$#e0566a$q$, 1
from public.products pr
cross join (values ('XS'), ('S'), ('M'), ('L'), ('XL')) as s(size)
where pr.slug = $q$blush-dress$q$
on conflict (sku) do nothing;

-- Sunshine Dress (RG-DR-SS)
insert into public.products
  (slug, name, summary, description, category_id, price_cents, fabric, fit, sensory_notes, care,
   delivery_info, is_active, is_featured, is_new)
select $q$sunshine-dress$q$, $q$Sunshine Dress$q$, $q$A sunny yellow & pink floral cotton maxi dress with delicate frill straps and a sweetheart neckline — feminine, flowy, and perfect for festive occasions or summer events.$q$, $q$The "Sunshine" Dress is a vibrant and playful dress, perfect for the vacation season. It features a vibrant yellow and pink floral print, a flattering fit-and-flare silhouette, and a frill strap detail. The stylish cutout at the waist adds a touch of modernity, while the comfortable back smocking, elasticated back waistband, and convenient one-side pocket ensure all-day comfort. The dress is finished with a pretty frill at the bottom, adding a touch of elegance.$q$,
  (select id from public.categories where slug = $q$women-dresses$q$), 9900, $q$100% cotton · Hand block printed$q$, $q$Fit & flare maxi · Length 48 inches$q$,
  array[$q$Sweetheart neckline$q$, $q$Frill straps$q$, $q$Cut-out at the waist$q$, $q$Back smocking and elasticated back waistband$q$, $q$One side pocket$q$, $q$Frill hem$q$]::text[], null,
  null, true, true, true
on conflict (slug) do nothing;

insert into public.product_images (product_id, url, alt, sort_order)
select pr.id, v.url, v.alt, v.n
from public.products pr
cross join (values
  ($q$/products/sunshine-dress/1.jpg$q$, $q$Sunshine Dress in yellow & pink, worn by a model, front view$q$, 0),
  ($q$/products/sunshine-dress/2.jpg$q$, $q$Sunshine Dress in yellow & pink, worn by a model$q$, 1),
  ($q$/products/sunshine-dress/3.jpg$q$, $q$Sunshine Dress in yellow & pink, close-up of the details$q$, 2),
  ($q$/products/sunshine-dress/4.jpg$q$, $q$Sunshine Dress in yellow & pink, close-up of the details$q$, 3)
) as v(url, alt, n)
where pr.slug = $q$sunshine-dress$q$
  and not exists (select 1 from public.product_images pi where pi.product_id = pr.id);

insert into public.product_variants (product_id, sku, size, color, color_hex, stock)
select pr.id, $q$RG-DR-SS$q$ || '-' || s.size, s.size, $q$Yellow & Pink$q$, $q$#f2b705$q$, 1
from public.products pr
cross join (values ('XS'), ('S'), ('M'), ('L'), ('XL')) as s(size)
where pr.slug = $q$sunshine-dress$q$
on conflict (sku) do nothing;

-- Daydream Dress (RG-DR-DD)
insert into public.products
  (slug, name, summary, description, category_id, price_cents, fabric, fit, sensory_notes, care,
   delivery_info, is_active, is_featured, is_new)
select $q$daydream-dress$q$, $q$Daydream Dress$q$, $q$A sunshine-ready short dress with a sweetheart neckline, floral lace straps and lace-trimmed tiers.$q$, $q$The "Daydream" is a sunshine-ready short dress that brings the charm in every detail. A sweet sweetheart neckline with delicate frill detailing along the neckline sets a soft, feminine tone while the floral lace straps and matching lace detailing on the tiers make this dress feel truly special. The fit-and-flare silhouette and back smocking keep it comfortable and flattering, all the way to its breezy short length.

Bright, blooming, and block printed, just like summer should feel.

Model is wearing XS/S.$q$,
  (select id from public.categories where slug = $q$women-dresses$q$), 7500, $q$100% cotton · Hand block printed$q$, $q$Fit & flare · Short, length 34 inches$q$,
  array[$q$Sweetheart neckline with frill detailing$q$, $q$Sleeveless with floral lace straps$q$, $q$Lace detailing on the tiers$q$, $q$Back smocking$q$]::text[], null,
  null, true, true, true
on conflict (slug) do nothing;

insert into public.product_images (product_id, url, alt, sort_order)
select pr.id, v.url, v.alt, v.n
from public.products pr
cross join (values
  ($q$/products/daydream-dress/1.jpg$q$, $q$Daydream Dress in yellow & white, worn by a model, front view$q$, 0),
  ($q$/products/daydream-dress/2.jpg$q$, $q$Daydream Dress in yellow & white, worn by a model$q$, 1),
  ($q$/products/daydream-dress/3.jpg$q$, $q$Daydream Dress in yellow & white, back view$q$, 2),
  ($q$/products/daydream-dress/4.jpg$q$, $q$Daydream Dress in yellow & white, close-up of the details$q$, 3)
) as v(url, alt, n)
where pr.slug = $q$daydream-dress$q$
  and not exists (select 1 from public.product_images pi where pi.product_id = pr.id);

insert into public.product_variants (product_id, sku, size, color, color_hex, stock)
select pr.id, $q$RG-DR-DD$q$ || '-' || s.size, s.size, $q$Yellow & White$q$, $q$#f0a830$q$, 1
from public.products pr
cross join (values ('XS'), ('S'), ('M'), ('L'), ('XL')) as s(size)
where pr.slug = $q$daydream-dress$q$
on conflict (sku) do nothing;

-- Meira Set (RG-ST-MEI)
insert into public.products
  (slug, name, summary, description, category_id, price_cents, fabric, fit, sensory_notes, care,
   delivery_info, is_active, is_featured, is_new)
select $q$meira-set$q$, $q$Meira Set$q$, $q$An oversized chartreuse cotton-linen shirt jacket with ivory high-rise wide-leg trousers.$q$, $q$Effortless volume in a colour that refuses to be ignored. The Meira Set pairs an oversized, drop-shoulder shirt jacket in soft chartreuse cotton-linen with clean ivory wide-leg trousers — a study in relaxed, architectural ease.

The top falls in a boxy, elongated silhouette with a rounded spread collar, a concealed placket, and generous drop-shoulder sleeves that drape without clinging. Fully lined through the body for structure and a smooth, opaque finish, it holds its shape while staying breathable. The trousers sit high on the waist and fall in a fluid, floor-skimming line — unlined and airy, cut for movement.

Woven from a premium cotton-linen blend, the fabric carries a natural slub and a lived-in softness that only gets better with wear. Understated, generous, and quietly bold — this is a set built for people who let the silhouette do the talking.

The model (height 5'10") is wearing size S.$q$,
  (select id from public.categories where slug = $q$women-co-ords$q$), 9900, $q$Cotton-linen blend · Natural slub, breathable, mid-weight · Top lined, trousers unlined$q$, $q$Oversized, relaxed top · High-rise wide-leg trousers$q$,
  array[$q$Oversized, drop-shoulder shirt jacket with rounded spread collar$q$, $q$Concealed button placket for a clean front$q$, $q$Fully lined top; unlined, breathable trousers$q$, $q$High-rise, wide-leg trousers with a fluid drape$q$, $q$Premium cotton-linen blend with a natural slub texture$q$, $q$Contemporary co-ord — style together or as separates$q$]::text[], null,
  null, true, true, true
on conflict (slug) do nothing;

insert into public.product_images (product_id, url, alt, sort_order)
select pr.id, v.url, v.alt, v.n
from public.products pr
cross join (values
  ($q$/products/meira-set/1.jpg$q$, $q$Meira Set in chartreuse & ivory, worn by a model, front view$q$, 0),
  ($q$/products/meira-set/2.jpg$q$, $q$Meira Set in chartreuse & ivory, worn by a model$q$, 1),
  ($q$/products/meira-set/3.jpg$q$, $q$Meira Set in chartreuse & ivory, worn by a model$q$, 2),
  ($q$/products/meira-set/4.jpg$q$, $q$Meira Set in chartreuse & ivory, worn by a model$q$, 3),
  ($q$/products/meira-set/5.jpg$q$, $q$Meira Set in chartreuse & ivory, worn by a model$q$, 4),
  ($q$/products/meira-set/6.jpg$q$, $q$Meira Set in chartreuse & ivory, worn by a model$q$, 5)
) as v(url, alt, n)
where pr.slug = $q$meira-set$q$
  and not exists (select 1 from public.product_images pi where pi.product_id = pr.id);

insert into public.product_variants (product_id, sku, size, color, color_hex, stock)
select pr.id, $q$RG-ST-MEI$q$ || '-' || s.size, s.size, $q$Chartreuse & Ivory$q$, $q$#b5c22b$q$, 2
from public.products pr
cross join (values ('XS'), ('S'), ('M'), ('L'), ('XL')) as s(size)
where pr.slug = $q$meira-set$q$
on conflict (sku) do nothing;

-- Suhana Set (RG-ST-SUH)
insert into public.products
  (slug, name, summary, description, category_id, price_cents, fabric, fit, sensory_notes, care,
   delivery_info, is_active, is_featured, is_new)
select $q$suhana-set$q$, $q$Suhana Set$q$, $q$An oversized powder blue cotton-linen top with a statement collar, paired with ivory high-rise wide-leg trousers.$q$, $q$Soft, sculptural, and quietly striking. The Suhana Set brings together an oversized cotton-linen top in a calm powder blue with clean ivory wide-leg trousers — a relaxed silhouette elevated by one bold detail.

The top is cut full and boxy, falling away from the body in an easy A-line drape, with wide three-quarter-length sleeves and a dramatic oversized flat collar that frames the neckline like a statement in itself. A concealed placket keeps the front clean, letting the shape and the collar do all the work. The trousers sit high on the waist and fall in a long, fluid wide leg — grounding the volume up top with a straight, elongating line.

Woven entirely from a premium cotton-linen blend, the fabric has a natural slub, a breathable hand-feel, and the kind of soft matte finish that reads effortless without trying. Understated colour, exaggerated shape — a set for people who prefer their drama in the silhouette.

The model (height 5'10") is wearing size S.$q$,
  (select id from public.categories where slug = $q$women-co-ords$q$), 9900, $q$Cotton-linen blend throughout · Unlined · Natural slub, breathable, mid-weight$q$, $q$Oversized, relaxed A-line top · High-rise wide-leg trousers$q$,
  array[$q$Oversized, boxy top with an easy A-line drape$q$, $q$Dramatic oversized flat statement collar$q$, $q$Concealed button placket for a clean front$q$, $q$Wide, relaxed three-quarter sleeves$q$, $q$High-rise, wide-leg trousers with a fluid fall$q$, $q$Contemporary co-ord — wear together or as separates$q$]::text[], null,
  null, true, true, true
on conflict (slug) do nothing;

insert into public.product_images (product_id, url, alt, sort_order)
select pr.id, v.url, v.alt, v.n
from public.products pr
cross join (values
  ($q$/products/suhana-set/1.jpg$q$, $q$Suhana Set in powder blue & ivory, worn by a model, front view$q$, 0),
  ($q$/products/suhana-set/2.jpg$q$, $q$Suhana Set in powder blue & ivory, worn by a model$q$, 1),
  ($q$/products/suhana-set/3.jpg$q$, $q$Suhana Set in powder blue & ivory, worn by a model$q$, 2),
  ($q$/products/suhana-set/4.jpg$q$, $q$Suhana Set in powder blue & ivory, worn by a model$q$, 3),
  ($q$/products/suhana-set/5.jpg$q$, $q$Suhana Set in powder blue & ivory, worn by a model$q$, 4),
  ($q$/products/suhana-set/6.jpg$q$, $q$Suhana Set in powder blue & ivory, worn by a model$q$, 5)
) as v(url, alt, n)
where pr.slug = $q$suhana-set$q$
  and not exists (select 1 from public.product_images pi where pi.product_id = pr.id);

insert into public.product_variants (product_id, sku, size, color, color_hex, stock)
select pr.id, $q$RG-ST-SUH$q$ || '-' || s.size, s.size, $q$Powder Blue & Ivory$q$, $q$#a9c8ec$q$, 2
from public.products pr
cross join (values ('XS'), ('S'), ('M'), ('L'), ('XL')) as s(size)
where pr.slug = $q$suhana-set$q$
on conflict (sku) do nothing;

-- Armor Set (RG-ST-AR)
insert into public.products
  (slug, name, summary, description, category_id, price_cents, fabric, fit, sensory_notes, care,
   delivery_info, is_active, is_featured, is_new)
select $q$armor-set$q$, $q$Armor Set$q$, $q$A rust handloom linen co-ord: a batwing-sleeve peplum top with a fishtail maxi skirt.$q$, $q$Cut from handloom linen in a warm, earthy rust, this co-ord set pairs a fluid batwing-sleeve peplum top with a fishtail maxi skirt for a silhouette that's dramatic without trying too hard. The top's pleated waistband nips in at the natural waist before releasing into a soft peplum flare, while the skirt skims the hip and flares into a fishtail hem that moves beautifully when you walk.

Every piece carries subtle variations in weave, which is a mark of the handloom process, not a flaw.

Occasion: day weddings, festive luncheons, garden receptions, dressed-up dinners.

Please note: colours may appear slightly different on screen due to lighting and monitor settings.

Model is 5'8" and wears a size S.$q$,
  (select id from public.categories where slug = $q$women-co-ords$q$), 10500, $q$100% handloom linen with natural slub texture$q$, $q$Relaxed batwing sleeves, fitted pleated waistband and flared peplum hem on the top · Skirt fitted through the hip with a fishtail flare$q$,
  array[$q$Round neckline$q$, $q$Elbow-length batwing sleeves$q$, $q$Back zip closure$q$, $q$Floor-length fishtail skirt$q$]::text[], null,
  null, true, true, true
on conflict (slug) do nothing;

insert into public.product_images (product_id, url, alt, sort_order)
select pr.id, v.url, v.alt, v.n
from public.products pr
cross join (values
  ($q$/products/armor-set/1.jpg$q$, $q$Armor Set in rust, worn by a model, front view$q$, 0),
  ($q$/products/armor-set/2.jpg$q$, $q$Armor Set in rust, worn by a model$q$, 1),
  ($q$/products/armor-set/3.jpg$q$, $q$Armor Set in rust, worn by a model$q$, 2),
  ($q$/products/armor-set/4.jpg$q$, $q$Armor Set in rust, back view$q$, 3)
) as v(url, alt, n)
where pr.slug = $q$armor-set$q$
  and not exists (select 1 from public.product_images pi where pi.product_id = pr.id);

insert into public.product_variants (product_id, sku, size, color, color_hex, stock)
select pr.id, $q$RG-ST-AR$q$ || '-' || s.size, s.size, $q$Rust$q$, $q$#9c4f24$q$, 2
from public.products pr
cross join (values ('XS'), ('S'), ('M'), ('L'), ('XL')) as s(size)
where pr.slug = $q$armor-set$q$
on conflict (sku) do nothing;

-- Swan Set (RG-ST-SW)
insert into public.products
  (slug, name, summary, description, category_id, price_cents, fabric, fit, sensory_notes, care,
   delivery_info, is_active, is_featured, is_new)
select $q$swan-set$q$, $q$Swan Set$q$, $q$An ivory peplum camisole with fine black piping and tie-up straps, paired with high-waisted wide-leg trousers.$q$, $q$Swan is quiet elegance in ivory and ink. A breezy peplum camisole with delicate tie-up shoulder straps is outlined in fine black piping, giving the softest silhouette a crisp, graphic edge. Paired with high-waisted, wide-leg trousers, it's a clean monochrome co-ord that feels fresh, feminine, and endlessly versatile. Crafted in lightweight cotton flex, with the top thoughtfully lined for a smooth, opaque finish.$q$,
  (select id from public.categories where slug = $q$women-co-ords$q$), 8900, $q$Cotton flex · Lightweight and breathable · Top lined, trousers unlined$q$, $q$Peplum camisole · High-waisted wide-leg trousers$q$,
  array[$q$Delicate tie-up shoulder straps$q$, $q$Contrast black piping detail$q$, $q$Top lined for a smooth, opaque finish$q$]::text[], $q$• Gentle hand wash in cold water with a mild detergent, or dry clean.
• Wash separately — the black piping may release slight colour in the first few washes.
• Do not bleach or soak for long periods.
• Dry in shade to keep the ivory bright. Do not tumble dry.
• Iron on medium heat.

Please note: minor shrinkage may occur, and the black piping may bleed slightly in the initial washes. This is normal for contrast-dyed cotton fabric and settles after the first few washes.$q$,
  null, true, true, true
on conflict (slug) do nothing;

insert into public.product_images (product_id, url, alt, sort_order)
select pr.id, v.url, v.alt, v.n
from public.products pr
cross join (values
  ($q$/products/swan-set/1.jpg$q$, $q$Swan Set in ivory & black, worn by a model, front view$q$, 0),
  ($q$/products/swan-set/2.jpg$q$, $q$Swan Set in ivory & black, worn by a model$q$, 1),
  ($q$/products/swan-set/3.jpg$q$, $q$Swan Set in ivory & black, worn by a model$q$, 2),
  ($q$/products/swan-set/4.jpg$q$, $q$Swan Set in ivory & black, worn by a model$q$, 3),
  ($q$/products/swan-set/5.jpg$q$, $q$Swan Set in ivory & black, worn by a model$q$, 4),
  ($q$/products/swan-set/6.jpg$q$, $q$Swan Set in ivory & black, worn by a model$q$, 5)
) as v(url, alt, n)
where pr.slug = $q$swan-set$q$
  and not exists (select 1 from public.product_images pi where pi.product_id = pr.id);

insert into public.product_variants (product_id, sku, size, color, color_hex, stock)
select pr.id, $q$RG-ST-SW$q$ || '-' || s.size, s.size, $q$Ivory & Black$q$, $q$#f3eee3$q$, 2
from public.products pr
cross join (values ('XS'), ('S'), ('M'), ('L'), ('XL')) as s(size)
where pr.slug = $q$swan-set$q$
on conflict (sku) do nothing;

