import AdminShell, { btnDanger, btnPrimary, input, card, rolesFor } from '@/components/admin/AdminShell';
import { requireAdminPage } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { addAdmin, removeAdmin } from './actions';

export const metadata = { title: 'Team (admin)' };
export const dynamic = 'force-dynamic';

const ROLE_HELP = {
  owner: 'Everything, including settings, email and team.',
  finance: 'Money, affiliates and payouts, gift codes.',
  support: 'Users, models, covers, moderation.',
};

export default async function AdminTeamPage({ searchParams }) {
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin/team'), '/admin/team');
  const params = (await searchParams) || {};
  const { data: admins } = await createAdminClient().from('admin_users').select('*').order('created_at');
  const envOwners = String(process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin/team" title="Team"
      subtitle="People who can open /admin, and what they can do. Every action they take is in the Action log." message={params.msg}>
      <div className={`${card} space-y-1 text-sm`}>
        {Object.entries(ROLE_HELP).map(([r, text]) => <p key={r}><b className="capitalize">{r}</b>: {text}</p>)}
        <p className="text-white/50 pt-2">Tip: set ADMIN_MFA_REQUIRED=1 in Vercel to make every admin use two-factor sign-in.</p>
      </div>

      <form action={addAdmin} className={`${card} flex flex-wrap gap-2 items-end`}>
        <label className="text-sm space-y-1"><span className="text-white/60">Email</span><input name="email" type="email" className={`${input} w-72`} /></label>
        <label className="text-sm space-y-1"><span className="text-white/60">Role</span>
          <select name="role" defaultValue="support" className={input}><option value="support">Support</option><option value="finance">Finance</option><option value="owner">Owner</option></select>
        </label>
        <button className={btnPrimary}>Add admin</button>
      </form>

      <table className="w-full text-sm">
        <thead className="text-left text-white/40"><tr><th className="py-2 font-medium">Email</th><th className="py-2 font-medium">Role</th><th className="py-2 font-medium">Added by</th><th /></tr></thead>
        <tbody>
          {envOwners.map((email) => (
            <tr key={email} className="border-t border-white/5"><td className="py-2">{email}</td><td className="py-2">Owner</td><td className="py-2 text-white/50">Vercel setting ADMIN_EMAILS</td><td /></tr>
          ))}
          {(admins || []).map((a) => (
            <tr key={a.email} className="border-t border-white/5">
              <td className="py-2">{a.email}</td><td className="py-2 capitalize">{a.role}</td><td className="py-2 text-white/50">{a.added_by}</td>
              <td className="py-2 text-right"><form action={removeAdmin}><input type="hidden" name="email" value={a.email} /><button className={btnDanger}>Remove</button></form></td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminShell>
  );
}
