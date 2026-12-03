import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isAdmin } from '@/lib/admin';
import { summarizeCommissions, MIN_PAYOUT_USD } from '@/lib/referrals/rules';
import { setAffiliateStatus, setTaxForm, recordPayout } from './actions';

export const metadata = { title: 'Affiliates — Admin — ThirdIdea' };
export const dynamic = 'force-dynamic';

const usd = (n) => `$${Number(n || 0).toFixed(2)}`;
const btn = 'h-9 rounded-md px-3 text-sm font-semibold disabled:opacity-40';
const input = 'h-9 rounded-md border border-white/10 bg-white/5 px-3 text-sm text-white';

function StatusButton({ userId, status, label, className }) {
  return (
    <form action={setAffiliateStatus}>
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="status" value={status} />
      <button type="submit" className={`${btn} ${className}`}>{label}</button>
    </form>
  );
}

export default async function AdminAffiliatesPage({ searchParams }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin/affiliates');
  if (!isAdmin(user)) notFound();

  const params = (await searchParams) || {};
  const db = createAdminClient();
  const [{ data: affiliates }, { data: commissions }, { data: referrals }, { data: payouts }] = await Promise.all([
    db.from('affiliates').select('*').order('applied_at', { ascending: false }).limit(1000),
    db.from('affiliate_commissions').select('affiliate_user_id, commission_usd, status, available_at').neq('status', 'void').limit(50000),
    db.from('referrals').select('referrer_user_id, kind, first_paid_at').limit(50000),
    db.from('affiliate_payouts').select('affiliate_user_id, amount_usd, method, reference, paid_at, paid_by').order('paid_at', { ascending: false }).limit(30),
  ]);

  const ids = (affiliates || []).map((a) => a.user_id);
  const { data: profiles } = ids.length
    ? await db.from('profiles').select('id, email').in('id', ids)
    : { data: [] };
  const emailOf = Object.fromEntries((profiles || []).map((p) => [p.id, p.email]));

  const byAffiliate = (rows, key) => (rows || []).reduce((acc, r) => {
    (acc[r[key]] ||= []).push(r);
    return acc;
  }, {});
  const comm = byAffiliate(commissions, 'affiliate_user_id');
  const refs = byAffiliate((referrals || []).filter((r) => r.kind === 'affiliate'), 'referrer_user_id');
  const friendRefs = (referrals || []).filter((r) => r.kind === 'friend');

  const pending = (affiliates || []).filter((a) => a.status === 'pending');
  const approved = (affiliates || []).filter((a) => a.status === 'approved');
  const other = (affiliates || []).filter((a) => ['rejected', 'suspended'].includes(a.status));

  const totals = approved.reduce((acc, a) => {
    const t = summarizeCommissions(comm[a.user_id] || []);
    acc.pending += t.pending; acc.available += t.available; acc.paid += t.paid;
    return acc;
  }, { pending: 0, available: 0, paid: 0 });

  return (
    <main className="min-h-screen bg-[#050505] text-white px-6 py-12">
      <div className="max-w-6xl mx-auto space-y-10">
        <div>
          <Link href="/admin" className="text-sm text-white/60 hover:text-white">← Admin</Link>
          <h1 className="text-3xl font-bold mt-3">Affiliates and referrals</h1>
          <p className="text-sm text-white/50">Pay affiliates in PayPal or Wise first, then record the payout here with the transaction id.</p>
        </div>

        {params.msg && <p className="rounded-md border border-[#22d3ee]/30 bg-[#22d3ee]/10 px-4 py-3 text-sm">{params.msg}</p>}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ['Pending applications', pending.length],
            ['Approved affiliates', approved.length],
            ['On hold (30 days)', usd(totals.pending)],
            ['Ready to pay', usd(totals.available)],
            ['Paid out (all time)', usd(totals.paid)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
              <p className="text-xs text-white/50">{label}</p>
              <p className="mt-1 text-2xl font-bold">{value}</p>
            </div>
          ))}
        </section>
        <p className="text-sm text-white/50">Invite-a-friend: {friendRefs.length} sign-ups, {friendRefs.filter((r) => r.first_paid_at).length} paid.</p>

        <section>
          <h2 className="text-lg font-bold mb-3">Applications waiting for review</h2>
          {pending.length === 0 && <p className="text-sm text-white/50">None right now.</p>}
          <div className="space-y-4">
            {pending.map((a) => (
              <div key={a.user_id} className="rounded-xl border border-white/10 bg-white/[0.02] p-5 space-y-2 text-sm">
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="text-base font-bold">{a.full_name} <span className="text-white/50 font-normal">({emailOf[a.user_id]})</span></p>
                    <p className="text-white/50">Link name: <b className="text-white">{a.code}</b> · {a.country || 'country not given'} · audience {a.audience_size ? Number(a.audience_size).toLocaleString() : 'not given'} · applied {new Date(a.applied_at).toLocaleDateString()}</p>
                  </div>
                  <div className="flex gap-2">
                    <StatusButton userId={a.user_id} status="approved" label="Approve" className="bg-[#22d3ee] text-black" />
                    <StatusButton userId={a.user_id} status="rejected" label="Reject" className="bg-white/10" />
                  </div>
                </div>
                <p className="whitespace-pre-wrap break-all text-white/80">{a.channels}</p>
                {a.promotion_plan && <p className="whitespace-pre-wrap text-white/60">Plan: {a.promotion_plan}</p>}
                <p className="text-white/50">Payout: {a.payout_method} · {a.payout_email}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-bold mb-3">Approved affiliates</h2>
          {approved.length === 0 && <p className="text-sm text-white/50">None yet.</p>}
          <div className="space-y-4">
            {approved.map((a) => {
              const t = summarizeCommissions(comm[a.user_id] || []);
              const r = refs[a.user_id] || [];
              const canPay = t.available >= MIN_PAYOUT_USD && a.tax_form !== 'none';
              return (
                <div key={a.user_id} className="rounded-xl border border-white/10 bg-white/[0.02] p-5 space-y-3 text-sm">
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <p className="text-base font-bold">{a.full_name} <span className="text-white/50 font-normal">({emailOf[a.user_id]})</span></p>
                      <p className="text-white/50">?ref={a.code} · {Math.round(a.rate * 100)}% for {a.months} months · {r.length} sign-ups · {r.filter((x) => x.first_paid_at).length} paying</p>
                    </div>
                    <StatusButton userId={a.user_id} status="suspended" label="Suspend" className="bg-red-500/20 text-red-300" />
                  </div>
                  <p>On hold <b>{usd(t.pending)}</b> · Ready <b className="text-[#22d3ee]">{usd(t.available)}</b> · Paid <b>{usd(t.paid)}</b> · Payout to {a.payout_method}: <span className="break-all">{a.payout_email}</span></p>
                  <div className="flex flex-wrap items-center gap-3">
                    <form action={setTaxForm} className="flex items-center gap-2">
                      <input type="hidden" name="userId" value={a.user_id} />
                      <select name="taxForm" defaultValue={a.tax_form} className={input}>
                        <option value="none">No tax form yet</option>
                        <option value="w9">W-9 received</option>
                        <option value="w8ben">W-8BEN received</option>
                      </select>
                      <button type="submit" className={`${btn} bg-white/10`}>Save</button>
                    </form>
                    <form action={recordPayout} className="flex items-center gap-2">
                      <input type="hidden" name="userId" value={a.user_id} />
                      <input name="reference" placeholder="PayPal/Wise transaction id" className={`${input} w-60`} disabled={!canPay} />
                      <button type="submit" className={`${btn} bg-[#22d3ee] text-black`} disabled={!canPay}>Record payout of {usd(t.available)}</button>
                    </form>
                    {!canPay && <span className="text-white/40">{a.tax_form === 'none' ? 'Needs tax form' : `Under $${MIN_PAYOUT_USD}`}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {other.length > 0 && (
          <section>
            <h2 className="text-lg font-bold mb-3">Rejected or suspended</h2>
            <table className="w-full text-sm">
              <tbody>
                {other.map((a) => (
                  <tr key={a.user_id} className="border-t border-white/5">
                    <td className="py-2">{a.full_name} <span className="text-white/50">({emailOf[a.user_id]})</span></td>
                    <td className="py-2 capitalize text-white/60">{a.status}</td>
                    <td className="py-2 text-right"><StatusButton userId={a.user_id} status="approved" label="Approve" className="bg-white/10" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section>
          <h2 className="text-lg font-bold mb-3">Recent payouts</h2>
          {(payouts || []).length === 0 ? <p className="text-sm text-white/50">No payouts yet.</p> : (
            <table className="w-full text-sm">
              <thead className="text-left text-white/40"><tr><th className="py-2 font-medium">Date</th><th className="py-2 font-medium">Affiliate</th><th className="py-2 font-medium">Method / reference</th><th className="py-2 font-medium text-right">Amount</th></tr></thead>
              <tbody>
                {payouts.map((p, i) => (
                  <tr key={i} className="border-t border-white/5">
                    <td className="py-2">{new Date(p.paid_at).toLocaleDateString()}</td>
                    <td className="py-2">{emailOf[p.affiliate_user_id] || p.affiliate_user_id}</td>
                    <td className="py-2 text-white/60">{p.method} · {p.reference}</td>
                    <td className="py-2 text-right">{usd(p.amount_usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </main>
  );
}
