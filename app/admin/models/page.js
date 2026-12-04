import Link from 'next/link';
import AdminShell, { btnGhost, input, rolesFor } from '@/components/admin/AdminShell';
import { requireAdminPage } from '@/lib/admin';
import { getCatalog, getModelSettings, CATEGORIES } from '@/lib/catalog';
import { saveModelSetting } from './actions';

export const metadata = { title: 'Models (admin)' };
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 40;

export default async function AdminModelsPage({ searchParams }) {
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin/models'), '/admin/models');
  const params = (await searchParams) || {};
  const q = String(params.q || '').trim().toLowerCase().slice(0, 60);
  const cat = CATEGORIES.some((c) => c.id === params.cat) ? params.cat : '';
  const only = ['changed', 'off', 'featured'].includes(params.only) ? params.only : '';
  const page = Math.max(0, Number.parseInt(params.page || '0', 10) || 0);

  const settings = await getModelSettings();
  const seen = new Set();
  let models = getCatalog().models.filter((m) => (seen.has(m.id) ? false : seen.add(m.id)));
  if (q) models = models.filter((m) => `${m.name} ${m.provider} ${m.id}`.toLowerCase().includes(q));
  if (cat) models = models.filter((m) => m.category === cat);
  if (only === 'changed') models = models.filter((m) => settings[m.id]);
  if (only === 'off') models = models.filter((m) => settings[m.id]?.enabled === false);
  if (only === 'featured') models = models.filter((m) => settings[m.id]?.featured);
  const total = models.length;
  const shown = models.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const query = { ...(q && { q }), ...(cat && { cat }), ...(only && { only }) };
  const link = (extra) => `/admin/models?${new URLSearchParams({ ...query, ...extra })}`;
  const back = link(page ? { page: String(page) } : {});

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin/models" title="Models"
      subtitle="Turn models on or off, feature them on the homepage (lower sort number shows first), mark them New, and set a price markup (1 = normal, 1.2 = 20% more credits)."
      message={params.msg}>
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search models" className={`${input} w-64`} />
        <select name="cat" defaultValue={cat} className={input}>
          <option value="">All types</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.id}</option>)}
        </select>
        <select name="only" defaultValue={only} className={input}>
          <option value="">All models</option><option value="changed">Changed only</option><option value="off">Turned off</option><option value="featured">Featured</option>
        </select>
        <button className={btnGhost}>Filter</button>
      </form>
      <p className="text-sm text-white/50">{total} models</p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-white/40"><tr>
            <th className="py-2 font-medium">Model</th><th className="py-2 font-medium">On</th><th className="py-2 font-medium">Featured</th>
            <th className="py-2 font-medium">Sort</th><th className="py-2 font-medium">New</th><th className="py-2 font-medium">Markup</th><th />
          </tr></thead>
          <tbody>
            {shown.map((m) => {
              const s = settings[m.id] || {};
              const formId = `f-${m.id}`;
              return (
                <tr key={m.id} className={`border-t border-white/5 ${s.enabled === false ? 'opacity-50' : ''}`}>
                  <td className="py-2 pr-3">
                    <form id={formId} action={saveModelSetting}><input type="hidden" name="modelId" value={m.id} /><input type="hidden" name="back" value={back} /></form>
                    <Link href={`/models/${m.slug}`} className="font-medium hover:underline" target="_blank">{m.name}</Link>
                    <span className="block text-xs text-white/40">{m.provider} · {m.category} · {m.id}</span>
                  </td>
                  <td><input form={formId} type="checkbox" name="enabled" defaultChecked={s.enabled !== false} /></td>
                  <td><input form={formId} type="checkbox" name="featured" defaultChecked={Boolean(s.featured)} /></td>
                  <td><input form={formId} name="sort" defaultValue={s.sort ?? ''} className={`${input} w-16`} /></td>
                  <td><input form={formId} type="checkbox" name="is_new" defaultChecked={Boolean(s.is_new)} /></td>
                  <td><input form={formId} name="markup" defaultValue={s.markup ?? 1} className={`${input} w-20`} /></td>
                  <td><button form={formId} className={btnGhost}>Save</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2">
        {page > 0 && <Link href={link({ page: String(page - 1) })} className={btnGhost}>Previous</Link>}
        {(page + 1) * PAGE_SIZE < total && <Link href={link({ page: String(page + 1) })} className={btnGhost}>Next</Link>}
      </div>
    </AdminShell>
  );
}
