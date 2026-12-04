import Link from 'next/link';
import AdminShell, { btnDanger, btnGhost, card, rolesFor } from '@/components/admin/AdminShell';
import { requireAdminPage } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { getSettings } from '@/lib/settings';
import { hideGeneration } from '../users/actions';

export const metadata = { title: 'Moderation (admin)' };
export const dynamic = 'force-dynamic';

const when = (d) => new Date(d).toLocaleString();
const isVideo = (url) => /\.(mp4|webm|mov)(\?|$)/i.test(url || '');

export default async function AdminModerationPage({ searchParams }) {
  const { role, mfaOn } = await requireAdminPage(rolesFor('/admin/moderation'), '/admin/moderation');
  const params = (await searchParams) || {};
  const db = createAdminClient();
  const [{ data: events }, { data: gens }, settings] = await Promise.all([
    db.from('moderation_events').select('id, user_id, endpoint, reason, prompt_excerpt, created_at').order('created_at', { ascending: false }).limit(100),
    db.from('generations').select('id, user_id, endpoint, output_url, prompt_excerpt, hidden, created_at').eq('status', 'completed').not('output_url', 'is', null).order('created_at', { ascending: false }).limit(48),
    getSettings(),
  ]);
  const ids = [...new Set([...(events || []), ...(gens || [])].map((r) => r.user_id).filter(Boolean))];
  const { data: profiles } = ids.length ? await db.from('profiles').select('id, email').in('id', ids) : { data: [] };
  const emailOf = Object.fromEntries((profiles || []).map((p) => [p.id, p.email]));

  // Users with several blocked prompts are worth a look.
  const repeat = Object.entries((events || []).reduce((acc, e) => ({ ...acc, [e.user_id]: (acc[e.user_id] || 0) + 1 }), {}))
    .filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]);

  return (
    <AdminShell role={role} mfaOn={mfaOn} active="/admin/moderation" title="Moderation"
      subtitle={`Blocked prompts and the latest results from all users. Extra banned words: ${(settings.banned_words || []).join(', ') || 'none'} (change in Site settings).`}
      message={params.msg}>
      {repeat.length > 0 && (
        <section className={`${card} border-amber-400/30`}>
          <h2 className="font-bold mb-2">Users with 3+ blocked prompts</h2>
          {repeat.map(([id, n]) => (
            <p key={id} className="text-sm"><Link href={`/admin/users/${id}`} className="underline">{emailOf[id] || id}</Link> · {n} blocked</p>
          ))}
        </section>
      )}

      <section>
        <h2 className="text-lg font-bold mb-3">Latest results</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(gens || []).map((g) => (
            <div key={g.id} className={`${card} p-3 space-y-2 ${g.hidden ? 'opacity-40' : ''}`}>
              {isVideo(g.output_url)
                // eslint-disable-next-line jsx-a11y/media-has-caption
                ? <video src={g.output_url} muted controls preload="metadata" className="w-full rounded aspect-video bg-black" />
                // eslint-disable-next-line @next/next/no-img-element
                : <img src={g.output_url} alt="" loading="lazy" className="w-full rounded aspect-video object-cover bg-black" />}
              <p className="text-xs text-white/50"><Link href={`/admin/users/${g.user_id}`} className="underline">{emailOf[g.user_id] || 'user'}</Link> · {g.endpoint} · {when(g.created_at)}</p>
              {g.prompt_excerpt && <p className="text-xs text-white/70 line-clamp-2">{g.prompt_excerpt}</p>}
              <form action={hideGeneration}>
                <input type="hidden" name="generationId" value={g.id} />
                <input type="hidden" name="back" value="/admin/moderation" />
                {g.hidden && <input type="hidden" name="unhide" value="1" />}
                <button className={g.hidden ? btnGhost : btnDanger}>{g.hidden ? 'Restore' : 'Remove'}</button>
              </form>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold mb-3">Blocked prompts</h2>
        <table className="w-full text-sm">
          <tbody>
            {(events || []).map((e) => (
              <tr key={e.id} className="border-t border-white/5 align-top">
                <td className="py-2 pr-3 text-white/50 whitespace-nowrap">{when(e.created_at)}</td>
                <td className="py-2 pr-3"><Link href={`/admin/users/${e.user_id}`} className="underline">{emailOf[e.user_id] || 'user'}</Link><br /><span className="text-xs text-white/40">{e.endpoint}</span></td>
                <td className="py-2">{e.reason}<br /><span className="text-white/60">{e.prompt_excerpt}</span></td>
              </tr>
            ))}
            {(events || []).length === 0 && <tr><td className="py-3 text-white/50">Nothing blocked yet.</td></tr>}
          </tbody>
        </table>
      </section>
    </AdminShell>
  );
}
