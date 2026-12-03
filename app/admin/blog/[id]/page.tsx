/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { saveBlogPost, deleteBlogPost } from '@/app/admin/actions';
import type { BlogPost } from '@/lib/types';

/** For <input type="datetime-local">: local time without seconds. */
const toLocalInput = (iso: string | null | undefined) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

/** /admin/blog/new creates; /admin/blog/<id> edits. */
export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff('blog:write');
  const { id } = await params;
  const isNew = id === 'new';
  if (!isNew && !z.uuid().safeParse(id).success) notFound();
  const post = isNew ? null : ((await createSupabaseAdmin().from('blog_posts').select('*').eq('id', id).maybeSingle()).data as BlogPost | null);
  if (!isNew && !post) notFound();

  return (
    <div className="stack">
      <p><Link className="link" href="/admin/blog">← All posts</Link></p>
      <h1>{isNew ? 'Write a post' : 'Edit post'}</h1>
      {post?.is_published && <p><Link className="link" href={`/blog/${post.slug}`}>View on site</Link></p>}

      <form action={saveBlogPost} className="form card" style={{ maxWidth: 820 }}>
        {post && <input type="hidden" name="id" value={post.id} />}
        <div className="field"><label htmlFor="title">Title</label><input id="title" name="title" required defaultValue={post?.title} /></div>
        <div className="form-row">
          <div className="field"><label htmlFor="slug">URL slug</label><input id="slug" name="slug" required pattern="[a-z0-9-]+" defaultValue={post?.slug} aria-describedby="slug-hint" /><p id="slug-hint" className="hint">e.g. choosing-soft-fabrics → /blog/choosing-soft-fabrics</p></div>
          <div className="field"><label htmlFor="author">Author (optional)</label><input id="author" name="author" defaultValue={post?.author ?? ''} /></div>
        </div>
        <div className="field"><label htmlFor="excerpt">Short summary (shown on the blog list)</label><textarea id="excerpt" name="excerpt" rows={3} defaultValue={post?.excerpt ?? ''} /></div>
        <div className="field">
          <label htmlFor="body">Post</label>
          <p id="body-hint" className="hint">Blank line = new paragraph · “## ” = heading · “- ” = bullet point. Describe product features only — no medical claims.</p>
          <textarea id="body" name="body" rows={18} defaultValue={post?.body ?? ''} aria-describedby="body-hint" />
        </div>

        <fieldset className="form" style={{ border: 'none', padding: 0 }}>
          <legend className="label">Cover image (optional)</legend>
          {post?.cover_url && (
            <>
              <img src={post.cover_url} alt={post.cover_alt ?? ''} style={{ width: 240, borderRadius: 8 }} />
              <label className="checkbox"><input type="checkbox" name="remove_cover" /><span>Remove this cover</span></label>
            </>
          )}
          <div className="field"><label htmlFor="cover">{post?.cover_url ? 'Replace with' : 'Upload'} (JPG, PNG, WebP or AVIF, up to 5 MB)</label><input id="cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp,image/avif" /></div>
          <div className="field"><label htmlFor="cover_alt">Describe the cover image (alt text)</label><input id="cover_alt" name="cover_alt" defaultValue={post?.cover_alt ?? ''} /></div>
        </fieldset>

        <div className="form-row">
          <div className="field"><label htmlFor="published_at">Publish date (optional — a future date schedules it; times are in UTC when live)</label><input id="published_at" name="published_at" type="datetime-local" defaultValue={toLocalInput(post?.published_at)} /></div>
          <label className="checkbox" style={{ alignSelf: 'end' }}><input type="checkbox" name="is_published" defaultChecked={post?.is_published} /><span>Published (visible on the site)</span></label>
        </div>
        <button className="btn btn-primary">Save post</button>
      </form>

      {post && (
        <form action={deleteBlogPost} className="card stack">
          <input type="hidden" name="id" value={post.id} />
          <h2 style={{ fontSize: 20 }}>Delete post</h2>
          <p className="hint">Permanent. To hide it but keep it, untick “Published” instead.</p>
          <button className="btn btn-danger">Delete this post</button>
        </form>
      )}
    </div>
  );
}
