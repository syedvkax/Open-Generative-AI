import AdminShell, { btnPrimary, input, card, Stat, rolesFor } from '@/components/admin/AdminShell';
import { requireAdminPage } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { emailConfigured } from '@/lib/email';
import { sendCampaign } from './actions';

export const metadata = { title: 'Email (admin)' };
export const dynamic = 'force-dynamic';

export default async function AdminEmailPage({ searchParams }) {
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin/email'), '/admin/email');
  const params = (await searchParams) || {};
  const db = createAdminClient();
  const [{ count: optedIn }, { count: optedPaying }, { data: campaigns }] = await Promise.all([
    db.from('profiles').select('id', { count: 'exact', head: true }).eq('marketing_opt_in', true),
    db.from('profiles').select('id', { count: 'exact', head: true }).eq('marketing_opt_in', true).neq('plan', 'free'),
    db.from('email_campaigns').select('*').order('created_at', { ascending: false }).limit(30),
  ]);

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin/email" title="Email"
      subtitle="Announcements and offers to people who ticked “Send me news and offers”. Every email has an unsubscribe link. New accounts get a welcome email automatically."
      message={params.msg}>
      {!emailConfigured() && (
        <p className="rounded-md border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          Not set up yet: create a free Resend account, verify the thirdidea.ai domain there, then add RESEND_API_KEY and EMAIL_FROM (for example “ThirdIdea &lt;hello@thirdidea.ai&gt;”) in Vercel.
        </p>
      )}
      <section className="grid gap-4 sm:grid-cols-3">
        <Stat label="Opted in to news" value={Number(optedIn || 0).toLocaleString()} />
        <Stat label="…of whom paying" value={Number(optedPaying || 0).toLocaleString()} />
        <Stat label="Campaigns sent" value={(campaigns || []).filter((c) => c.status === 'sent').length} />
      </section>

      <form action={sendCampaign} className={`${card} space-y-3 max-w-3xl`}>
        <input name="subject" placeholder="Subject" className={`${input} w-full`} />
        <textarea name="body" rows={10} placeholder={'Write your message. Leave a blank line between paragraphs.\n**Bold text** and https:// links work.'} className="w-full rounded-md border border-white/10 bg-white/5 p-3 text-sm" />
        <div className="flex flex-wrap items-center gap-3">
          <select name="audience" defaultValue="test" className={input}>
            <option value="test">Test: send only to me</option>
            <option value="all_opted_in">Everyone who opted in</option>
            <option value="paying">Paying customers who opted in</option>
            <option value="free">Free users who opted in</option>
          </select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="confirm" className="h-4 w-4" />Yes, send to real users</label>
          <button className={btnPrimary}>Send</button>
        </div>
      </form>

      <section>
        <h2 className="text-lg font-bold mb-3">Sent before</h2>
        <table className="w-full text-sm">
          <tbody>
            {(campaigns || []).map((c) => (
              <tr key={c.id} className="border-t border-white/5">
                <td className="py-2 text-white/50 whitespace-nowrap">{new Date(c.created_at).toLocaleString()}</td>
                <td className="py-2">{c.subject}</td>
                <td className="py-2 text-white/60">{c.audience}</td>
                <td className={`py-2 ${c.status === 'failed' ? 'text-red-300' : ''}`}>{c.status} · {c.sent_count}</td>
              </tr>
            ))}
            {(campaigns || []).length === 0 && <tr><td className="py-3 text-white/50">Nothing sent yet.</td></tr>}
          </tbody>
        </table>
      </section>
    </AdminShell>
  );
}
