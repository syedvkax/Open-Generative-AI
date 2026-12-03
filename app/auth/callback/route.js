import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { attachReferral } from '@/lib/referrals';
import { REF_COOKIE } from '@/lib/referrals/rules';

// Where the email link and Google sign-in land. Swaps the one-time code for
// a session cookie, then sends the user on to where they were going.
export const dynamic = 'force-dynamic';

function safeNext(value) {
  // Only allow paths on this site, never another domain.
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/studio';
}

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = safeNext(searchParams.get('next'));

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(`${origin}${next}`);
      const refCode = request.cookies.get(REF_COOKIE)?.value;
      if (refCode && data?.user) {
        try {
          await attachReferral(data.user, refCode);
        } catch (refError) {
          console.error('[referrals] could not attach referral', refError?.message);
        }
        response.cookies.delete(REF_COOKIE);
      }
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/login?error=link`);
}
