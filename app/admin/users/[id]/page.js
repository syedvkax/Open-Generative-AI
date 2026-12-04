import Link from 'next/link';
import { notFound } from 'next/navigation';
import AdminShell, { btnGhost, btnPrimary, btnDanger, input, card, Stat, rolesFor } from '@/components/admin/AdminShell';
import { requireAdminPage } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSettings } from '@/lib/settings';
import { setUserStatus, setUserCap, adjustUserCreditsById, hideGeneration } from '../actions';

export const metadata = { title: 'User (admin)' };
export const dynamic = 'force-dynamic';

const when = (d) => (d ? new Date(d).toLocaleString() : '—');
const usd = (n) => `$${Number(n || 0).toFixed(2)}`;

export default async function AdminUserPage({ params, searchParams }) {
  const { id } = await params;
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin/users'), `/admin/users/${id}`);
  const sp = (await searchParams) || {};
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = createAdminClient();
  const [{ data: user }, { data: sub }, { data: payments }, { data: gens }, { data: ledger }, { data: referral }, { count: invited }, { data: flags }, settings] = await Promise.all([
    db.from('profiles').select('*').eq('id', id).maybeSingle(),
    db.from('subscriptions').select('*').eq('user_id', id).maybeSingle(),
    db.from('payments').select('id, kind, item, amount_usd, refunded_usd, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(20),
    db.from('generations').select('id, endpoint, status, charged_credits, cost_usd, output_url, prompt_excerpt, hidden, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(30),
    db.from('credit_ledger').select('delta, balance, reason, ref, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(30),
    db.from('referrals').select('referrer_user_id, kind, code, first_paid_at').eq('referred_user_id', id).maybeSingle(),
    db.from('referrals').select('referred_user_id', { count: 'exact', head: true }).eq('referrer_user_id', id),
    db.from('moderation_events').select('reason, prompt_excerpt, created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(10),
    getSettings(),
  ]);
  if (!user) notFound();

  const paid = (payments || []).reduce((s, p) => s + Number(p.amount_usd) - Number(p.refunded_usd || 0), 0);
  const cost = (gens || []).reduce((s, g) => s + Number(g.cost_usd || 0), 0);
  const back = `/admin/users/${id}`;

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin/users" title={user.email} subtitle={`Joined ${when(user.created_at)} · last seen ${when(user.last_seen_at)}`} message={sp.msg}>
      <Link href="/admin/users" className="text-sm text-white/60 hover:text-white">← All users</Link>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Credits" value={Number(user.credits).toLocaleString()} />
        <Stat label="Plan" value={<span className="capitalize">{user.plan}</span>} hint={sub ? `${sub.status}, renews ${when(sub.current_period_end)}` : 'No subscription'} />
        <Stat label="Paid (recent)" value={usd(paid)} hint={`Model cost of recent jobs: ${usd(cost)}`} />
        <Stat label="Status" value={<span className={`capitalize ${user.status === 'active' ? '' : 'text-red-300'}`}>{user.status}</span>} hint={user.admin_note || ''} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className={card}>
          <h2 className="font-bold mb-3">Credits</h2>
          <form action={adjustUserCreditsById} className="space-y-2">
            <input type="hidden" name="id" value={id} />
            <input name="amount" placeholder="e.g. 100 or -50" className={`${input} w-full`} />
            <input name="reason" placeholder="Reason (optional)" className={`${input} w-full`} />
            <button className={btnPrimary}>Apply</button>
          </form>
        </div>
        <div className={card}>
          <h2 className="font-bold mb-3">Account status</h2>
          <form action={setUserStatus} className="space-y-2">
            <input type="hidden" name="id" value={id} />
            <select name="status" defaultValue={user.status} className={`${input} w-full`}>
              <option value="active">Active</option>
              <option value="suspended">Suspended (can sign in, cannot generate)</option>
              <option value="banned">Banned (cannot sign in)</option>
            </select>
            <input name="note" defaultValue={user.admin_note || ''} placeholder="Note (only admins see this)" className={`${input} w-full`} />
            <button className={user.status === 'active' ? btnDanger : btnGhost}>Save status</button>
          </form>
        </div>
        <div className={card}>
          <h2 className="font-bold mb-3">Daily spending cap</h2>
          <form action={setUserCap} className="space-y-2">
            <input type="hidden" name="id" value={id} />
            <input name="cap" defaultValue={user.daily_credit_cap ?? ''} placeholder={`Site default: ${settings.daily_credit_cap}`} className={`${input} w-full`} />
            <button className={btnGhost}>Save cap</button>
          </form>
          <p className="text-xs text-white/40 mt-2">
            Referred by: {referral ? `${referral.kind} link “${referral.code}”${referral.first_paid_at ? ' (paid)' : ''}` : 'nobody'} · invited {invited || 0}
            {referral && <> · <Link href={`/admin/users/${referral.referrer_user_id}`} className="underline">referrer</Link></>}
          </p>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold mb-3">Recent generations</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(gens || []).map((g) => (
            <div key={g.id} className={`${card} p-3 space-y-2 ${g.hidden ? 'opacity-50' : ''}`}>
              {g.output_url && (/\.(mp4|webm|mov)(\?|$)/i.test(g.output_url)
                // eslint-disable-next-line jsx-a11y/media-has-caption
                ? <video src={g.output_url} muted controls className="w-full rounded aspect-video bg-black" />
                // eslint-disable-next-line @next/next/no-img-element
                : <img src={g.output_url} alt="" loading="lazy" className="w-full rounded aspect-video object-cover bg-black" />)}
              <p className="text-xs text-white/50">{g.endpoint} · {g.status} · {g.charged_credits} cr · {when(g.created_at)}</p>
              {g.prompt_excerpt && <p className="text-xs text-white/70 line-clamp-3">{g.prompt_excerpt}</p>}
              <form action={hideGeneration}>
                <input type="hidden" name="generationId" value={g.id} />
                <input type="hidden" name="back" value={back} />
                {g.hidden && <input type="hidden" name="unhide" value="1" />}
                <button className={g.hidden ? btnGhost : btnDanger}>{g.hidden ? 'Restore' : 'Remove from user'}</button>
              </form>
            </div>
          ))}
          {(gens || []).length === 0 && <p className="text-sm text-white/50">No generations yet.</p>}
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-lg font-bold mb-3">Credit history</h2>
          <table className="w-full text-sm"><tbody>
            {(ledger || []).map((l, i) => (
              <tr key={i} className="border-t border-white/5">
                <td className="py-1.5 text-white/50">{when(l.created_at)}</td>
                <td className="py-1.5">{l.reason}</td>
                <td className={`py-1.5 text-right ${l.delta < 0 ? 'text-red-300' : 'text-emerald-300'}`}>{l.delta > 0 ? '+' : ''}{l.delta}</td>
                <td className="py-1.5 text-right text-white/50">{l.balance}</td>
              </tr>
            ))}
          </tbody></table>
        </div>
        <div className="space-y-8">
          <div>
            <h2 className="text-lg font-bold mb-3">Payments</h2>
            {(payments || []).length === 0 ? <p className="text-sm text-white/50">No payments recorded.</p> : (
              <table className="w-full text-sm"><tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-t border-white/5">
                    <td className="py-1.5 text-white/50">{when(p.created_at)}</td><td className="py-1.5">{p.kind} {p.item}</td>
                    <td className="py-1.5 text-right">{usd(p.amount_usd)}{Number(p.refunded_usd) ? ` (−${usd(p.refunded_usd)})` : ''}</td>
                  </tr>
                ))}
              </tbody></table>
            )}
          </div>
          <div>
            <h2 className="text-lg font-bold mb-3">Blocked prompts</h2>
            {(flags || []).length === 0 ? <p className="text-sm text-white/50">None.</p> : flags.map((f, i) => (
              <p key={i} className="text-sm border-t border-white/5 py-1.5"><span className="text-white/50">{when(f.created_at)}</span> · {f.reason}<br /><span className="text-white/60">{f.prompt_excerpt}</span></p>
            ))}
          </div>
        </div>
      </section>
    </AdminShell>
  );
}
