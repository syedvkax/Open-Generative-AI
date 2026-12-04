import { CANONICAL_URL as SITE_URL } from '@/lib/site';
import { ALL_LANGS, localizedPath } from './routing';
import { getSiteI18n } from './server';

// canonical + hreflang links for a page that exists in every language.
export function alternatesFor(path, lang) {
  const languages = Object.fromEntries(ALL_LANGS.map((l) => [l, `${SITE_URL}${localizedPath(l, path)}`]));
  languages['x-default'] = `${SITE_URL}${path}`;
  return { canonical: `${SITE_URL}${localizedPath(lang, path)}`, languages };
}

const OG_LOCALE = { en: 'en_US', zh: 'zh_CN', ja: 'ja_JP', es: 'es_ES', fr: 'fr_FR', de: 'de_DE', ko: 'ko_KR', hi: 'hi_IN', pt: 'pt_BR', it: 'it_IT', ru: 'ru_RU', ar: 'ar_SA', id: 'id_ID', vi: 'vi_VN', tr: 'tr_TR', fa: 'fa_IR', nl: 'nl_NL', pl: 'pl_PL', th: 'th_TH', sv: 'sv_SE' };

// Share picture for pages without their own (made by app/opengraph-image.js).
// Relative, so it loads from the address the site runs on today.
export const DEFAULT_OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: 'ThirdIdea' };

// Translated title/description + language links for a public page.
export async function localizedMetadata({ path, titleKey, descKey, vars, absolute = false }) {
  const { lang, t } = await getSiteI18n();
  const title = t(titleKey, vars);
  const description = t(descKey, vars);
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: alternatesFor(path, lang),
    openGraph: { title, description, url: `${SITE_URL}${localizedPath(lang, path)}`, locale: OG_LOCALE[lang] || 'en_US', images: [DEFAULT_OG_IMAGE] },
    twitter: { title, description, images: [DEFAULT_OG_IMAGE.url] },
  };
}
