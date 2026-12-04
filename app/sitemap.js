import { CANONICAL_URL as SITE_URL } from '@/lib/site';
import { ALL_LANGS, localizedPath } from '@/lib/i18n/routing';
import { getLiveCatalog } from '@/lib/catalog';

// Every public page in every language (about 12,000 addresses).
// Language alternates are declared on each page itself.
export const revalidate = 3600;

const STATIC = [
  { path: '/', priority: 1, changeFrequency: 'daily' },
  { path: '/explore', priority: 0.9, changeFrequency: 'daily' },
  { path: '/pricing', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/affiliate', priority: 0.6, changeFrequency: 'monthly' },
];
const ENGLISH_ONLY = ['/terms', '/privacy', '/refund-policy', '/affiliate-terms'];

export default async function sitemap() {
  const now = new Date();
  const { models } = await getLiveCatalog();
  const seen = new Set();
  const entries = [];
  const add = (url, priority, changeFrequency) => {
    if (seen.has(url)) return;
    seen.add(url);
    entries.push({ url, lastModified: now, changeFrequency, priority });
  };

  for (const lang of ALL_LANGS) {
    for (const page of STATIC) add(`${SITE_URL}${localizedPath(lang, page.path)}`, lang === 'en' ? page.priority : page.priority * 0.9, page.changeFrequency);
    for (const model of models) add(`${SITE_URL}${localizedPath(lang, `/models/${model.slug}`)}`, lang === 'en' ? 0.7 : 0.6, 'weekly');
  }
  for (const path of ENGLISH_ONLY) add(`${SITE_URL}${path}`, 0.3, 'yearly');
  return entries;
}
