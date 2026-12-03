/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { categoryTree, getActiveProducts, getCategories } from '@/lib/catalog';
import { getContent } from '@/lib/content';
import { ProductCard } from '@/components/ProductCard';
import { NewsletterForm } from '@/components/NewsletterForm';
import { inline } from '@/components/RichText';

export default async function HomePage() {
  const [products, c, categories] = await Promise.all([getActiveProducts().catch(() => []), getContent(), getCategories().catch(() => [])]);
  const tree = categoryTree(categories);
  const featured = products.filter((p) => p.is_featured).slice(0, 4);
  const newArrivals = products.filter((p) => p.is_new).slice(0, 4);

  return (
    <>
      {/* Hero — still image, no autoplay or motion */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-media">
          <img src="/images/hero.jpg" alt="" />
        </div>
        <div className="container" style={{ width: '100%' }}>
          <div className="hero-content">
            <h1 id="hero-title">{inline(c.hero_title)}</h1>
            <p>{inline(c.hero_text)}</p>
            <div className="hero-actions">
              <Link href="/shop" className="btn btn-light">Shop all</Link>
              <Link href="/shop/new-arrivals" className="btn btn-secondary" style={{ color: 'var(--white)', borderColor: 'var(--white)' }}>
                New arrivals
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* What makes it different */}
      <section className="section" aria-labelledby="values-title">
        <div className="container">
          <h2 id="values-title" className="visually-hidden">What every Raagi piece has</h2>
          <div className="values-grid">
            <Value title="Soft on skin" text="Fabrics chosen for a smooth, low-irritation feel." icon="leaf" />
            <Value title="Tagless" text="Printed labels, so nothing scratches at the neck." icon="tag" />
            <Value title="Simple choices" text="A small range in a few colours that go together." icon="list" />
            <Value title="Clear details" text="Fabric, fit, seams and care listed on every product." icon="info" />
          </div>
        </div>
      </section>

      {/* Shop by category — built from Admin → Categories */}
      {tree.some((t) => t.children.length) && (
        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="cats-title">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow">Shop by category</p>
                <h2 id="cats-title">Find what you need</h2>
              </div>
            </div>
            <div className="category-columns">
              {tree.filter((t) => t.children.length).map((t) => (
                <section key={t.id} className="card" aria-labelledby={`col-${t.id}`}>
                  <h3 id={`col-${t.id}`}><Link href={`/shop/${t.slug}`}>{t.name}</Link></h3>
                  <ul>
                    {t.children.map((c) => (
                      <li key={c.id}><Link href={`/shop/${c.slug}`}>{c.name}</Link></li>
                    ))}
                  </ul>
                  <Link className="link" href={`/shop/${t.slug}`}>Shop all {t.name.toLowerCase()} →</Link>
                </section>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured */}
      {featured.length > 0 && (
        <section className="section section-alt" aria-labelledby="featured-title">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow">Featured</p>
                <h2 id="featured-title">Everyday favourites</h2>
              </div>
              <Link href="/shop" className="link">Shop all products →</Link>
            </div>
            <ul className="product-grid">
              {featured.map((p) => (
                <li key={p.id}><ProductCard product={p} /></li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Brand story */}
      <section className="section" aria-labelledby="story-title">
        <div className="container split">
          <div className="split-media">
            <img src="/images/story-fabric.jpg" alt="Close-up of soft folded fabric" />
          </div>
          <div>
            <p className="eyebrow">Our story</p>
            <h2 id="story-title">{inline(c.home_story_title)}</h2>
            <p className="lead" style={{ marginTop: 14 }}>{inline(c.home_story_text)}</p>
            <p style={{ marginTop: 24 }}><Link href="/about" className="btn btn-secondary">Read our story</Link></p>
          </div>
        </div>
      </section>

      {/* New arrivals */}
      {newArrivals.length > 0 && (
        <section className="section section-alt" aria-labelledby="new-title">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow">Just in</p>
                <h2 id="new-title">New arrivals</h2>
              </div>
              <Link href="/shop/new-arrivals" className="link">See all new arrivals →</Link>
            </div>
            <ul className="product-grid">
              {newArrivals.map((p) => (
                <li key={p.id}><ProductCard product={p} /></li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Materials */}
      <section className="section" aria-labelledby="materials-title">
        <div className="container split">
          <div>
            <p className="eyebrow">Materials</p>
            <h2 id="materials-title">{inline(c.materials_teaser_title)}</h2>
            <p className="lead" style={{ marginTop: 14 }}>{inline(c.materials_teaser_text)}</p>
            <p style={{ marginTop: 24 }}><Link href="/materials" className="btn btn-secondary">About our materials</Link></p>
          </div>
          <div className="split-media">
            <img src="/images/craftsmanship.jpg" alt="Garment being finished by hand" />
          </div>
        </div>
      </section>

      {/* Promotion */}
      <section className="section section-alt" aria-labelledby="promo-title">
        <div className="container" style={{ textAlign: 'center', maxWidth: 760 }}>
          <p className="eyebrow">{inline(c.promo_eyebrow)}</p>
          <h2 id="promo-title">{inline(c.promo_title)}</h2>
          <p className="lead" style={{ margin: '14px auto 24px' }}>{inline(c.promo_text)}</p>
          <Link href={c.promo_link_href.startsWith('/') ? c.promo_link_href : '/shop'} className="btn btn-primary">
            {c.promo_link_label}
          </Link>
        </div>
      </section>

      {/* Newsletter */}
      <section className="section section-dark" aria-labelledby="news-title">
        <div className="container split">
          <div>
            <p className="eyebrow">Newsletter</p>
            <h2 id="news-title">Hear about new pieces first.</h2>
            <p style={{ marginTop: 12 }}>Occasional emails about new collections and offers. No daily emails.</p>
          </div>
          <NewsletterForm consentText={c.newsletter_consent_text} source="home" />
        </div>
      </section>
    </>
  );
}

function Value({ title, text, icon }: { title: string; text: string; icon: 'leaf' | 'tag' | 'list' | 'info' }) {
  const paths = {
    leaf: <><path d="M18 3C18 3 6 9 6 20c0 6 5 10 12 10s12-4 12-10C30 9 18 3 18 3Z" /><path d="M18 30V14" /></>,
    tag: <><path d="M4 18 18 4h12v12L16 30Z" /><circle cx="24" cy="10" r="2" /><path d="M8 28 28 8" /></>,
    list: <><path d="M6 9h24M6 18h16M6 27h20" /></>,
    info: <><circle cx="18" cy="18" r="13" /><path d="M18 16v9M18 11v.5" /></>,
  };
  return (
    <div className="value">
      <svg viewBox="0 0 36 36" aria-hidden="true">{paths[icon]}</svg>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
