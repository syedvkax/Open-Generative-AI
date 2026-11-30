import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/supabase/server';
import { getProfile } from '@/lib/credits';

// GET → the signed-in user's plan and credit balance (used by the studio header).
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });

  const profile = await getProfile(user.id);
  return NextResponse.json({
    id: user.id,
    email: user.email,
    plan: profile?.plan || 'free',
    credits: profile?.credits ?? 0,
  });
}
