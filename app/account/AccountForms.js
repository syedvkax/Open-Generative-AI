'use client';

import { useActionState } from 'react';
import { redeemCode } from './actions';

export function RedeemForm() {
  const [state, action, pending] = useActionState(redeemCode, null);
  return (
    <form action={action} className="flex flex-wrap gap-2 items-center">
      <input name="code" placeholder="GIFT CODE" className="h-10 rounded-md border border-white/10 bg-white/5 px-3 text-sm uppercase" />
      <button disabled={pending} className="h-10 rounded-md bg-white/10 px-4 text-sm font-semibold hover:bg-white/15 disabled:opacity-50">{pending ? 'Checking…' : 'Redeem'}</button>
      {state?.message && <span className={`text-sm ${state.ok ? 'text-emerald-300' : 'text-red-300'}`}>{state.message}</span>}
    </form>
  );
}
