// Language addresses for the public site. English lives at the plain path
// (/pricing); every other language gets a prefix (/es/pricing, /ar/pricing).
// Light on purpose: used in middleware (edge) as well as pages.

export const DEFAULT_LANG = 'en';
export const PREFIX_LANGS = ['zh', 'ja', 'es', 'fr', 'de', 'ko', 'hi', 'pt', 'it', 'ru', 'ar', 'id', 'vi', 'tr', 'fa', 'nl', 'pl', 'th', 'sv'];
export const ALL_LANGS = [DEFAULT_LANG, ...PREFIX_LANGS];

// Pages that exist in every language.
export function isLocalizablePath(path) {
  const p = String(path || '/').split('?')[0].split('#')[0];
  return p === '/' || /^\/(explore|pricing|affiliate|models)(\/|$)/.test(p);
}

// '/es/pricing' → { lang: 'es', rest: '/pricing' }; null when not a language address.
export function splitLangPath(pathname) {
  const match = /^\/([a-z]{2})(\/.*)?$/.exec(pathname || '');
  if (!match || !PREFIX_LANGS.includes(match[1])) return null;
  const rest = match[2] || '/';
  return isLocalizablePath(rest) ? { lang: match[1], rest } : null;
}

// The address of `path` in `lang`. Non-localizable paths are returned as is.
export function localizedPath(lang, path = '/') {
  if (!lang || lang === DEFAULT_LANG || !PREFIX_LANGS.includes(lang) || !isLocalizablePath(path)) return path;
  const [base, query = ''] = String(path).split('?');
  return `/${lang}${base === '/' ? '' : base}${query ? `?${query}` : ''}`;
}

const BOT_RE = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|whatsapp|telegram|discord|preview|lighthouse/i;
export function isBot(userAgent) {
  return BOT_RE.test(String(userAgent || ''));
}

// Best supported language from an Accept-Language header ('en' if none).
export function preferredLang(acceptLanguage) {
  const ranked = String(acceptLanguage || '')
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(';');
      const q = params.find((x) => x.trim().startsWith('q='));
      return { base: tag.split('-')[0], q: q ? Number(q.trim().slice(2)) || 0 : 1 };
    })
    .filter((x) => x.base)
    .sort((a, b) => b.q - a.q);
  const hit = ranked.find((x) => ALL_LANGS.includes(x.base));
  return hit ? hit.base : DEFAULT_LANG;
}
