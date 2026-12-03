// Website languages: the same 20 that MuAPI offers. Server-side only — pages
// read the visitor's language here and pass plain strings to client parts.
import en from './locales/en.js';
import zh from './locales/zh.js';
import ja from './locales/ja.js';
import es from './locales/es.js';
import fr from './locales/fr.js';
import de from './locales/de.js';
import ko from './locales/ko.js';
import hi from './locales/hi.js';
import pt from './locales/pt.js';
import it from './locales/it.js';
import ru from './locales/ru.js';
import ar from './locales/ar.js';
import id from './locales/id.js';
import vi from './locales/vi.js';
import tr from './locales/tr.js';
import fa from './locales/fa.js';
import nl from './locales/nl.js';
import pl from './locales/pl.js';
import th from './locales/th.js';
import sv from './locales/sv.js';

export const LANG_COOKIE = 'site_lang';
export const DEFAULT_LANG = 'en';

export const LANGS = [
  { code: 'en', name: 'English' },
  { code: 'zh', name: '简体中文' },
  { code: 'ja', name: '日本語' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'ko', name: '한국어' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'pt', name: 'Português' },
  { code: 'it', name: 'Italiano' },
  { code: 'ru', name: 'Русский' },
  { code: 'ar', name: 'العربية', dir: 'rtl' },
  { code: 'id', name: 'Bahasa Indonesia' },
  { code: 'vi', name: 'Tiếng Việt' },
  { code: 'tr', name: 'Türkçe' },
  { code: 'fa', name: 'فارسی', dir: 'rtl' },
  { code: 'nl', name: 'Nederlands' },
  { code: 'pl', name: 'Polski' },
  { code: 'th', name: 'ไทย' },
  { code: 'sv', name: 'Svenska' },
];

const MESSAGES = { en, zh, ja, es, fr, de, ko, hi, pt, it, ru, ar, id, vi, tr, fa, nl, pl, th, sv };

export function isSupportedLang(code) {
  return Object.prototype.hasOwnProperty.call(MESSAGES, code);
}

export function langInfo(code) {
  return LANGS.find((l) => l.code === code) || LANGS[0];
}

export function dirFor(code) {
  return langInfo(code).dir || 'ltr';
}

// Picks the best language from an Accept-Language header, e.g.
// "pt-BR,pt;q=0.9,en;q=0.8" → "pt".
export function langFromAcceptLanguage(header) {
  if (!header) return DEFAULT_LANG;
  const ranked = String(header)
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      return { tag: tag.toLowerCase(), q: q ? Number(q.slice(2)) || 0 : 1 };
    })
    .filter((x) => x.tag)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const base = tag.split('-')[0];
    if (isSupportedLang(base)) return base;
  }
  return DEFAULT_LANG;
}

export function resolveLang({ cookie, acceptLanguage } = {}) {
  if (cookie && isSupportedLang(cookie)) return cookie;
  return langFromAcceptLanguage(acceptLanguage);
}

function interpolate(text, vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
}

// Returns t(key, vars) for a language, falling back to English per key.
export function getTranslator(lang) {
  const dict = MESSAGES[lang] || en;
  return function t(key, vars) {
    const text = dict[key] ?? en[key] ?? key;
    return interpolate(text, vars);
  };
}

// Picks only some keys, for handing to client components.
export function pickMessages(lang, keys) {
  const t = getTranslator(lang);
  return Object.fromEntries(keys.map((k) => [k, t(k)]));
}

export function allMessageKeys() {
  return Object.keys(en);
}
