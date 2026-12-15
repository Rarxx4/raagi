/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { JsonLd, SITE_NAME, siteUrl } from '@/lib/seo';
import type { Product } from '@/lib/types';
import { getActiveProducts } from '@/lib/catalog';
import { getContent } from '@/lib/content';
import { ProductCard } from '@/components/ProductCard';
import { NewsletterForm } from '@/components/NewsletterForm';
import { HeroVideo } from '@/components/HeroVideo';
import { inline } from '@/components/RichText';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function HomePage() {
  const [products, c] = await Promise.all([getActiveProducts().catch(() => []), getContent()]);
  const sameAs = [c.social_instagram, c.social_pinterest, c.social_tiktok].filter((u) => /^https:\/\//.test(u));
  const orgLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: siteUrl('/'),
      logo: siteUrl('/images/logo.png'),
      ...(sameAs.length ? { sameAs } : {}),
    },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: siteUrl('/') },
  ];
  const featuredOnly = products.filter((p) => p.is_featured);
  const featured = (featuredOnly.length ? featuredOnly : products).slice(0, 4);
  const newArrivals = products.filter((p) => p.is_new).slice(0, 4);

  return (
    <>
      <JsonLd data={orgLd} />
      {/* Full-screen video (or still photo until a video is uploaded in Admin → Content) */}
      <section className="hero-v" aria-labelledby="hero-title">
        <HeroVideo src={c.hero_video_url || undefined} poster="/images/hero.jpg" />
        <div className="hero-v-content">
          <h1 id="hero-title">{inline(c.hero_title)}</h1>
          <p>{inline(c.hero_text)}</p>
          <Link href="/shop" className="pill pill-glass pill-lg">Shop now</Link>
        </div>
      </section>

      <ul className="value-strip container" aria-label="What every Raagi piece has">
        <li>Soft on skin</li>
        <li>Tagless</li>
        <li>Simple choices</li>
        <li>Clear details</li>
      </ul>

      {featured.length > 0 && (
        <ProductRow id="featured" title="Everyday favourites" href="/shop" products={featured} />
      )}

      <StoryBanner
        id="story"
        image="/images/story-fabric.jpg"
        alt="Close-up of soft folded fabric"
        title={c.home_story_title}
        text={c.home_story_text}
        links={[
          { href: '/shop', label: 'Shop now' },
          { href: '/about', label: 'Our story' },
        ]}
      />

      {newArrivals.length > 0 && (
        <ProductRow id="new" title="New arrivals" href="/shop/new-arrivals" products={newArrivals} />
      )}

      <StoryBanner
        id="materials"
        image="/images/craftsmanship.jpg"
        alt="Garment being finished by hand"
        title={c.materials_teaser_title}
        text={c.materials_teaser_text}
        links={[{ href: '/materials', label: 'About our materials' }]}
        align="left"
      />

      {c.promo_title && <section className="section" aria-labelledby="promo-title">
        <div className="container">
          <div className="round-card promo-card reveal">
            <p className="eyebrow">{inline(c.promo_eyebrow)}</p>
            <h2 id="promo-title">{inline(c.promo_title)}</h2>
            <p className="lead">{inline(c.promo_text)}</p>
            <Link href={c.promo_link_href.startsWith('/') ? c.promo_link_href : '/shop'} className="pill pill-dark pill-lg">
              {c.promo_link_label}
            </Link>
          </div>
        </div>
      </section>}

      <section className="section section-tight" aria-labelledby="news-title">
        <div className="container">
          <div className="round-card round-card-dark split reveal">
            <div>
              <p className="eyebrow">Newsletter</p>
              <h2 id="news-title">Hear about new pieces first.</h2>
              <p style={{ marginTop: 12 }}>Occasional emails about new collections and offers. No daily emails.</p>
            </div>
            <NewsletterForm consentText={c.newsletter_consent_text} source="home" />
          </div>
        </div>
      </section>
    </>
  );
}

function ProductRow({ id, title, href, products }: { id: string; title: string; href: string; products: Product[] }) {
  return (
    <section className="section section-tight" aria-labelledby={`${id}-title`}>
      <div className="container">
        <div className="row-head reveal">
          <h2 id={`${id}-title`}>{title}</h2>
          <Link href={href} className="pill pill-dark">Discover more</Link>
        </div>
        <ul className="product-grid product-rail">
          {products.map((p, i) => (
            <li key={p.id} className="reveal" style={{ '--d': i } as CSSProperties}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function StoryBanner({
  id,
  image,
  alt,
  title,
  text,
  links,
  align = 'right',
}: {
  id: string;
  image: string;
  alt: string;
  title: string;
  text: string;
  links: { href: string; label: string }[];
  align?: 'left' | 'right';
}) {
  return (
    <section className="section section-tight" aria-labelledby={`${id}-title`}>
      <div className="container">
        <div className={`story-banner story-${align} reveal`}>
          <img src={image} alt={alt} loading="lazy" />
          <div className="glass-box">
            <h2 id={`${id}-title`}>{inline(title)}</h2>
            <p>{inline(text)}</p>
            <p className="glass-links">
              {links.map((l) => (
                <Link key={l.href} href={l.href}>{l.label}</Link>
              ))}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
