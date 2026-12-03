'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import s from '@/components/site/site.module.css';
import { applyAffiliateAction, updatePayoutAction } from './actions';

export function CopyLink({ url, copyLabel, copiedLabel, label }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.getElementById(`link-${label}`);
      input?.select();
      document.execCommand?.('copy');
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <div className={s.linkBox}>
      <input id={`link-${label}`} className={s.linkInput} value={url} readOnly aria-label={label} onFocus={(e) => e.target.select()} />
      <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={copy} aria-live="polite">
        {copied ? copiedLabel : copyLabel}
      </button>
    </div>
  );
}

function PayoutFields({ L, method = 'paypal', email = '' }) {
  return (
    <div className={s.formRow}>
      <label className={s.field}>
        {L.payout}
        <select name="payoutMethod" className={s.select} defaultValue={method}>
          <option value="paypal">PayPal</option>
          <option value="wise">Wise</option>
        </select>
      </label>
      <label className={s.field}>
        {L.payoutEmail}
        <input name="payoutEmail" type="email" required className={s.input} defaultValue={email} dir="ltr" />
      </label>
    </div>
  );
}

export function ApplyForm({ L, origin }) {
  const [state, action, pending] = useActionState(applyAffiliateAction, null);
  const [code, setCode] = useState('');
  const preview = `${origin}/?ref=${code.trim().toLowerCase() || 'yourname'}`;

  return (
    <form action={action} className={s.form}>
      <div className={s.formRow}>
        <label className={s.field}>
          {L.name}
          <input name="fullName" required maxLength={120} className={s.input} autoComplete="name" />
        </label>
        <label className={s.field}>
          {L.country}
          <input name="country" maxLength={80} className={s.input} autoComplete="country-name" />
        </label>
      </div>
      <label className={s.field}>
        {L.channels}
        <textarea name="channels" required maxLength={2000} className={s.textarea} placeholder="https://youtube.com/@yourchannel" dir="ltr" />
      </label>
      <div className={s.formRow}>
        <label className={s.field}>
          {L.audience}
          <input name="audienceSize" inputMode="numeric" maxLength={12} className={s.input} dir="ltr" />
        </label>
        <label className={s.field}>
          {L.code}
          <input name="code" required minLength={3} maxLength={24} pattern="[a-zA-Z0-9][a-zA-Z0-9\-]{2,23}"
            className={s.input} value={code} onChange={(e) => setCode(e.target.value)} dir="ltr" />
          <small dir="ltr">{L.codeHelp.replace('{url}', preview)}</small>
        </label>
      </div>
      <label className={s.field}>
        {L.plan}
        <textarea name="promotionPlan" maxLength={2000} className={s.textarea} />
      </label>
      <PayoutFields L={L} />
      <label className={s.checkRow}>
        <input type="checkbox" name="agree" required />
        <span>{L.agree} (<Link href="/affiliate-terms" target="_blank" style={{ color: '#22d3ee' }}>{L.terms}</Link>)</span>
      </label>
      {state?.error && <p className={s.formError} role="alert">{L.errors[state.error] || L.errors.server}</p>}
      <div>
        <button type="submit" className={`${s.btn} ${s.btnPrimary} ${s.btnLg}`} disabled={pending}>
          {pending ? L.sending : L.submit}
        </button>
      </div>
    </form>
  );
}

export function PayoutForm({ L, method, email }) {
  const [state, action, pending] = useActionState(updatePayoutAction, null);
  return (
    <form action={action} className={s.form}>
      <PayoutFields L={L} method={method} email={email} />
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <button type="submit" className={`${s.btn} ${s.btnGhost}`} disabled={pending}>{pending ? L.sending : L.save}</button>
        {state?.ok && <span className={s.formOk}>{L.saved}</span>}
        {state?.error && <span className={s.formError}>{L.errors[state.error] || L.errors.server}</span>}
      </div>
    </form>
  );
}
