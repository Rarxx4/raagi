'use client';

import { useState, type ReactNode } from 'react';

/**
 * Shop filters. Desktop: always visible in the sidebar (CSS ignores the toggle).
 * Phone/tablet: collapsed behind a "Filters" button so products come first.
 * Starts closed on the server too, so nothing jumps while the page loads.
 */
export function FiltersPanel({ label, startOpen, children }: { label: string; startOpen: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <div className={`filters-panel${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="btn btn-secondary btn-block filters-toggle"
        aria-expanded={open}
        aria-controls="shop-filters"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Hide filters' : label}
      </button>
      <div id="shop-filters" className="filters-body">{children}</div>
    </div>
  );
}
