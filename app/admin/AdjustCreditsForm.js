'use client';

import { useActionState } from 'react';
import { adjustUserCredits } from './actions';

export default function AdjustCreditsForm() {
  const [state, action, pending] = useActionState(adjustUserCredits, null);

  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <label className="text-xs text-white/50">
        User email
        <input name="email" type="email" required className="mt-1 block h-10 w-64 rounded-md border border-white/10 bg-white/5 px-3 text-sm text-white" />
      </label>
      <label className="text-xs text-white/50">
        Credits (+ give, − take)
        <input name="amount" type="number" required className="mt-1 block h-10 w-36 rounded-md border border-white/10 bg-white/5 px-3 text-sm text-white" />
      </label>
      <button type="submit" disabled={pending} className="h-10 rounded-md bg-[#22d3ee] px-4 text-sm font-semibold text-black disabled:opacity-60">
        {pending ? 'Saving…' : 'Apply'}
      </button>
      {state?.message && (
        <p className={`w-full text-sm ${state.ok ? 'text-green-400' : 'text-red-400'}`}>{state.message}</p>
      )}
    </form>
  );
}
