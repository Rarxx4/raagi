'use client';

import { useState, type ReactNode } from 'react';

/**
 * Collection header: title on the left, product count + "Filter" pill on the right,
 * category pills underneath, and the filter form in a drawer that opens on request
 * (so products always come first). Starts closed on the server too — nothing jumps.
 */
export function FiltersPanel({
  label,
  startOpen,
  title,
  meta,
  nav,
  children,
}: {
  label: string;
  startOpen: boolean;
  title: ReactNode;
  meta: ReactNode;
  nav: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(startOpen);
  return (
    <div className={`filters-panel${open ? ' is-open' : ''}`}>
      <div className="collection-head">
        <div>{title}</div>
        <div className="collection-meta">
          {meta}
          <button
            type="button"
            className="pill pill-dark filters-toggle"
            aria-expanded={open}
            aria-controls="shop-filters"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Hide filters' : label}
          </button>
        </div>
      </div>
      <div className="collection-nav">{nav}</div>
      <div id="shop-filters" className="filters-body" hidden={!open}>
        {children}
      </div>
    </div>
  );
}
