/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { getPublishedPosts } from '@/lib/catalog';
import { inline } from '@/components/RichText';

export const metadata: Metadata = { title: 'Blog', description: 'Notes from Raagi on fabric, comfort and getting dressed with fewer decisions.', alternates: { canonical: '/blog' } };

export default async function BlogIndex() {
  const posts = await getPublishedPosts();
  return (
    <div className="container" style={{ paddingBottom: 80 }}>
      <header className="page-head">
        <h1>Blog</h1>
        <p className="lead">Notes on fabric, comfort and getting dressed with fewer decisions.</p>
      </header>
      {posts.length === 0 ? (
        <p className="notice">No posts yet. Check back soon.</p>
      ) : (
        <ul className="blog-grid">
          {posts.map((p) => (
            <li key={p.id}>
              <article className="blog-card">
                <div className="blog-card-media">
                  {p.cover_url ? (
                    <img src={p.cover_url} alt={p.cover_alt ?? ''} loading="lazy" />
                  ) : (
                    <div className="placeholder-img" role="img" aria-label="Image placeholder"><span>Image placeholder</span></div>
                  )}
                </div>
                <div className="blog-card-body">
                  {p.published_at && <p className="hint"><time dateTime={p.published_at}>{new Date(p.published_at).toLocaleDateString('en', { dateStyle: 'long' })}</time></p>}
                  <h2><Link href={`/blog/${p.slug}`}>{inline(p.title)}</Link></h2>
                  {p.excerpt && <p>{inline(p.excerpt)}</p>}
                  <p className="blog-read" aria-hidden="true">Read post →</p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
