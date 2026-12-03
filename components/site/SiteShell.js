import s from './site.module.css';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import { getSiteI18n } from '@/lib/i18n/server';
import { getCurrentUser } from '@/lib/supabase/server';

async function safeUser() {
  try {
    return await getCurrentUser();
  } catch {
    return null; // Supabase not configured (local preview) — show signed-out header.
  }
}

// Wraps a public page with the ticker, header and footer, in the visitor's
// language. `children` may be a function receiving { t, lang, dir, user }.
export default async function SiteShell({ path = '/', children }) {
  const { lang, dir, t } = await getSiteI18n();
  const user = await safeUser();
  const content = typeof children === 'function' ? children({ t, lang, dir, user }) : children;
  return (
    <div className={s.site} lang={lang} dir={dir}>
      <SiteHeader t={t} lang={lang} path={path} user={user} />
      <main>{content}</main>
      <SiteFooter t={t} lang={lang} path={path} />
    </div>
  );
}
