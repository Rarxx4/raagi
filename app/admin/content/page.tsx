import { requireStaff } from '@/lib/auth';
import { getContent } from '@/lib/content';
import { CONTENT_GROUPS } from '@/lib/content-defaults';
import { saveContent } from '@/app/admin/actions';
import { HeroVideoUploader } from '@/components/HeroVideoUploader';

const LABELS: Record<string, string> = {
  promo_link_href: 'Promotion button link (a page on this site, e.g. /shop/sale)',
  newsletter_consent_text: 'Newsletter consent wording (shown next to the checkbox and stored with each signup)',
};

export default async function ContentAdmin() {
  await requireStaff('content:write');
  const content = await getContent();
  return (
    <div className="stack">
      <h1>Site content</h1>
      <div className="notice">
        <p>Anything still marked <mark className="placeholder-text">[PLACEHOLDER …]</mark> is highlighted on the live site. Replace it before launch.</p>
        <p>Formatting in long text: blank line = new paragraph · <code>## </code> = heading · <code>- </code> = bullet · <code>Q: </code>/<code>A: </code> = FAQ question and answer.</p>
        <p>On the <strong>Our story</strong> page, each <code>## </code> heading becomes its own chapter with a photo.</p>
      </div>
      <HeroVideoUploader current={content.hero_video_url} />
      <form action={saveContent} className="stack">
        {CONTENT_GROUPS.map((g) => (
          <fieldset key={g.title} className="card form" style={{ maxWidth: 'none' }}>
            <legend><h2 style={{ fontSize: 20 }}>{g.title}</h2></legend>
            {g.keys.map((k) => {
              const long = k.startsWith('page_') || content[k].length > 120;
              return (
                <div key={k} className="field">
                  <label htmlFor={k}>{LABELS[k] ?? k.replace(/_/g, ' ').replace(/^page /, 'Page: ')}</label>
                  {long ? (
                    <textarea id={k} name={k} defaultValue={content[k]} rows={k.startsWith('page_') ? 12 : 4} />
                  ) : (
                    <input id={k} name={k} defaultValue={content[k]} />
                  )}
                </div>
              );
            })}
          </fieldset>
        ))}
        <button className="btn btn-primary">Save all content</button>
      </form>
    </div>
  );
}
