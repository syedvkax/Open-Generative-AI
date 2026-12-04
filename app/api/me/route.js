import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/supabase/server';
import { getProfile } from '@/lib/credits';
import { getSettings } from '@/lib/settings';

// GET → the signed-in user's plan and credit balance (used by the studio header).
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });

  const [profile, settings] = await Promise.all([getProfile(user.id), getSettings()]);
  return NextResponse.json({
    id: user.id,
    email: user.email,
    plan: profile?.plan || 'free',
    credits: profile?.credits ?? 0,
    status: profile?.status || 'active',
    disabledStudios: settings.disabled_studios || [],
    maintenance: settings.maintenance ? settings.maintenance_message : null,
  });
}
