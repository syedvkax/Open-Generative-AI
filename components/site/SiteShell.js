import s from './site.module.css';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import { getSiteI18n } from '@/lib/i18n/server';
import { getCurrentUser } from '@/lib/supabase/server';
import { getSettings } from '@/lib/settings';
import { getFeaturedModels } from '@/lib/catalog';

async function safeUser() {
  try {
    return await getCurrentUser();
  } catch {
    return null; // Supabase not configured (local preview) — show signed-out header.
  }
}

// Wraps a public page with the ticker, header and footer, in the visitor's
// language. `children` may be a function receiving { t, lang, dir, user, lp }.
export default async function SiteShell({ path = '/', children }) {
  const [{ lang, dir, t, lp }, user, settings] = await Promise.all([getSiteI18n(), safeUser(), getSettings()]);
  const announcement = settings.maintenance ? settings.maintenance_message : settings.announcement;
  const popular = getFeaturedModels(7).map((m) => ({ name: m.name, href: `/models/${m.slug}` }));
  const content = typeof children === 'function' ? children({ t, lang, dir, user, lp }) : children;
  return (
    <div className={s.site} lang={lang} dir={dir}>
      <SiteHeader t={t} lang={lang} path={path} user={user} lp={lp} announcement={announcement} />
      <main>{content}</main>
      <SiteFooter t={t} lang={lang} path={path} lp={lp} popular={popular} />
    </div>
  );
}
