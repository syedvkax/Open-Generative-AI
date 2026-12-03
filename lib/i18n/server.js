import { cookies, headers } from 'next/headers';
import { LANG_COOKIE, resolveLang, getTranslator, dirFor } from './site.js';

// Reads the visitor's website language (cookie first, then browser setting).
export async function getSiteLang() {
  const cookieStore = await cookies();
  const headerStore = await headers();
  return resolveLang({
    cookie: cookieStore.get(LANG_COOKIE)?.value,
    acceptLanguage: headerStore.get('accept-language'),
  });
}

export async function getSiteI18n() {
  const lang = await getSiteLang();
  return { lang, dir: dirFor(lang), t: getTranslator(lang) };
}
