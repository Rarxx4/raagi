'use client';

import { useSearchParams } from 'next/navigation';

/** Shows ?saved= / ?error= messages set by admin actions. */
export function Flash() {
  const sp = useSearchParams();
  const saved = sp.get('saved');
  const error = sp.get('error');
  if (error) return <p className="notice notice-error" role="alert" style={{ marginBottom: 18 }}>{error}</p>;
  if (saved) return <p className="notice notice-success" role="status" style={{ marginBottom: 18 }}>{saved}</p>;
  return null;
}
