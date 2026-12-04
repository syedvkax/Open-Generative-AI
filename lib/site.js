// Public facts about the site, safe on server and client.
//
// Two addresses:
//   SITE_URL       where the app runs today; used for links that must work
//                  now (sign-in, payments, emails). From NEXT_PUBLIC_SITE_URL.
//   CANONICAL_URL  the address search engines should know (thirdidea.ai);
//                  used for canonical tags, hreflang, the sitemap and
//                  structured data. Only that host is ever indexed.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://thirdidea.ai').replace(/\/$/, '');
export const CANONICAL_URL = (process.env.NEXT_PUBLIC_CANONICAL_URL || 'https://thirdidea.ai').replace(/\/$/, '');
export const SITE_HOST = new URL(CANONICAL_URL).host;
export const SITE_NAME = 'ThirdIdea';
export const SITE_TAGLINE = 'One studio for every AI model';

// True when a request host is the real public domain (search engines may
// index it). Preview and *.vercel.app addresses are kept out of search.
export function isPublicHost(host) {
  const h = String(host || '').toLowerCase().split(':')[0];
  return h === SITE_HOST || h === `www.${SITE_HOST}`;
}
