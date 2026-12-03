import type { ReactNode } from 'react';

/**
 * Renders owner-edited text as React elements (no raw HTML, so no injection).
 * Blank line = paragraph · "## " = heading · "- " = bullet · "Q: "/"A: " = FAQ.
 * [PLACEHOLDER …] text is highlighted so unfinished copy is easy to spot.
 */
export function RichText({ text, headingLevel = 2 }: { text: string; headingLevel?: 2 | 3 }) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const out: ReactNode[] = [];
  const H = (headingLevel === 2 ? 'h2' : 'h3') as 'h2' | 'h3';

  blocks.forEach((block, i) => {
    const lines = block.split('\n').filter((l) => l.trim() !== '');
    if (!lines.length) return;

    if (lines.every((l) => l.startsWith('- '))) {
      out.push(
        <ul key={i} className="rt-list">
          {lines.map((l, j) => (
            <li key={j}>{inline(l.slice(2))}</li>
          ))}
        </ul>,
      );
      return;
    }

    if (lines[0].startsWith('Q: ')) {
      const q = lines[0].slice(3);
      const a = lines.slice(1).map((l) => (l.startsWith('A: ') ? l.slice(3) : l)).join(' ');
      out.push(
        <details key={i} className="faq-item">
          <summary>{inline(q)}</summary>
          <p>{inline(a)}</p>
        </details>,
      );
      return;
    }

    lines.forEach((l, j) => {
      if (l.startsWith('## ')) out.push(<H key={`${i}-${j}`}>{inline(l.slice(3))}</H>);
      else if (l.startsWith('- ')) out.push(<ul key={`${i}-${j}`} className="rt-list"><li>{inline(l.slice(2))}</li></ul>);
      else out.push(<p key={`${i}-${j}`}>{inline(l)}</p>);
    });
  });

  return <div className="rich-text">{out}</div>;
}

/** Highlight [PLACEHOLDER …] spans. */
export function inline(s: string): ReactNode {
  const parts = s.split(/(\[PLACEHOLDER[^\]]*\])/g);
  return parts.map((p, i) =>
    p.startsWith('[PLACEHOLDER') ? (
      <mark key={i} className="placeholder-text">
        {p}
      </mark>
    ) : (
      p
    ),
  );
}
