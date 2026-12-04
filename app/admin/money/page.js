import Link from 'next/link';
import AdminShell, { Stat, btnGhost, card, rolesFor } from '@/components/admin/AdminShell';
import { requireAdminPage } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { PLANS, CREDITS_PER_USD } from '@/lib/billing/plans';

export const metadata = { title: 'Money (admin)' };
export const dynamic = 'force-dynamic';

const usd = (n) => `$${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (a, b) => (b > 0 ? `${Math.round((a / b) * 100)}%` : '—');

// Stripe's standard card fee as an estimate (international cards cost more).
const stripeFee = (amount) => amount * 0.029 + 0.3;

export default async function AdminMoneyPage({ searchParams }) {
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin/money'), '/admin/money');
  const params = (await searchParams) || {};
  const days = [7, 30, 90, 365].includes(Number(params.days)) ? Number(params.days) : 30;
  const since = new Date(Date.now() - days * 86400000).toISOString();

  const db = createAdminClient();
  const [{ data: payments }, { data: gens }, { data: credits }, { data: subs }, { data: comms }, { data: payouts }] = await Promise.all([
    db.from('payments').select('id, user_id, kind, item, amount_usd, tax_usd, refunded_usd, created_at').gte('created_at', since).order('created_at', { ascending: false }).limit(20000),
    db.from('generations').select('cost_usd, charged_credits, status').gte('created_at', since).limit(50000),
    db.from('profiles').select('credits').gt('credits', 0).limit(100000),
    db.from('subscriptions').select('plan, status'),
    db.from('affiliate_commissions').select('commission_usd, status, created_at').neq('status', 'void').gte('created_at', since).limit(20000),
    db.from('affiliate_payouts').select('amount_usd, paid_at').gte('paid_at', since),
  ]);

  const rows = payments || [];
  const revenue = rows.reduce((s, p) => s + Number(p.amount_usd), 0);
  const refunds = rows.reduce((s, p) => s + Number(p.refunded_usd || 0), 0);
  const tax = rows.reduce((s, p) => s + Number(p.tax_usd || 0), 0);
  const fees = rows.reduce((s, p) => s + stripeFee(Number(p.amount_usd) + Number(p.tax_usd || 0)), 0);
  const modelCost = (gens || []).filter((g) => g.status !== 'failed').reduce((s, g) => s + Number(g.cost_usd || 0), 0);
  const commissions = (comms || []).reduce((s, c) => s + Number(c.commission_usd), 0);
  const paidOut = (payouts || []).reduce((s, p) => s + Number(p.amount_usd), 0);
  const net = revenue - refunds;
  const margin = net - modelCost - fees - commissions;

  const outstanding = (credits || []).reduce((s, p) => s + Number(p.credits), 0);
  const liability = outstanding / (CREDITS_PER_USD || 100);
  const active = (subs || []).filter((s) => ['active', 'trialing'].includes(s.status));
  const mrr = active.reduce((s, sub) => s + (PLANS.find((p) => p.id === sub.plan)?.priceUsd || 0), 0);

  const byKind = rows.reduce((acc, p) => ({ ...acc, [p.kind]: (acc[p.kind] || 0) + Number(p.amount_usd) - Number(p.refunded_usd || 0) }), {});
  const byDay = Object.entries(rows.reduce((acc, p) => {
    const d = p.created_at.slice(0, 10);
    acc[d] = (acc[d] || 0) + Number(p.amount_usd) - Number(p.refunded_usd || 0);
    return acc;
  }, {})).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 31);
  const maxDay = Math.max(1, ...byDay.map(([, v]) => v));

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin/money" title="Money"
      subtitle="Amounts before sales tax. Stripe fees are estimated at 2.9% + $0.30 per payment; your Stripe dashboard has the exact figures. Payments are recorded from the day this view went live.">
      <div className="flex gap-2">
        {[7, 30, 90, 365].map((d) => (
          <Link key={d} href={`/admin/money?days=${d}`} className={`${btnGhost} ${d === days ? 'ring-1 ring-[#22d3ee]' : ''}`}>{d === 365 ? '1 year' : `${d} days`}</Link>
        ))}
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Revenue (after refunds)" value={usd(net)} hint={`${rows.length} payments · refunds ${usd(refunds)}`} />
        <Stat label="Model cost (MuAPI)" value={usd(modelCost)} hint={`${pct(modelCost, net)} of revenue`} />
        <Stat label="Stripe fees (estimate)" value={usd(fees)} hint={`Sales tax collected: ${usd(tax)}`} />
        <Stat label="Affiliate commission" value={usd(commissions)} hint={`Paid out this period: ${usd(paidOut)}`} />
      </section>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Margin after these costs" value={<span className={margin < 0 ? 'text-red-300' : 'text-emerald-300'}>{usd(margin)}</span>} hint={`${pct(margin, net)} of revenue, before hosting and other fixed costs`} />
        <Stat label="Monthly recurring revenue" value={usd(mrr)} hint={`${active.length} active subscriptions`} />
        <Stat label="Credits users still hold" value={outstanding.toLocaleString()} hint={`Up to ${usd(liability)} of model cost if all are used`} />
        <Stat label="Subscriptions vs top-ups" value={`${usd(byKind.subscription)} / ${usd(byKind.topup)}`} />
      </section>

      <section className={card}>
        <h2 className="font-bold mb-3">Revenue by day</h2>
        {byDay.length === 0 ? <p className="text-sm text-white/50">No payments in this period yet.</p> : (
          <div className="space-y-1">
            {byDay.map(([d, v]) => (
              <div key={d} className="flex items-center gap-3 text-sm">
                <span className="w-24 text-white/50">{d}</span>
                <span className="h-3 rounded bg-gradient-to-r from-[#7c5cff] to-[#22d3ee]" style={{ width: `${Math.max(2, (v / maxDay) * 60)}%` }} />
                <span>{usd(v)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold mb-3">Recent payments</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-white/40"><tr><th className="py-2 font-medium">Date</th><th className="py-2 font-medium">What</th><th className="py-2 font-medium">User</th><th className="py-2 font-medium text-right">Amount</th></tr></thead>
          <tbody>
            {rows.slice(0, 50).map((p) => (
              <tr key={p.id} className="border-t border-white/5">
                <td className="py-1.5 text-white/50">{new Date(p.created_at).toLocaleString()}</td>
                <td className="py-1.5">{p.kind} · {p.item}</td>
                <td className="py-1.5">{p.user_id ? <Link href={`/admin/users/${p.user_id}`} className="underline text-white/70">open</Link> : '—'}</td>
                <td className="py-1.5 text-right">{usd(p.amount_usd)}{Number(p.refunded_usd) ? <span className="text-red-300"> (−{usd(p.refunded_usd)})</span> : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </AdminShell>
  );
}
