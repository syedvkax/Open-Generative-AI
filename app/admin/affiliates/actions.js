'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdminAction, logAdmin } from '@/lib/admin';
import { MIN_PAYOUT_USD, summarizeCommissions } from '@/lib/referrals/rules';

async function requireAdmin() {
  const { user } = await requireAdminAction(['owner', 'finance']);
  return user;
}

function back(message) {
  revalidatePath('/admin/affiliates');
  redirect(`/admin/affiliates?msg=${encodeURIComponent(message)}`);
}

const NEXT_STATUS = new Set(['approved', 'rejected', 'suspended']);

export async function setAffiliateStatus(formData) {
  const admin = await requireAdmin();
  const userId = String(formData.get('userId') || '');
  const status = String(formData.get('status') || '');
  if (!userId || !NEXT_STATUS.has(status)) back('Unknown action.');

  const { error } = await createAdminClient()
    .from('affiliates')
    .update({ status, decided_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('user_id', userId);
  if (!error) await logAdmin(admin.email, `affiliate.${status}`, userId);
  back(error ? `Could not update: ${error.message}` : `Affiliate ${status}.`);
}

export async function setTaxForm(formData) {
  const admin = await requireAdmin();
  const userId = String(formData.get('userId') || '');
  const taxForm = String(formData.get('taxForm') || '');
  if (!userId || !['none', 'w9', 'w8ben'].includes(taxForm)) back('Unknown tax form.');

  const { error } = await createAdminClient()
    .from('affiliates').update({ tax_form: taxForm, updated_at: new Date().toISOString() }).eq('user_id', userId);
  if (!error) await logAdmin(admin.email, 'affiliate.tax_form', userId, { taxForm });
  back(error ? `Could not update: ${error.message}` : 'Tax form saved.');
}

// Record a payout AFTER sending the money in PayPal or Wise.
export async function recordPayout(formData) {
  const admin = await requireAdmin();
  const userId = String(formData.get('userId') || '');
  const reference = String(formData.get('reference') || '').trim().slice(0, 200);
  if (!userId || !reference) back('Enter the PayPal or Wise transaction id.');

  const db = createAdminClient();
  const { data: affiliate } = await db.from('affiliates').select('payout_method, tax_form, status').eq('user_id', userId).maybeSingle();
  if (!affiliate) back('Affiliate not found.');
  if (affiliate.tax_form === 'none') back('Record their tax form before paying.');

  const { data: rows } = await db.from('affiliate_commissions')
    .select('commission_usd, status, available_at').eq('affiliate_user_id', userId).eq('status', 'pending');
  const { available } = summarizeCommissions(rows || []);
  if (available < MIN_PAYOUT_USD) back(`Ready balance is below $${MIN_PAYOUT_USD}.`);

  const { data: amount, error } = await db.rpc('record_affiliate_payout', {
    p_affiliate: userId,
    p_method: affiliate.payout_method,
    p_reference: reference,
    p_paid_by: admin.email,
  });
  if (error) back(`Could not record payout: ${error.message}`);
  if (amount) await logAdmin(admin.email, 'affiliate.payout', userId, { amount, reference });
  back(amount ? `Payout of $${Number(amount).toFixed(2)} recorded.` : 'Nothing was ready to pay.');
}
