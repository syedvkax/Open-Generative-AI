'use client';

import { useState } from 'react';

// Opens the Stripe customer portal (change plan, cancel, invoices, card).
export default function ManageBillingButton({ className = '' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function open() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/billing/portal', { method: 'POST' });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || 'Could not open billing.');
      window.location.href = data.url;
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={open} disabled={busy} className={className}>
        {busy ? 'Opening…' : 'Manage billing'}
      </button>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}
