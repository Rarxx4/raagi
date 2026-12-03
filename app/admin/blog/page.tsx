import Link from 'next/link';
import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';

export default async function AdminBlog() {
  await requireStaff('blog:write');
  const { data } = await createSupabaseAdmin()
    .from('blog_posts')
    .select('id, title, slug, is_published, published_at, updated_at')
    .order('updated_at', { ascending: false });
  const now = Date.now();

  return (
    <div className="stack">
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <h1>Blog</h1>
        <Link href="/admin/blog/new" className="btn btn-primary">Write a post</Link>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th scope="col">Title</th><th scope="col">Status</th><th scope="col">Last edited</th></tr></thead>
        <tbody>
          {(data ?? []).map((p) => {
            const scheduled = p.is_published && p.published_at && new Date(p.published_at).getTime() > now;
            return (
              <tr key={p.id}>
                <td><Link className="link" href={`/admin/blog/${p.id}`}>{p.title}</Link></td>
                <td>
                  <span className={`status ${p.is_published && !scheduled ? 'status-paid' : ''}`}>
                    {!p.is_published ? 'Draft' : scheduled ? `Scheduled ${new Date(p.published_at!).toLocaleDateString('en')}` : 'Published'}
                  </span>
                </td>
                <td>{new Date(p.updated_at).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}</td>
              </tr>
            );
          })}
        </tbody>
      </table></div>
    </div>
  );
}
