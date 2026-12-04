import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdminPage } from '@/lib/admin';
import { getSettings } from '@/lib/settings';
import AdminShell, { rolesFor } from '@/components/admin/AdminShell';
import AdjustCreditsForm from './AdjustCreditsForm';

export const metadata = { title: 'Admin' };
export const dynamic = 'force-dynamic';

const DAYS = 30;

function Stat({ label, value, note }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
      <p className="text-xs text-white/50">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {note && <p className="mt-1 text-xs text-white/40">{note}</p>}
    </div>
  );
}

const usd = (n) => `$${Number(n || 0).toFixed(2)}`;
const num = (n) => Number(n || 0).toLocaleString();

export default async function AdminPage() {
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin'), '/admin');
  const settings = await getSettings();

  const db = createAdminClient();
  const since = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000).toISOString();

  const [usersCount, newUsersCount, subs, generations, ledger, recentUsers, pendingAffiliates] = await Promise.all([
    db.from('profiles').select('id', { count: 'exact', head: true }),
    db.from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', since),
    db.from('subscriptions').select('plan, status'),
    db.from('generations').select('endpoint, status, charged_credits, cost_usd, created_at').gte('created_at', since).limit(10000),
    db.from('credit_ledger').select('delta, reason').gte('created_at', since).limit(20000),
    db.from('profiles').select('email, plan, credits, created_at').order('created_at', { ascending: false }).limit(20),
    db.from('affiliates').select('user_id', { count: 'exact', head: true }).eq('status', 'pending'),
  ]);

  const activeSubs = (subs.data || []).filter((s) => ['active', 'trialing'].includes(s.status));
  const byPlan = activeSubs.reduce((acc, s) => ({ ...acc, [s.plan]: (acc[s.plan] || 0) + 1 }), {});

  const gens = generations.data || [];
  const completed = gens.filter((g) => g.status === 'completed');
  const failed = gens.filter((g) => g.status === 'failed');
  const modelCostUsd = completed.reduce((sum, g) => sum + Number(g.cost_usd || 0), 0);
  const creditsCharged = completed.reduce((sum, g) => sum + Number(g.charged_credits || 0), 0);

  const granted = (ledger.data || []).reduce((acc, row) => {
    if (row.delta > 0 && ['subscription', 'topup', 'signup_bonus', 'admin'].includes(row.reason)) {
      acc[row.reason] = (acc[row.reason] || 0) + row.delta;
    }
    return acc;
  }, {});

  const topModels = Object.values(
    completed.reduce((acc, g) => {
      const row = acc[g.endpoint] || { endpoint: g.endpoint, count: 0, usd: 0 };
      row.count += 1;
      row.usd += Number(g.cost_usd || 0);
      acc[g.endpoint] = row;
      return acc;
    }, {}),
  )
    .sort((a, b) => b.usd - a.usd)
    .slice(0, 10);

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin" title="Overview" subtitle={`Last ${DAYS} days unless noted. Full revenue and margin are under Money.`}>
        {(settings.maintenance || settings.signups_open === false) && (
          <p className="rounded-md border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
            {settings.maintenance ? 'Maintenance mode is ON: generations are paused. ' : ''}
            {settings.signups_open === false ? 'New sign-ups are paused. ' : ''}
            <Link href="/admin/settings" className="underline">Change in Site settings</Link>
          </p>
        )}
        {pendingAffiliates.count > 0 && (
          <Link href="/admin/affiliates" className="block rounded-xl border border-[#7c5cff]/40 bg-[#7c5cff]/10 p-5 hover:bg-[#7c5cff]/15">
            <p className="font-bold">{num(pendingAffiliates.count)} affiliate application{pendingAffiliates.count === 1 ? '' : 's'} waiting</p>
            <p className="text-sm text-white/60">Review them in Affiliates.</p>
          </Link>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Users (all time)" value={num(usersCount.count)} note={`${num(newUsersCount.count)} new in ${DAYS} days`} />
          <Stat label="Paying subscribers" value={num(activeSubs.length)} note={Object.entries(byPlan).map(([p, c]) => `${p}: ${c}`).join(' · ') || '—'} />
          <Stat label="Generations" value={num(completed.length)} note={`${num(failed.length)} failed (refunded)`} />
          <Stat label="Model cost (MuAPI)" value={usd(modelCostUsd)} note={`${num(creditsCharged)} credits charged`} />
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Credits from subscriptions" value={num(granted.subscription)} />
          <Stat label="Credits from top-ups" value={num(granted.topup)} />
          <Stat label="Free sign-up credits" value={num(granted.signup_bonus)} />
          <Stat label="Credits given by admins" value={num(granted.admin)} />
        </section>

        <section>
          <h2 className="text-lg font-bold mb-3">Give or take credits</h2>
          <AdjustCreditsForm />
        </section>

        <section className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-lg font-bold mb-3">Top models by cost</h2>
            <table className="w-full text-sm">
              <thead className="text-left text-white/40"><tr><th className="py-2 font-medium">Model</th><th className="py-2 font-medium text-right">Runs</th><th className="py-2 font-medium text-right">Cost</th></tr></thead>
              <tbody>
                {topModels.length === 0 && <tr><td className="py-2 text-white/50" colSpan={3}>No generations yet.</td></tr>}
                {topModels.map((row) => (
                  <tr key={row.endpoint} className="border-t border-white/5">
                    <td className="py-2">{row.endpoint}</td>
                    <td className="py-2 text-right">{num(row.count)}</td>
                    <td className="py-2 text-right">{usd(row.usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h2 className="text-lg font-bold mb-3">Newest users</h2>
            <table className="w-full text-sm">
              <thead className="text-left text-white/40"><tr><th className="py-2 font-medium">Email</th><th className="py-2 font-medium">Plan</th><th className="py-2 font-medium text-right">Credits</th></tr></thead>
              <tbody>
                {(recentUsers.data || []).map((row) => (
                  <tr key={row.email} className="border-t border-white/5">
                    <td className="py-2 break-all"><Link href={`/admin/users?q=${encodeURIComponent(row.email || '')}`} className="hover:underline">{row.email}</Link></td>
                    <td className="py-2 capitalize">{row.plan}</td>
                    <td className="py-2 text-right">{num(row.credits)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
    </AdminShell>
  );
}
