'use server';

import { randomBytes } from 'node:crypto';
import { requireAdminAction, logAdmin } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { done } from '@/lib/adminActions';

const PAGE = '/admin/codes';

export async function createCode(formData) {
  const { user } = await requireAdminAction(['owner', 'finance']);
  let code = String(formData.get('code') || '').trim().toUpperCase();
  if (!code) code = `TI-${randomBytes(4).toString('hex').toUpperCase()}`;
  const credits = Number.parseInt(String(formData.get('credits') || ''), 10);
  const maxUses = Number.parseInt(String(formData.get('maxUses') || '1'), 10);
  const expiresRaw = String(formData.get('expires') || '').trim();
  const note = String(formData.get('note') || '').trim().slice(0, 200);

  if (!/^[A-Z0-9][A-Z0-9-]{3,31}$/.test(code)) done(PAGE, 'Codes are 4–32 letters, numbers or dashes.');
  if (!Number.isFinite(credits) || credits < 1 || credits > 100000) done(PAGE, 'Credits must be between 1 and 100,000.');
  if (!Number.isFinite(maxUses) || maxUses < 1 || maxUses > 100000) done(PAGE, 'Uses must be between 1 and 100,000.');
  const expires = expiresRaw ? new Date(`${expiresRaw}T23:59:59Z`) : null;
  if (expires && Number.isNaN(expires.getTime())) done(PAGE, 'Pick a valid expiry date.');

  const { error } = await createAdminClient().from('credit_codes').insert({
    code, credits, max_uses: maxUses, expires_at: expires?.toISOString() || null, note: note || null, created_by: user.email,
  });
  if (error) done(PAGE, error.code === '23505' ? 'That code already exists.' : `Could not create: ${error.message}`);
  await logAdmin(user.email, 'code.create', code, { credits, maxUses, expires: expiresRaw || null });
  done(PAGE, `Created ${code}: ${credits} credits, ${maxUses} use${maxUses === 1 ? '' : 's'}.`);
}

export async function toggleCode(formData) {
  const { user } = await requireAdminAction(['owner', 'finance']);
  const code = String(formData.get('code') || '');
  const active = formData.get('active') === '1';
  await createAdminClient().from('credit_codes').update({ active }).eq('code', code);
  await logAdmin(user.email, active ? 'code.enable' : 'code.disable', code);
  done(PAGE, `${code} ${active ? 'turned on' : 'turned off'}.`);
}
