import { NextResponse } from 'next/server';
import { LANG_COOKIE, isSupportedLang } from '../../lib/i18n/site.js';

// /lang?l=fr&next=/pricing — saves the website language and goes back.
export async function GET(request) {
  const url = new URL(request.url);
  const lang = url.searchParams.get('l') || '';
  let next = url.searchParams.get('next') || '/';
  // Only same-site paths, never an outside address.
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) next = '/';

  const response = NextResponse.redirect(new URL(next, url.origin), 303);
  if (isSupportedLang(lang)) {
    response.cookies.set(LANG_COOKIE, lang, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    });
  }
  return response;
}
