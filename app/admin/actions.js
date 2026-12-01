'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { adjustCredits } from '@/lib/credits';
import { isAdmin } from '@/lib/admin';

// Give (or with a negative number, take back) credits for a user, e.g. as
// a goodwill refund. Every change is recorded in the credit history.
export async function adjustUserCredits(_previous, formData) {
  const admin = await getCurrentUser();
  if (!isAdmin(admin)) return { ok: false, message: 'Not allowed.' };

  const email = String(formData.get('email') || '').trim().toLowerCase();
  const amount = Number.parseInt(String(formData.get('amount') || ''), 10);
  if (!email || !Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 100000) {
    return { ok: false, message: 'Enter an email and a whole number of credits (not 0).' };
  }

  const { data: profile } = await createAdminClient()
    .from('profiles')
    .select('id')
    .ilike('email', email)
    .maybeSingle();
  if (!profile) return { ok: false, message: `No account found for ${email}.` };

  const balance = await adjustCredits(profile.id, amount, 'admin', `by:${admin.email}`);
  revalidatePath('/admin');
  return { ok: true, message: `Done. ${email} now has ${balance} credits.` };
}
