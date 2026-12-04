import { cookies, headers } from 'next/headers';
import { LANG_COOKIE, resolveLang, getTranslator, dirFor, isSupportedLang } from './site.js';
import { localizedPath } from './routing.js';

// The visitor's website language. Public pages get it from their address
// (middleware sets x-site-lang); other pages use the saved choice or browser.
export async function getSiteLang() {
  const headerStore = await headers();
  const fromAddress = headerStore.get('x-site-lang');
  if (fromAddress && isSupportedLang(fromAddress)) return fromAddress;
  const cookieStore = await cookies();
  return resolveLang({
    cookie: cookieStore.get(LANG_COOKIE)?.value,
    acceptLanguage: headerStore.get('accept-language'),
  });
}

export async function getSiteI18n() {
  const lang = await getSiteLang();
  return { lang, dir: dirFor(lang), t: getTranslator(lang), lp: (path) => localizedPath(lang, path) };
}
