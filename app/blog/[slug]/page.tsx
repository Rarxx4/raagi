/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPostBySlug } from '@/lib/catalog';
import { RichText, inline } from '@/components/RichText';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPostBySlug((await params).slug);
  return post ? { title: post.title.replace(/\[PLACEHOLDER\]\s*/g, ''), description: post.excerpt ?? undefined } : { title: 'Post not found' };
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
