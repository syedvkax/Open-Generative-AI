import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';

// All balance changes go through the SQL functions in
// supabase/migrations/0001_accounts_credits.sql so they stay atomic.

export async function getProfile(userId) {
  const db = createAdminClient();
  const { data, error } = await db
    .from('profiles')
    .select('id, email, plan, credits, stripe_customer_id, status, daily_credit_cap, created_at')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Takes `amount` credits only if the balance covers it.
// Returns the new balance, or null when the balance is too low.
export async function holdCredits(userId, amount, ref) {
  const db = createAdminClient();
  const { data, error } = await db.rpc('hold_credits', {
    p_user: userId,
    p_amount: amount,
    p_reason: 'generation_hold',
    p_ref: ref || null,
  });
  if (error) throw error;
  return data; // integer or null
}

// Adds (positive) or removes (negative) credits unconditionally.
export async function adjustCredits(userId, delta, reason, ref) {
  if (!delta) return null;
  const db = createAdminClient();
  const { data, error } = await db.rpc('adjust_credits', {
    p_user: userId,
    p_delta: delta,
    p_reason: reason,
    p_ref: ref || null,
  });
  if (error) throw error;
  return data;
}

export async function grantCredits(userId, amount, reason, ref) {
  return adjustCredits(userId, Math.abs(amount), reason, ref);
}

// ─── Generation records ───

export async function createGeneration({ userId, endpoint, heldCredits, promptExcerpt = null }) {
  const db = createAdminClient();
  const { data, error } = await db
    .from('generations')
    .insert({ user_id: userId, endpoint, held_credits: heldCredits, status: 'pending', prompt_excerpt: promptExcerpt })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

export async function updateGeneration(id, fields) {
  const db = createAdminClient();
  const { error } = await db
    .from('generations')
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export async function findGenerationByRequestId(userId, requestId) {
  const db = createAdminClient();
  const { data, error } = await db
    .from('generations')
    .select('id, user_id, status, charged_credits, held_credits, request_id')
    .eq('request_id', requestId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Moves a generation from pending to a final state exactly once.
// Returns the row if this call made the change, null if it was already final.
export async function finishGeneration(id, status, extra = {}) {
  const db = createAdminClient();
  const { data, error } = await db
    .from('generations')
    .update({ status, ...extra, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'pending')
    .select('id, user_id, charged_credits, request_id')
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listGenerations(userId, { limit = 50, before } = {}) {
  const db = createAdminClient();
  let query = db
    .from('generations')
    .select('request_id, endpoint, status, charged_credits, output_url, created_at')
    .eq('user_id', userId)
    .eq('hidden', false)
    .order('created_at', { ascending: false })
    .limit(Math.min(Number(limit) || 50, 100));
  if (before) query = query.lt('created_at', before);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function listLedger(userId, limit = 50) {
  const db = createAdminClient();
  const { data, error } = await db
    .from('credit_ledger')
    .select('delta, balance, reason, ref, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

// Credits spent on generations since the start of today (UTC).
export async function creditsSpentToday(userId) {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const { data, error } = await createAdminClient().rpc('credits_spent_since', { p_user: userId, p_since: since.toISOString() });
  if (error) return 0;
  return Number(data) || 0;
}
