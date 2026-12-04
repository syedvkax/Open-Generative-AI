import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/supabase/server';
import { getProfile, listLedger } from '@/lib/credits';
import { getPlan } from '@/lib/billing/plans';
import ManageBillingButton from '@/components/billing/ManageBillingButton';
import { createAdminClient } from '@/lib/supabase/admin';
import { RedeemForm } from './AccountForms';
import { setMarketingOptIn } from './actions';

export const metadata = { title: 'My account' };
export const dynamic = 'force-dynamic';

const REASONS = {
  signup_bonus: 'Welcome credits',
  subscription: 'Monthly plan credits',
  topup: 'Top-up pack',
  generation_hold: 'Generation started',
  generation_settle: 'Generation final price',
  generation_refund: 'Refund (failed generation)',
  admin: 'Adjustment',
  referral_bonus: 'Referral bonus',
  referral_reward: 'Friend invite reward',
  gift_code: 'Gift code',
  signup_bonus_removed: 'Welcome credits removed (limit per network)',
};

const reasonLabel = (reason) => REASONS[reason] || (String(reason).startsWith('hold:') ? 'Generation started' : reason);

export default async function AccountPage({ searchParams }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/account');

  const [profile, ledger, params, prefs] = await Promise.all([
    getProfile(user.id),
    listLedger(user.id, 30),
    searchParams,
    createAdminClient().from('profiles').select('marketing_opt_in').eq('id', user.id).maybeSingle(),
  ]);
  const plan = getPlan(profile?.plan);

  return (
    <main className="min-h-screen bg-[#050505] text-white px-4 py-16">
      <div className="max-w-3xl mx-auto">
        <Link href="/studio" className="text-sm text-white/60 hover:text-white">← Back to studio</Link>
        <h1 className="text-3xl font-bold mt-6 mb-8">My account</h1>

        {params?.checkout === 'success' && (
          <p className="mb-6 rounded-md border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-300">
            Payment received. Your credits appear here within a few seconds; refresh if you don't see them yet.
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 mb-10">
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
            <p className="text-xs text-white/50 mb-1">Credits</p>
            <p className="text-3xl font-bold">{(profile?.credits ?? 0).toLocaleString()}</p>
            <Link href="/pricing" className="inline-block mt-4 text-sm text-[#22d3ee] hover:underline">Buy more credits</Link>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
            <p className="text-xs text-white/50 mb-1">Plan</p>
            <p className="text-3xl font-bold">{plan ? plan.name : 'Free'}</p>
            <div className="mt-4 flex gap-3">
              {plan ? (
                <ManageBillingButton className="text-sm text-[#22d3ee] hover:underline" />
              ) : (
                <Link href="/pricing" className="text-sm text-[#22d3ee] hover:underline">See plans</Link>
              )}
            </div>
          </div>
        </div>

        <Link href="/account/affiliate" className="block mb-10 rounded-xl border border-[#7c5cff]/40 bg-[#7c5cff]/10 p-6 hover:bg-[#7c5cff]/15 transition-colors">
          <p className="font-bold">Invite friends and earn</p>
          <p className="text-sm text-white/60 mt-1">Get credits for every friend who pays, or join the affiliate program and earn 30% for 12 months.</p>
        </Link>

        <div className="grid gap-4 sm:grid-cols-2 mb-10">
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
            <p className="font-bold mb-3">Have a gift code?</p>
            <RedeemForm />
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6 space-y-3">
            <p className="font-bold">Emails and security</p>
            <form action={setMarketingOptIn} className="flex items-center gap-3 text-sm">
              <input type="checkbox" name="optin" defaultChecked={Boolean(prefs?.data?.marketing_opt_in)} className="h-4 w-4" />
              <span>Send me news and offers</span>
              <button className="ml-auto rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/15">Save</button>
            </form>
            <Link href="/account/security" className="block text-sm text-[#22d3ee] hover:underline">Two-factor sign-in</Link>
          </div>
        </div>

        <p className="text-sm text-white/50 mb-2">Signed in as {user.email}</p>
        <form action="/auth/signout" method="post" className="mb-10">
          <button type="submit" className="text-sm text-red-400 hover:underline">Sign out</button>
        </form>

        <h2 className="text-lg font-bold mb-3">Credit history</h2>
        {ledger.length === 0 ? (
          <p className="text-sm text-white/50">No activity yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-white/40 text-left">
              <tr><th className="py-2 font-medium">Date</th><th className="py-2 font-medium">What</th><th className="py-2 font-medium text-right">Credits</th><th className="py-2 font-medium text-right">Balance</th></tr>
            </thead>
            <tbody>
              {ledger.map((row, index) => (
                <tr key={index} className="border-t border-white/5">
                  <td className="py-2 text-white/60">{new Date(row.created_at).toLocaleString()}</td>
                  <td className="py-2">{reasonLabel(row.reason)}</td>
                  <td className={`py-2 text-right ${row.delta < 0 ? 'text-white/70' : 'text-green-400'}`}>{row.delta > 0 ? `+${row.delta}` : row.delta}</td>
                  <td className="py-2 text-right text-white/60">{row.balance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
