'use server';

import { requireAdminAction, logAdmin } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { adjustCredits } from '@/lib/credits';
import { done } from '@/lib/adminActions';

const ROLES = ['owner', 'support'];
const UUID = /^[0-9a-f-]{36}$/i;

export async function setUserStatus(formData) {
  const { user: admin } = await requireAdminAction(ROLES);
  const id = String(formData.get('id') || '');
  const status = String(formData.get('status') || '');
  const note = String(formData.get('note') || '').trim().slice(0, 500);
  const page = `/admin/users/${id}`;
  if (!UUID.test(id) || !['active', 'suspended', 'banned'].includes(status)) done('/admin/users', 'Unknown user or status.');

  const db = createAdminClient();
  const { error } = await db.from('profiles').update({ status, admin_note: note || null, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) done(page, `Could not update: ${error.message}`);
  // Banned users also can't sign in at all.
  try {
    await db.auth.admin.updateUserById(id, { ban_duration: status === 'banned' ? '876000h' : 'none' });
  } catch {
    // The profile status still blocks them.
  }
  await logAdmin(admin.email, `user.${status}`, id, { note });
  done(page, `Account set to ${status}.`);
}

export async function setUserCap(formData) {
  const { user: admin } = await requireAdminAction(ROLES);
  const id = String(formData.get('id') || '');
  const raw = String(formData.get('cap') || '').trim();
  const cap = raw === '' ? null : Number.parseInt(raw, 10);
  const page = `/admin/users/${id}`;
  if (!UUID.test(id) || (cap !== null && (!Number.isFinite(cap) || cap < 0 || cap > 10_000_000))) done(page, 'Enter a whole number, or leave empty for the site default.');
  await createAdminClient().from('profiles').update({ daily_credit_cap: cap }).eq('id', id);
  await logAdmin(admin.email, 'user.daily_cap', id, { cap });
  done(page, cap === null ? 'Daily cap reset to the site default.' : `Daily cap set to ${cap} credits.`);
}

export async function adjustUserCreditsById(formData) {
  const { user: admin } = await requireAdminAction(['owner', 'support', 'finance']);
  const id = String(formData.get('id') || '');
  const amount = Number.parseInt(String(formData.get('amount') || ''), 10);
  const reason = String(formData.get('reason') || '').trim().slice(0, 120);
  const page = `/admin/users/${id}`;
  if (!UUID.test(id) || !Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 100000) done(page, 'Enter a whole number of credits (not 0, at most 100,000).');
  const balance = await adjustCredits(id, amount, 'admin', `by:${admin.email}${reason ? `:${reason}` : ''}`);
  await logAdmin(admin.email, 'credits.adjust', id, { amount, reason, balance });
  done(page, `Done. New balance: ${balance} credits.`);
}

// Hides a generation from its owner (e.g. it breaks the rules).
export async function hideGeneration(formData) {
  const { user: admin } = await requireAdminAction(ROLES);
  const id = String(formData.get('generationId') || '');
  const back = String(formData.get('back') || '/admin/moderation');
  const hidden = formData.get('unhide') !== '1';
  if (!UUID.test(id)) done(back, 'Unknown generation.');
  await createAdminClient().from('generations').update({ hidden }).eq('id', id);
  await logAdmin(admin.email, hidden ? 'generation.hide' : 'generation.unhide', id);
  done(back.startsWith('/admin') ? back : '/admin/moderation', hidden ? 'Removed from the user’s history.' : 'Restored.');
}
