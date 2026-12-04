import { headers } from 'next/headers';
import { CANONICAL_URL as SITE_URL, isPublicHost } from '@/lib/site';

// Search engines may only index the real domain. Previews and the
// *.vercel.app address are blocked so they don't compete with it.
export default async function robots() {
  const host = (await headers()).get('host');
  if (!isPublicHost(host)) {
    return { rules: [{ userAgent: '*', disallow: '/' }] };
  }
  return {
    rules: [{
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/admin', '/account', '/studio', '/auth/', '/lang', '/login', '/agents', '/workflow', '/assistant', '/zh/studio', '/zh/assistant'],
    }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
