'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const box = 'rounded-xl border border-white/10 bg-white/[0.02] p-6 space-y-4';
const btn = 'h-10 rounded-md px-4 text-sm font-semibold disabled:opacity-50';

function safeNext(v) {
  return typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') ? v : '/account';
}

export default function SecurityClient() {
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const [state, setState] = useState({ loading: true });
  const [enroll, setEnroll] = useState(null); // { id, qr, secret }
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [{ data: factors }, { data: aal }] = await Promise.all([
      supabase.auth.mfa.listFactors(),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]);
    const verified = (factors?.totp || []).filter((f) => f.status === 'verified');
    setState({ loading: false, factor: verified[0] || null, level: aal?.currentLevel });
  }, []);

  useEffect(() => { load(); }, [load]);

  async function startSetup() {
    setBusy(true);
    setMessage('');
    const supabase = createClient();
    // Clear half-finished setups first.
    const { data: factors } = await supabase.auth.mfa.listFactors();
    for (const f of factors?.all || []) {
      if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `ThirdIdea ${new Date().toISOString().slice(0, 10)}` });
    setBusy(false);
    if (error) return setMessage(error.message);
    setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function verify(factorId) {
    setBusy(true);
    setMessage('');
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    setBusy(false);
    if (error) return setMessage('That code did not work. Check the time on your phone and try the newest code.');
    window.location.href = next;
  }

  async function remove() {
    if (!state.factor) return;
    if (!window.confirm('Turn off two-factor sign-in for this account?')) return;
    setBusy(true);
    const { error } = await createClient().auth.mfa.unenroll({ factorId: state.factor.id });
    setBusy(false);
    if (error) return setMessage(error.message);
    setMessage('Two-factor sign-in is off.');
    load();
  }

  if (state.loading) return <p className="text-sm text-white/50">Loading…</p>;

  const codeInput = (
    <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code"
      placeholder="123456" className="h-11 w-40 rounded-md border border-white/10 bg-white/5 px-3 text-lg tracking-[0.3em]" />
  );

  return (
    <div className="space-y-4">
      {state.factor && state.level !== 'aal2' && (
        <div className={box}>
          <p className="font-semibold">Enter the code from your authenticator app</p>
          {codeInput}
          <button className={`${btn} bg-[#22d3ee] text-black`} disabled={busy || code.length !== 6} onClick={() => verify(state.factor.id)}>Continue</button>
        </div>
      )}

      {state.factor && state.level === 'aal2' && (
        <div className={box}>
          <p className="font-semibold text-emerald-300">Two-factor sign-in is on.</p>
          <p className="text-sm text-white/50">You will be asked for a code from your app when you open admin pages.</p>
          <button className={`${btn} bg-red-500/20 text-red-300`} disabled={busy} onClick={remove}>Turn off</button>
          {params.get('next') && <a href={next} className={`${btn} inline-flex items-center bg-white/10 ml-2`}>Continue</a>}
        </div>
      )}

      {!state.factor && !enroll && (
        <div className={box}>
          <p className="font-semibold">Two-factor sign-in is off.</p>
          <button className={`${btn} bg-[#22d3ee] text-black`} disabled={busy} onClick={startSetup}>Set it up</button>
        </div>
      )}

      {enroll && (
        <div className={box}>
          <p className="font-semibold">1. Scan this with your authenticator app</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={enroll.qr} alt="QR code for your authenticator app" className="h-48 w-48 rounded bg-white p-2" />
          <p className="text-xs text-white/50 break-all">Or type this key: <span className="font-mono text-white/80">{enroll.secret}</span></p>
          <p className="font-semibold">2. Enter the 6-digit code it shows</p>
          {codeInput}
          <button className={`${btn} bg-[#22d3ee] text-black`} disabled={busy || code.length !== 6} onClick={() => verify(enroll.id)}>Turn on</button>
        </div>
      )}

      {message && <p className="text-sm text-amber-300" role="status">{message}</p>}
    </div>
  );
}
