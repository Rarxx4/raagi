/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPostBySlug } from '@/lib/catalog';
import { RichText, inline } from '@/components/RichText';
import { cleanDescription, SITE_NAME } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPostBySlug((await params).slug);
  if (!post) return { title: 'Post not found', robots: { index: false } };
  const title = post.title.replace(/\[PLACEHOLDER[^\]]*\]\s*/g, '').trim() || 'Blog';
  const description = cleanDescription(post.excerpt || post.body);
  const path = `/blog/${post.slug}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'article',
      siteName: SITE_NAME,
      locale: 'en_AU',
      url: path,
      title,
      description,
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      images: post.cover_url ? [{ url: post.cover_url, alt: post.cover_alt || title }] : ['/images/hero.jpg'],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const post = await getPostBySlug((await params).slug);
  if (!post) notFound();

  return (
    <article className="container" style={{ paddingBottom: 80, maxWidth: 820 }}>
      <nav aria-label="Breadcrumb" className="breadcrumbs" style={{ paddingTop: 28 }}>
        <ol>
          <li><Link href="/">Home</Link></li>
          <li><Link href="/blog">Blog</Link></li>
          <li><span aria-current="page">{post.title.replace(/\[PLACEHOLDER\]\s*/g, '')}</span></li>
        </ol>
      </nav>
      <header style={{ margin: '12px 0 28px' }}>
        <h1>{inline(post.title)}</h1>
        <p className="hint" style={{ marginTop: 10 }}>
          {post.author && <>By {post.author} · </>}
          {post.published_at && <time dateTime={post.published_at}>{new Date(post.published_at).toLocaleDateString('en', { dateStyle: 'long' })}</time>}
        </p>
      </header>
      {post.cover_url && (
        <div className="split-media" style={{ marginBottom: 32 }}>
          <img src={post.cover_url} alt={post.cover_alt ?? ''} />
        </div>
      )}
      <RichText text={post.body} />
      <p style={{ marginTop: 40 }}><Link className="link" href="/blog">← All posts</Link></p>
    </article>
  );
}
