'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { rateLimit } from '@/lib/security';

const MESSAGES = {
  invalid: 'That code is not valid.',
  expired: 'That code has expired.',
  used_up: 'That code has been fully used.',
  already: 'You have already used this code.',
};

export async function redeemCode(_previous, formData) {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: 'Please sign in again.' };
  if (!(await rateLimit(`redeem:${user.id}`, 600, 10))) return { ok: false, message: 'Too many tries. Please wait 10 minutes.' };
  const code = String(formData.get('code') || '').trim().toUpperCase().slice(0, 32);
  if (!code) return { ok: false, message: 'Enter a code.' };
  const { data, error } = await createAdminClient().rpc('redeem_credit_code', { p_user: user.id, p_code: code });
  if (error) return { ok: false, message: 'Something went wrong. Please try again.' };
  if (MESSAGES[data]) return { ok: false, message: MESSAGES[data] };
  revalidatePath('/account');
  return { ok: true, message: `Done! ${data} credits were added to your account.` };
}

export async function setMarketingOptIn(formData) {
  const user = await getCurrentUser();
  if (!user) return;
  await createAdminClient().from('profiles').update({ marketing_opt_in: formData.get('optin') === 'on' }).eq('id', user.id);
  revalidatePath('/account');
}
