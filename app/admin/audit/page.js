import AdminShell, { btnGhost, input, rolesFor } from '@/components/admin/AdminShell';
import { requireAdminPage } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';

export const metadata = { title: 'Action log (admin)' };
export const dynamic = 'force-dynamic';

export default async function AdminAuditPage({ searchParams }) {
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin/audit'), '/admin/audit');
  const params = (await searchParams) || {};
  const who = String(params.who || '').trim().toLowerCase().slice(0, 120);
  const what = String(params.what || '').trim().slice(0, 60);

  let query = createAdminClient().from('admin_audit_log').select('*').order('created_at', { ascending: false }).limit(300);
  if (who) query = query.ilike('admin_email', `%${who.replace(/[%_]/g, '')}%`);
  if (what) query = query.ilike('action', `${what.replace(/[%_]/g, '')}%`);
  const { data: rows } = await query;

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin/audit" title="Action log" subtitle="Every change made in admin: who, what and when. Newest first.">
      <form className="flex flex-wrap gap-2">
        <input name="who" defaultValue={who} placeholder="Admin email" className={`${input} w-64`} />
        <input name="what" defaultValue={what} placeholder="Action, e.g. user. or credits." className={`${input} w-64`} />
        <button className={btnGhost}>Filter</button>
      </form>
      <table className="w-full text-sm">
        <thead className="text-left text-white/40"><tr><th className="py-2 font-medium">When</th><th className="py-2 font-medium">Who</th><th className="py-2 font-medium">Action</th><th className="py-2 font-medium">On</th><th className="py-2 font-medium">Details</th></tr></thead>
        <tbody>
          {(rows || []).map((r) => (
            <tr key={r.id} className="border-t border-white/5 align-top">
              <td className="py-2 pr-3 whitespace-nowrap text-white/50">{new Date(r.created_at).toLocaleString()}</td>
              <td className="py-2 pr-3">{r.admin_email}</td>
              <td className="py-2 pr-3 font-mono text-xs">{r.action}</td>
              <td className="py-2 pr-3 break-all text-white/70">{r.target}</td>
              <td className="py-2 text-xs text-white/50 break-all">{r.details ? JSON.stringify(r.details).slice(0, 300) : ''}</td>
            </tr>
          ))}
          {(rows || []).length === 0 && <tr><td colSpan={5} className="py-3 text-white/50">Nothing yet.</td></tr>}
        </tbody>
      </table>
    </AdminShell>
  );
}
