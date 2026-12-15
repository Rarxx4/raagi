/**
 * Shown instantly while the next page loads (pages are rendered on the server and can
 * take a moment). The header and footer stay in place; only the page area changes.
 */
export default function Loading() {
  return (
    <div className="page-loading" role="status">
      <span className="page-loading-bar" aria-hidden="true" />
      <span className="visually-hidden">Loading…</span>
    </div>
  );
}
