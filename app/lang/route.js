import { NextResponse } from 'next/server';
import { LANG_COOKIE, isSupportedLang } from '../../lib/i18n/site.js';
import { localizedPath, splitLangPath } from '../../lib/i18n/routing.js';

// /lang?l=fr&next=/pricing — saves the website language and goes back.
export async function GET(request) {
  const url = new URL(request.url);
  const lang = url.searchParams.get('l') || '';
  let next = url.searchParams.get('next') || '/';
  // Only same-site paths, never an outside address.
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) next = '/';

  // Strip any language prefix, then add the chosen one.
  const plain = splitLangPath(next.split('?')[0])?.rest || next;
  const target = isSupportedLang(lang) ? localizedPath(lang, plain) : plain;
  const response = NextResponse.redirect(new URL(target, url.origin), 303);
  if (isSupportedLang(lang)) {
    response.cookies.set(LANG_COOKIE, lang, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    });
  }
  return response;
}
