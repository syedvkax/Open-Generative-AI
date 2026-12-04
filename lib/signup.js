import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { adjustCredits } from '@/lib/credits';
import { getSettings } from '@/lib/settings';
import { clientIp, hashIp, isDisposableEmail } from '@/lib/security';
import { isNewAccount } from '@/lib/referrals/rules';

// Runs after every successful sign-in (auth callback).
// Returns { block: null | 'suspended' | 'closed', isNew }.
export async function onSignIn(user, headers) {
  const db = createAdminClient();
  const settings = await getSettings();
  const { data: profile } = await db
    .from('profiles')
    .select('id, credits, status, signup_ip_hash, created_at')
    .eq('id', user.id)
    .maybeSingle();

  if (profile && profile.status !== 'active') return { block: 'suspended', isNew: false };

  const isNew = isNewAccount(user.created_at) && !profile?.signup_ip_hash;
  const now = new Date().toISOString();

  if (!isNew) {
    await db.from('profiles').update({ last_seen_at: now }).eq('id', user.id);
    return { block: null, isNew: false };
  }

  const ipHash = hashIp(clientIp(headers));

  // Sign-ups paused: keep the account but switch it off.
  if (settings.signups_open === false) {
    await db.from('profiles').update({
      signup_ip_hash: ipHash, last_seen_at: now, status: 'suspended',
      admin_note: 'Signed up while sign-ups were paused',
    }).eq('id', user.id);
    return { block: 'closed', isNew: true };
  }

  // Free-credit farming: throwaway email, or too many new accounts from one network today.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await db
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('signup_ip_hash', ipHash)
    .gte('created_at', since)
    .neq('id', user.id);
  const tooMany = (count || 0) >= (Number(settings.max_free_accounts_per_ip) || 2);
  const disposable = isDisposableEmail(user.email);

  await db.from('profiles').update({ signup_ip_hash: ipHash, last_seen_at: now }).eq('id', user.id);

  if ((tooMany || disposable) && profile?.credits > 0) {
    const { data: bonus } = await db
      .from('credit_ledger')
      .select('delta')
      .eq('user_id', user.id)
      .eq('reason', 'signup_bonus')
      .maybeSingle();
    const remove = Math.min(Number(bonus?.delta) || 0, profile.credits);
    if (remove > 0) {
      await adjustCredits(user.id, -remove, 'signup_bonus_removed', disposable ? 'disposable_email' : 'ip_limit');
    }
  }

  return { block: null, isNew: true };
}
