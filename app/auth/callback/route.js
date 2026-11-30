import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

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
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }

  return NextResponse.redirect(`${origin}/login?error=link`);
}
