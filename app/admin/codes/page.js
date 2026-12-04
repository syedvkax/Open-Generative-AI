import AdminShell, { btnGhost, btnPrimary, input, card, rolesFor } from '@/components/admin/AdminShell';
import { requireAdminPage } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { createCode, toggleCode } from './actions';

export const metadata = { title: 'Gift codes (admin)' };
export const dynamic = 'force-dynamic';

export default async function AdminCodesPage({ searchParams }) {
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin/codes'), '/admin/codes');
  const params = (await searchParams) || {};
  const { data: codes } = await createAdminClient().from('credit_codes').select('*').order('created_at', { ascending: false }).limit(200);

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin/codes" title="Gift codes"
      subtitle="Codes users enter on their account page to get free credits (giveaways, partners, apologies). Each person can use a code once."
      message={params.msg}>
      <form action={createCode} className={`${card} grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end`}>
        <label className="text-sm space-y-1 lg:col-span-2"><span className="text-white/60">Code (empty = random)</span><input name="code" placeholder="LAUNCH50" className={`${input} w-full uppercase`} /></label>
        <label className="text-sm space-y-1"><span className="text-white/60">Credits</span><input name="credits" defaultValue="100" className={`${input} w-full`} /></label>
        <label className="text-sm space-y-1"><span className="text-white/60">Max uses</span><input name="maxUses" defaultValue="100" className={`${input} w-full`} /></label>
        <label className="text-sm space-y-1"><span className="text-white/60">Expires</span><input name="expires" type="date" className={`${input} w-full`} /></label>
        <label className="text-sm space-y-1"><span className="text-white/60">Note</span><input name="note" placeholder="Instagram giveaway" className={`${input} w-full`} /></label>
        <button className={`${btnPrimary} lg:col-span-6 justify-self-start`}>Create code</button>
      </form>

      <p className="text-sm text-white/50">
        Discount codes for plans and top-ups (e.g. 20% off) are made in Stripe: Product catalog → Coupons → add a promotion code.
        Customers type them on the Stripe checkout page.
      </p>

      <table className="w-full text-sm">
        <thead className="text-left text-white/40"><tr><th className="py-2 font-medium">Code</th><th className="py-2 font-medium">Credits</th><th className="py-2 font-medium">Used</th><th className="py-2 font-medium">Expires</th><th className="py-2 font-medium">Note</th><th /></tr></thead>
        <tbody>
          {(codes || []).map((c) => (
            <tr key={c.code} className={`border-t border-white/5 ${c.active ? '' : 'opacity-50'}`}>
              <td className="py-2 font-mono">{c.code}</td>
              <td className="py-2">{c.credits}</td>
              <td className="py-2">{c.uses} / {c.max_uses}</td>
              <td className="py-2">{c.expires_at ? new Date(c.expires_at).toLocaleDateString() : 'never'}</td>
              <td className="py-2 text-white/60">{c.note}</td>
              <td className="py-2 text-right">
                <form action={toggleCode}><input type="hidden" name="code" value={c.code} /><input type="hidden" name="active" value={c.active ? '0' : '1'} />
                  <button className={btnGhost}>{c.active ? 'Turn off' : 'Turn on'}</button></form>
              </td>
            </tr>
          ))}
          {(codes || []).length === 0 && <tr><td colSpan={6} className="py-3 text-white/50">No codes yet.</td></tr>}
        </tbody>
      </table>
    </AdminShell>
  );
}
