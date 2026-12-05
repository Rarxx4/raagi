import type { TrackingView } from '@/lib/delivery';

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Sydney' }) : null;

/**
 * Order progress as a plain vertical list: done steps are ticked with a time,
 * the current step is marked, upcoming steps are muted. No animation.
 */
export function OrderTimeline({ view }: { view: TrackingView }) {
  return (
    <div className="stack">
      {view.problem === 'checking' && (
        <p className="notice notice-warn">Your payment was received. We’re checking one thing on your order and will email you shortly.</p>
      )}
      {view.problem === 'cancelled' && <p className="notice notice-error">This order was cancelled. If you were charged, the refund is on its way.</p>}
      {view.problem === 'refunded' && <p className="notice">This order was refunded.</p>}

      {view.estimate && (
        <p className="eta">
          <span className="eta-label">Estimated delivery</span>
          <strong>{view.estimate}</strong>
        </p>
      )}
      {view.deliveredAt && (
        <p className="eta">
          <span className="eta-label">Delivered</span>
          <strong>{when(view.deliveredAt)}</strong>
        </p>
      )}

      {!view.problem && (
        <ol className="timeline" aria-label="Order progress">
          {view.steps.map((s) => (
            <li key={s.key} className={s.done ? 'is-done' : 'is-todo'} aria-current={s.current ? 'step' : undefined}>
              <span className="tl-dot" aria-hidden="true">{s.done ? '✓' : ''}</span>
              <span className="tl-text">
                <span className="tl-label">{s.label}</span>
                {s.done && s.at && <span className="tl-time">{when(s.at)}</span>}
                {!s.done && <span className="visually-hidden">(not yet)</span>}
              </span>
            </li>
          ))}
        </ol>
      )}

      {(view.carrier || view.trackingNumber) && (
        <div className="notice">
          <p>
            <strong>Courier:</strong> {view.carrier ?? '—'}
            {view.trackingNumber && <> · <strong>Tracking number:</strong> {view.trackingNumber}</>}
          </p>
          {view.trackingUrl && (
            <p style={{ marginTop: 10 }}>
              <a className="btn btn-secondary btn-small" href={view.trackingUrl} target="_blank" rel="noopener noreferrer">
                Track parcel with {view.carrier ?? 'the courier'} <span className="visually-hidden">(opens in a new tab)</span>
              </a>
            </p>
          )}
        </div>
      )}

      {view.notes.length > 0 && (
        <div>
          <h3 style={{ fontSize: 17, fontFamily: 'var(--font-sans)' }}>Updates from us</h3>
          <ul className="tl-notes">
            {view.notes.map((n, i) => (
              <li key={i}><span className="tl-time">{when(n.at)}</span> {n.text}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
