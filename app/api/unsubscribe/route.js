import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

// One-click unsubscribe for mail apps (List-Unsubscribe-Post, RFC 8058).
export const dynamic = 'force-dynamic';

async function unsubscribe(token) {
  if (!/^[0-9a-f-]{36}$/i.test(token || '')) return false;
  const { data } = await createAdminClient().from('profiles').update({ marketing_opt_in: false }).eq('unsubscribe_token', token).select('id').maybeSingle();
  return Boolean(data);
}

export async function POST(request) {
  const ok = await unsubscribe(new URL(request.url).searchParams.get('t'));
  return NextResponse.json({ ok });
}

export async function GET(request) {
  const url = new URL(request.url);
  return NextResponse.redirect(new URL(`/unsubscribe?t=${encodeURIComponent(url.searchParams.get('t') || '')}`, url.origin));
}
