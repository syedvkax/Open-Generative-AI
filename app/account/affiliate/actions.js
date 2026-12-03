'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/supabase/server';
import { applyAsAffiliate, getAffiliate, updatePayoutDetails } from '@/lib/referrals';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (formData, key, max) => String(formData.get(key) || '').trim().slice(0, max);

function payoutFrom(formData) {
  const payoutMethod = text(formData, 'payoutMethod', 10);
  const payoutEmail = text(formData, 'payoutEmail', 200);
  if (!['paypal', 'wise'].includes(payoutMethod) || !EMAIL_RE.test(payoutEmail)) return null;
  return { payoutMethod, payoutEmail };
}

// Returns { ok } or { ok: false, error: <message key suffix> }.
export async function applyAffiliateAction(_previous, formData) {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: 'server' };

  const fullName = text(formData, 'fullName', 120);
  const channels = text(formData, 'channels', 2000);
  const audienceRaw = text(formData, 'audienceSize', 12).replace(/[^\d]/g, '');
  const audienceSize = audienceRaw ? Math.min(Number(audienceRaw), 2_000_000_000) : null;
  const payout = payoutFrom(formData);

  if (fullName.length < 2 || !/https?:\/\/\S+\.\S+/i.test(channels) || !payout) {
    return { ok: false, error: 'fields' };
  }
  if (formData.get('agree') !== 'on') return { ok: false, error: 'terms' };

  try {
    const result = await applyAsAffiliate(user.id, {
      code: text(formData, 'code', 40),
      fullName,
      country: text(formData, 'country', 80),
      channels,
      audienceSize,
      promotionPlan: text(formData, 'promotionPlan', 2000),
      ...payout,
    });
    if (!result.ok) return { ok: false, error: result.error };
  } catch (error) {
    console.error('[affiliate] apply failed', error?.message);
    return { ok: false, error: 'server' };
  }
  revalidatePath('/account/affiliate');
  return { ok: true };
}

export async function updatePayoutAction(_previous, formData) {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: 'server' };
  const payout = payoutFrom(formData);
  if (!payout) return { ok: false, error: 'fields' };
  const affiliate = await getAffiliate(user.id);
  if (!affiliate) return { ok: false, error: 'server' };
  try {
    await updatePayoutDetails(user.id, payout);
  } catch (error) {
    console.error('[affiliate] payout update failed', error?.message);
    return { ok: false, error: 'server' };
  }
  revalidatePath('/account/affiliate');
  return { ok: true };
}
