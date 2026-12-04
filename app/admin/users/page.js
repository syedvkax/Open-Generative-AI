import Link from 'next/link';
import AdminShell, { btnGhost, input, rolesFor } from '@/components/admin/AdminShell';
import { requireAdminPage } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';

export const metadata = { title: 'Users (admin)' };
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 50;
const fmt = (d) => (d ? new Date(d).toLocaleDateString() : '—');

export default async function AdminUsersPage({ searchParams }) {
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin/users'), '/admin/users');
  const params = (await searchParams) || {};
  const q = String(params.q || '').trim().slice(0, 100);
  const status = ['active', 'suspended', 'banned'].includes(params.status) ? params.status : '';
  const plan = String(params.plan || '').slice(0, 20);
  const page = Math.max(0, Number.parseInt(params.page || '0', 10) || 0);

  let query = createAdminClient()
    .from('profiles')
    .select('id, email, plan, credits, status, created_at, last_seen_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  if (q) query = query.ilike('email', `%${q.replace(/[%_]/g, '')}%`);
  if (status) query = query.eq('status', status);
  if (plan) query = query.eq('plan', plan);
  const { data: users, count } = await query;

  const link = (extra) => `/admin/users?${new URLSearchParams({ ...(q && { q }), ...(status && { status }), ...(plan && { plan }), ...extra })}`;

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin/users" title="Users" subtitle={`${Number(count || 0).toLocaleString()} accounts match.`} message={params.msg}>
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search by email" className={`${input} w-72`} />
        <select name="status" defaultValue={status} className={input}>
          <option value="">Any status</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="banned">Banned</option>
        </select>
        <select name="plan" defaultValue={plan} className={input}>
          <option value="">Any plan</option><option value="free">Free</option><option value="starter">Starter</option><option value="creator">Creator</option><option value="business">Business</option><option value="agency">Agency</option>
        </select>
        <button className={btnGhost}>Filter</button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-white/40"><tr>
            <th className="py-2 font-medium">Email</th><th className="py-2 font-medium">Plan</th><th className="py-2 font-medium text-right">Credits</th>
            <th className="py-2 font-medium">Status</th><th className="py-2 font-medium">Joined</th><th className="py-2 font-medium">Last seen</th>
          </tr></thead>
          <tbody>
            {(users || []).map((u) => (
              <tr key={u.id} className="border-t border-white/5">
                <td className="py-2 break-all"><Link href={`/admin/users/${u.id}`} className="hover:underline">{u.email}</Link></td>
                <td className="py-2 capitalize">{u.plan}</td>
                <td className="py-2 text-right">{Number(u.credits).toLocaleString()}</td>
                <td className={`py-2 capitalize ${u.status === 'active' ? '' : 'text-red-300'}`}>{u.status}</td>
                <td className="py-2">{fmt(u.created_at)}</td>
                <td className="py-2">{fmt(u.last_seen_at)}</td>
              </tr>
            ))}
            {(users || []).length === 0 && <tr><td colSpan={6} className="py-4 text-white/50">No users found.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2">
        {page > 0 && <Link href={link({ page: String(page - 1) })} className={btnGhost}>Previous</Link>}
        {(page + 1) * PAGE_SIZE < (count || 0) && <Link href={link({ page: String(page + 1) })} className={btnGhost}>Next</Link>}
      </div>
    </AdminShell>
  );
}
