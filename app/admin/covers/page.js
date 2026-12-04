import AdminShell, { btnGhost, btnPrimary, btnDanger, input, card, rolesFor } from '@/components/admin/AdminShell';
import { requireAdminPage } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCatalog, getLiveFeatured, getRawModel } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { defaultCoverPrompt } from '@/lib/muapiAdmin';
import { setCoverFromUrl, removeCover, generateCover } from './actions';
import { CoverUploader, PendingWatcher } from './CoverClient';

export const metadata = { title: 'Covers (admin)' };
export const dynamic = 'force-dynamic';

const STUDIOS = ['image', 'video', 'audio', 'lipsync', 'cinema', 'marketing', 'clipping', 'layers'];
const GENERATABLE = ['text-to-image', 'text-to-video'];

function Preview({ cover }) {
  if (cover?.status === 'pending') return <div className="flex h-full items-center justify-center text-sm text-amber-300">Generating…</div>;
  if (!cover?.url) return <div className="flex h-full items-center justify-center text-xs text-white/30">No cover yet (generated art is shown)</div>;
  return cover.kind === 'video'
    // eslint-disable-next-line jsx-a11y/media-has-caption
    ? <video src={cover.url} muted autoPlay loop playsInline className="h-full w-full object-cover" />
    // eslint-disable-next-line @next/next/no-img-element
    : <img src={cover.url} alt="" className="h-full w-full object-cover" />;
}

function Tile({ coverKey, title, subtitle, cover, models, defaultModel, defaultPrompt }) {
  return (
    <div className={`${card} space-y-3`}>
      <div className="aspect-video overflow-hidden rounded-lg bg-black/40 border border-white/5"><Preview cover={cover} /></div>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-xs text-white/40">{subtitle}{cover?.source ? ` · ${cover.source}` : ''}{cover?.cost_usd ? ` · $${Number(cover.cost_usd).toFixed(3)}` : ''}</p>
        {cover?.status === 'failed' && <p className="text-xs text-red-300 mt-1">Last try failed: {cover.error}</p>}
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <CoverUploader coverKey={coverKey} />
        {cover?.url && (
          <form action={removeCover}><input type="hidden" name="key" value={coverKey} /><button className={btnDanger}>Remove</button></form>
        )}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-white/60">Use a link</summary>
        <form action={setCoverFromUrl} className="mt-2 flex gap-2">
          <input type="hidden" name="key" value={coverKey} />
          <input name="url" placeholder="https://…" className={`${input} flex-1`} />
          <button className={btnGhost}>Save</button>
        </form>
      </details>
      {models.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-white/60">Generate with a model (costs money)</summary>
          <form action={generateCover} className="mt-2 space-y-2">
            <input type="hidden" name="key" value={coverKey} />
            <select name="modelId" defaultValue={defaultModel} className={`${input} w-full`}>
              {models.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.category === 'text-to-video' ? 'video' : 'image'})</option>)}
            </select>
            <textarea name="prompt" defaultValue={defaultPrompt} rows={3} className="w-full rounded-md border border-white/10 bg-white/5 p-2 text-sm" />
            <button className={btnPrimary}>Generate</button>
          </form>
        </details>
      )}
    </div>
  );
}

export default async function AdminCoversPage({ searchParams }) {
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin/covers'), '/admin/covers');
  const params = (await searchParams) || {};
  const q = String(params.q || '').trim().toLowerCase().slice(0, 60);

  const [{ data: rows }, featured, settings] = await Promise.all([
    createAdminClient().from('media_covers').select('*'),
    getLiveFeatured(12),
    getSettings(),
  ]);
  const covers = Object.fromEntries((rows || []).map((r) => [r.key, r]));
  const pending = (rows || []).filter((r) => r.status === 'pending').length;

  const catalog = getCatalog();
  const generators = catalog.models.filter((m) => GENERATABLE.includes(m.category));
  const featuredGenerators = featured.filter((m) => GENERATABLE.includes(m.category));
  const studioModels = featuredGenerators.length ? featuredGenerators : generators.slice(0, 20);
  const found = q ? catalog.models.filter((m) => `${m.name} ${m.provider} ${m.id}`.toLowerCase().includes(q)).slice(0, 24) : [];

  const modelTile = (m) => {
    const canGenerate = GENERATABLE.includes(m.category) && getRawModel(m.id);
    return (
      <Tile key={`${m.category}-${m.id}`} coverKey={`model:${m.id}`} title={m.name} subtitle={`${m.provider} · ${m.category}`}
        cover={covers[`model:${m.id}`]}
        models={canGenerate ? [m] : []}
        defaultModel={m.id}
        defaultPrompt={defaultCoverPrompt(m.category === 'text-to-video' ? 'video' : 'image', m.id.length)} />
    );
  };

  const budget = Number(settings.cover_budget_usd) || 0;
  const spent = Number(settings.cover_spent_usd) || 0;

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin/covers" title="Covers"
      subtitle="Pictures and short clips on the website. Upload your own, paste a link, or generate one with a model. Without a cover, the generated artwork is shown."
      message={params.msg}>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <span className={card}>Generating budget: <b>${spent.toFixed(2)}</b> used of <b>${budget.toFixed(2)}</b></span>
        {!process.env.MUAPI_API_KEY && <span className="text-amber-300">Generating needs MUAPI_API_KEY in Vercel.</span>}
        <PendingWatcher count={pending} />
      </div>

      <section>
        <h2 className="text-lg font-bold mb-3">Studios (homepage)</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STUDIOS.map((id, i) => (
            <Tile key={id} coverKey={`studio:${id}`} title={`${id[0].toUpperCase()}${id.slice(1)} studio`} subtitle="Studio card"
              cover={covers[`studio:${id}`]} models={studioModels}
              defaultModel={(['video', 'cinema', 'clipping'].includes(id) ? studioModels.find((m) => m.category === 'text-to-video') : studioModels.find((m) => m.category === 'text-to-image'))?.id}
              defaultPrompt={defaultCoverPrompt(['video', 'cinema', 'clipping'].includes(id) ? 'video' : 'image', i)} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold mb-3">Featured models (homepage)</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{featured.map(modelTile)}</div>
      </section>

      <section>
        <h2 className="text-lg font-bold mb-3">Any other model</h2>
        <form className="flex gap-2 mb-4">
          <input name="q" defaultValue={q} placeholder="Search a model name" className={`${input} w-72`} />
          <button className={btnGhost}>Search</button>
        </form>
        {q && found.length === 0 && <p className="text-sm text-white/50">No model matches “{q}”.</p>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{found.map(modelTile)}</div>
      </section>
    </AdminShell>
  );
}
