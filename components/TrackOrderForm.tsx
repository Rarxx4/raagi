'use client';

import { useActionState } from 'react';
import { lookupOrder, type TrackState } from '@/app/track/actions';
import { OrderTimeline } from '@/components/OrderTimeline';

export function TrackOrderForm() {
  const [state, action, pending] = useActionState<TrackState, FormData>(lookupOrder, {});
  const v = state.view;

  return (
    <div className="stack">
      <form action={action} className="form card" noValidate>
        <div className="form-row">
          <div className="field">
            <label htmlFor="orderNumber">Order number</label>
            <input id="orderNumber" name="orderNumber" inputMode="numeric" autoComplete="off" placeholder="e.g. 1042" required />
          </div>
          <div className="field">
            <label htmlFor="email">Email used at checkout</label>
            <input id="email" name="email" type="email" autoComplete="email" required />
          </div>
        </div>
        <button className="btn btn-primary" disabled={pending}>{pending ? 'Looking…' : 'Track order'}</button>
        <div aria-live="polite">{state.error && <p className="notice notice-error">{state.error}</p>}</div>
      </form>

      {v && (
        <section className="card stack" aria-labelledby="result-h">
          <h2 id="result-h" style={{ fontSize: 22 }}>Order #{v.orderNumber}</h2>
          <OrderTimeline view={v} />
          {v.items.length > 0 && (
            <ul style={{ paddingLeft: 18 }}>
              {v.items.map((i, n) => <li key={n}>{i.quantity} × {i.name} ({i.size}, {i.color})</li>)}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
