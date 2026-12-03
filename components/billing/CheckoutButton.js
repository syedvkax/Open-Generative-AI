'use client';

import { useState } from 'react';

// Starts Stripe Checkout for a plan or a top-up pack.
export default function CheckoutButton({ kind, id, children, className = '', busyLabel = 'Opening checkout…', errorClassName = 'mt-2 text-xs text-red-400' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function start() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind, id }),
      });
      if (response.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent('/pricing')}`;
        return;
      }
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || 'Could not start checkout.');
      window.location.href = data.url;
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={start} disabled={busy} className={className}>
        {busy ? busyLabel : children}
      </button>
      {error && <p className={errorClassName}>{error}</p>}
    </div>
  );
}
