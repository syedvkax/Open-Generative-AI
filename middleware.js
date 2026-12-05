import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { getLocaleFromPathname } from './lib/locales';
import { REF_COOKIE, REF_COOKIE_DAYS, normalizeCode } from './lib/referrals/rules';
import { isPublicHost } from './lib/site';
import { splitLangPath, isLocalizablePath, localizedPath, preferredLang, isBot, ALL_LANGS } from './lib/i18n/routing';

// Pages that need a signed-in user. API routes check the session themselves
// and answer 401, so they are not redirected here. /admin is left out on
// purpose: its pages answer "not found" to anyone who isn't a signed-in
// admin, so the admin area is never advertised through the sign-in page.
const PROTECTED_PREFIXES = ['/studio', '/zh/studio', '/account', '/agents', '/workflow', '/assistant', '/zh/assistant'];

function isProtectedPage(pathname) {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function supabaseOrigin() {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin;
  } catch {
    return '';
  }
}

function addSecurityHeaders(response, host = '') {
  // Prevent MIME type sniffing (CWE-693)
  response.headers.set('X-Content-Type-Options', 'nosniff');
  // Prevent clickjacking (CWE-1021)
  response.headers.set('X-Frame-Options', 'DENY');
  // Enable XSS filter in legacy browsers
  response.headers.set('X-XSS-Protection', '1; mode=block');
  // Referrer policy
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Turn off browser features the site never uses.
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()');
  // Only the real domain may appear in search results; preview and
  // *.vercel.app addresses would be duplicates.
  if (!isPublicHost(host)) response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  // Content Security Policy. connect-src adds Supabase (sign-in from the
  // browser). Generated media is still served from *.muapi.ai.
  const supabase = supabaseOrigin();
  response.headers.set(
    'Content-Security-Policy',
    `default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; connect-src 'self' https://muapi.ai https://*.muapi.ai https://challenges.cloudflare.com ${supabase}; frame-src https://challenges.cloudflare.com; font-src 'self' data:; base-uri 'self'; form-action 'self' https://checkout.stripe.com https://billing.stripe.com; frame-ancestors 'none'; object-src 'none';`
  );
  return response;
}

// Referral links (?ref=code): remember the code for 60 days; the last link
// clicked wins. It is attached to the account at sign-up.
function rememberReferral(request, response) {
  const refCode = normalizeCode(request.nextUrl.searchParams.get('ref'));
  if (refCode) {
    response.cookies.set(REF_COOKIE, refCode, {
      path: '/',
      maxAge: REF_COOKIE_DAYS * 24 * 60 * 60,
      sameSite: 'lax',
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
    });
  }
  return response;
}

export async function middleware(request) {
  const { pathname, search } = request.nextUrl;

  // Locale header (read by the root layout via headers()).
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-locale', getLocaleFromPathname(pathname));

  // Website language addresses: /es/pricing is served by /pricing in Spanish.
  const langPath = splitLangPath(pathname);
  const savedLang = request.cookies.get('site_lang')?.value;
  if (langPath) {
    requestHeaders.set('x-site-lang', langPath.lang);
  } else if (isLocalizablePath(pathname)) {
    // Plain address = English. Send people (not search bots) to their language.
    const wanted = ALL_LANGS.includes(savedLang)
      ? savedLang
      : isBot(request.headers.get('user-agent')) ? 'en' : preferredLang(request.headers.get('accept-language'));
    if (wanted !== 'en' && request.method === 'GET') {
      const target = request.nextUrl.clone();
      target.pathname = localizedPath(wanted, pathname);
      const redirect = NextResponse.redirect(target, 307);
      redirect.headers.set('Vary', 'Accept-Language, Cookie');
      return addSecurityHeaders(rememberReferral(request, redirect), request.headers.get('host'));
    }
    requestHeaders.set('x-site-lang', 'en');
  }

  const nextResponse = () => {
    if (!langPath) return NextResponse.next({ request: { headers: requestHeaders } });
    const target = request.nextUrl.clone();
    target.pathname = langPath.rest;
    return NextResponse.rewrite(target, { request: { headers: requestHeaders } });
  };
  let response = nextResponse();

  // Refresh the Supabase session cookie on every request so it doesn't expire mid-visit.
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            response = nextResponse();
            cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          },
        },
      },
    );

    const { data } = await supabase.auth.getUser();

    if (!data?.user && isProtectedPage(pathname)) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`;
      return addSecurityHeaders(rememberReferral(request, NextResponse.redirect(loginUrl)), request.headers.get('host'));
    }
  }

  rememberReferral(request, response);
  if (langPath && savedLang !== langPath.lang) {
    response.cookies.set('site_lang', langPath.lang, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  }
  response.headers.set('x-locale', getLocaleFromPathname(pathname));
  return addSecurityHeaders(response, request.headers.get('host'));
}

// Match all paths for security headers. Exclude Next.js internals and static files.
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|__nextjs_original-stack-frame|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|mp4|webm)$).*)',
  ],
};
