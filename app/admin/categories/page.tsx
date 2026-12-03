import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { saveCategory } from '@/app/admin/actions';
import type { Category } from '@/lib/types';

const KIND_HELP: Record<Category['kind'], string> = {
  category: 'Products are assigned to it',
  new: 'Shows products marked “New arrival”',
  sale: 'Shows products with a “Was” price',
  plus: 'Shows products marked “Plus size”',
};

function CategoryForm({ c, topLevel }: { c?: Category; topLevel: Category[] }) {
  const p = c?.id ?? 'new';
  return (
    <form action={saveCategory} className="form card" style={{ maxWidth: 'none' }} aria-label={c ? `Edit ${c.name}` : 'New category'}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="form-row">
        <div className="field"><label htmlFor={`${p}-name`}>Name shown to shoppers</label><input id={`${p}-name`} name="name" defaultValue={c?.name} required /></div>
        <div className="field"><label htmlFor={`${p}-slug`}>URL slug</label><input id={`${p}-slug`} name="slug" defaultValue={c?.slug} required /></div>
      </div>
      <div className="field"><label htmlFor={`${p}-desc`}>Short description</label><input id={`${p}-desc`} name="description" defaultValue={c?.description ?? ''} /></div>
      <div className="form-row">
        <div className="field">
          <label htmlFor={`${p}-parent`}>Inside</label>
          <select id={`${p}-parent`} name="parent_id" defaultValue={c?.parent_id ?? ''}>
            <option value="">Nothing — top level of the menu</option>
            {topLevel.filter((t) => t.id !== c?.id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${p}-kind`}>Type</label>
          <select id={`${p}-kind`} name="kind" defaultValue={c?.kind ?? 'category'}>
            {(Object.keys(KIND_HELP) as Category['kind'][]).map((k) => <option key={k} value={k}>{KIND_HELP[k]}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="field"><label htmlFor={`${p}-sort`}>Order in menu</label><input id={`${p}-sort`} name="sort_order" type="number" min={0} defaultValue={c?.sort_order ?? 10} /></div>
        <label className="checkbox" style={{ alignSelf: 'end' }}><input type="checkbox" name="is_active" defaultChecked={c?.is_active ?? true} /><span>Show on site</span></label>
      </div>
      <button className="btn btn-secondary">{c ? 'Save' : 'Add category'}</button>
    </form>
  );
}

export default async function Categories() {
  await requireStaff('products:write');
  const { data } = await createSupabaseAdmin().from('categories').select('*').order('sort_order');
  const all = (data as Category[]) ?? [];
  const topLevel = all.filter((c) => !c.parent_id);

  return (
    <div className="stack">
      <h1>Categories</h1>
      <p className="hint">The site menu is built from this list. Top-level categories with something inside them (like Women) open a submenu. Collections such as “New arrivals” or “Plus size” placed inside Women only show women’s products.</p>
      {topLevel.map((t) => (
        <section key={t.id} className="stack" aria-labelledby={`cat-${t.id}`}>
          <h2 id={`cat-${t.id}`} style={{ fontSize: 22 }}>{t.name}</h2>
          <CategoryForm c={t} topLevel={topLevel} />
          {all.filter((c) => c.parent_id === t.id).map((c) => (
            <div key={c.id} style={{ marginLeft: 28 }}><CategoryForm c={c} topLevel={topLevel} /></div>
          ))}
        </section>
      ))}
      <h2 style={{ fontSize: 22 }}>Add a category</h2>
      <CategoryForm topLevel={topLevel} />
    </div>
  );
}
