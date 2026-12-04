import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { adjustCredits } from '@/lib/credits';
import { getSettings } from '@/lib/settings';
import {
  normalizeCode, validateCustomCode, randomCode, commissionFor, commissionAfterRefund,
  withinCommissionWindow, isNewAccount, addDays, summarizeCommissions, round2,
  FRIEND_REFERRER_CREDITS, NEW_CUSTOMER_BONUS_CREDITS, AFFILIATE_RATE, AFFILIATE_MONTHS, HOLD_DAYS,
} from './rules';

// ───────────────────────── Codes ─────────────────────────

export async function lookupCode(code) {
  const clean = normalizeCode(code);
  if (!clean) return null;
  const { data } = await createAdminClient()
    .from('referral_codes')
    .select('code, user_id, kind')
    .eq('code', clean)
    .maybeSingle();
  return data || null;
}

// Every user's personal refer-a-friend code, made the first time it's needed.
export async function getOrCreateFriendCode(userId) {
  const db = createAdminClient();
  const { data: existing } = await db
    .from('referral_codes').select('code').eq('user_id', userId).eq('kind', 'friend').maybeSingle();
  if (existing) return existing.code;

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode(8);
    const { error } = await db.from('referral_codes').insert({ code, user_id: userId, kind: 'friend' });
    if (!error) return code;
    if (error.code !== '23505') throw error;
    // Either the random code was taken, or another request just made this
    // user's code: check before trying again.
    const { data: again } = await db
      .from('referral_codes').select('code').eq('user_id', userId).eq('kind', 'friend').maybeSingle();
    if (again) return again.code;
  }
  throw new Error('Could not create a referral code');
}

// ───────────────────────── Sign-up ─────────────────────────

// Called right after sign-in. Links a brand-new account to the code from
// the visitor's referral cookie. Returns the referral kind or null.
export async function attachReferral(user, rawCode) {
  if (!user?.id || !rawCode || !isNewAccount(user.created_at)) return null;
  const owner = await lookupCode(rawCode);
  if (!owner || owner.user_id === user.id) return null;

  const db = createAdminClient();
  if (owner.kind === 'affiliate') {
    const { data: affiliate } = await db
      .from('affiliates').select('status').eq('user_id', owner.user_id).maybeSingle();
    if (affiliate?.status !== 'approved') return null;
  }

  const { error } = await db.from('referrals').insert({
    referred_user_id: user.id,
    referrer_user_id: owner.user_id,
    kind: owner.kind,
    code: owner.code,
  });
  if (error) {
    if (error.code === '23505') return null; // already referred
    throw error;
  }
  return owner.kind;
}

// ───────────────────────── Payments (from the Stripe webhook) ─────────────────────────

// Runs for every successful customer payment. Gives refer-a-friend credits
// on the first payment, and records affiliate commission for 12 months.
export async function onCustomerPayment({ userId, paymentRef, paymentIntent, grossCents, amountUsd, paidAt = new Date() }) {
  if (!userId || !paymentRef || !(amountUsd > 0)) return;
  const db = createAdminClient();
  const { data: referral } = await db
    .from('referrals')
    .select('referred_user_id, referrer_user_id, kind, first_paid_at, rewarded_at')
    .eq('referred_user_id', userId)
    .maybeSingle();
  if (!referral) return;

  const paidIso = new Date(paidAt).toISOString();
  if (!referral.first_paid_at) {
    await db.from('referrals').update({ first_paid_at: paidIso })
      .eq('referred_user_id', userId).is('first_paid_at', null);
  }
  const firstPaidAt = referral.first_paid_at || paidIso;

  // Bonus credits, once. The conditional update makes sure only one
  // webhook delivery can claim it.
  if (!referral.rewarded_at) {
    const { data: claimed } = await db
      .from('referrals')
      .update({ rewarded_at: new Date().toISOString() })
      .eq('referred_user_id', userId)
      .is('rewarded_at', null)
      .select('referred_user_id')
      .maybeSingle();
    if (claimed) {
      const settings = await getSettings();
      const bonus = Number(settings.new_customer_bonus_credits ?? NEW_CUSTOMER_BONUS_CREDITS) || 0;
      const reward = Number(settings.friend_referrer_credits ?? FRIEND_REFERRER_CREDITS) || 0;
      if (bonus > 0) await adjustCredits(userId, bonus, 'referral_bonus', `ref:${paymentRef}`);
      if (referral.kind === 'friend' && reward > 0) {
        await adjustCredits(referral.referrer_user_id, reward, 'referral_reward', `friend:${userId}`);
      }
    }
  }

  if (referral.kind !== 'affiliate') return;
  if (!withinCommissionWindow(firstPaidAt, paidIso)) return;

  const { data: affiliate } = await db
    .from('affiliates').select('user_id, status, rate, months').eq('user_id', referral.referrer_user_id).maybeSingle();
  if (!affiliate || affiliate.status !== 'approved') return;
  if (!withinCommissionWindow(firstPaidAt, paidIso, affiliate.months || AFFILIATE_MONTHS)) return;

  const { error } = await db.from('affiliate_commissions').insert({
    affiliate_user_id: affiliate.user_id,
    referred_user_id: userId,
    payment_ref: paymentRef,
    payment_intent: paymentIntent || null,
    gross_cents: Number.isFinite(grossCents) ? grossCents : null,
    amount_usd: round2(amountUsd),
    commission_usd: commissionFor(amountUsd, Number(affiliate.rate) || AFFILIATE_RATE),
    available_at: addDays(paidIso, HOLD_DAYS).toISOString(),
  });
  if (error && error.code !== '23505') throw error; // 23505 = already recorded
}

// Finds the commission for a Stripe charge: by payment id first, otherwise
// by customer and amount (newer Stripe versions leave the id off invoices).
async function findCommissionForCharge(db, charge) {
  if (charge.payment_intent) {
    const { data } = await db.from('affiliate_commissions')
      .select('id, affiliate_user_id, referred_user_id, amount_usd, gross_cents, commission_usd, status, payment_intent')
      .eq('payment_intent', charge.payment_intent).not('payment_ref', 'like', 'adj:%')
      .limit(1).maybeSingle();
    if (data) return data;
  }
  if (!charge.customer || !charge.amount) return null;
  const { data: profile } = await db.from('profiles').select('id').eq('stripe_customer_id', charge.customer).maybeSingle();
  if (!profile) return null;
  const { data } = await db.from('affiliate_commissions')
    .select('id, affiliate_user_id, referred_user_id, amount_usd, gross_cents, commission_usd, status, payment_intent')
    .eq('referred_user_id', profile.id).eq('gross_cents', charge.amount).neq('status', 'void')
    .not('payment_ref', 'like', 'adj:%')
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  return data || null;
}

// A charge was refunded (fully or partly) or disputed. `reversedCents` is the
// total reversed so far. Lowers the commission; if it was already paid out,
// adds a negative line that comes off the next payout.
export async function onChargeReversed({ charge, reversedCents, ref }) {
  if (!charge) return;
  const db = createAdminClient();
  const row = await findCommissionForCharge(db, charge);
  if (!row || row.status === 'void') return;

  const gross = Number(row.gross_cents || charge.amount || 0);
  const share = gross > 0 ? Math.min(1, Number(reversedCents || 0) / gross) : 1;
  const refundedUsd = round2(Number(row.amount_usd) * share);

  const { data: affiliate } = await db.from('affiliates').select('rate').eq('user_id', row.affiliate_user_id).maybeSingle();
  const rate = Number(affiliate?.rate) || AFFILIATE_RATE;
  const owed = commissionAfterRefund(row.amount_usd, refundedUsd, rate);

  if (row.status === 'pending') {
    await db.from('affiliate_commissions')
      .update({ refunded_usd: refundedUsd, commission_usd: owed, status: owed > 0 ? 'pending' : 'void', note: 'refund' })
      .eq('id', row.id).eq('status', 'pending');
    return;
  }

  // Already paid out: take back only what earlier adjustments haven't.
  const key = row.payment_intent || `row${row.id}`;
  const { data: adjustments } = await db.from('affiliate_commissions')
    .select('commission_usd').like('payment_ref', `adj:${key}:%`);
  const alreadyTaken = (adjustments || []).reduce((sum, a) => sum + Number(a.commission_usd), 0);
  const clawback = round2(owed - Number(row.commission_usd) - alreadyTaken);
  if (clawback >= 0) return;
  const { error } = await db.from('affiliate_commissions').insert({
    affiliate_user_id: row.affiliate_user_id,
    referred_user_id: row.referred_user_id,
    payment_ref: `adj:${key}:${ref || Date.now()}`,
    payment_intent: row.payment_intent,
    amount_usd: 0,
    commission_usd: clawback,
    available_at: new Date().toISOString(),
    note: 'refund after payout',
  });
  if (error && error.code !== '23505') throw error;
}

// ───────────────────────── Affiliate application ─────────────────────────

export async function getAffiliate(userId) {
  const { data } = await createAdminClient()
    .from('affiliates')
    .select('user_id, code, status, rate, months, full_name, country, channels, audience_size, payout_method, payout_email, tax_form, applied_at, decided_at')
    .eq('user_id', userId)
    .maybeSingle();
  return data || null;
}

// Saves an application and reserves the chosen code. Returns { ok, error }.
export async function applyAsAffiliate(userId, input) {
  const db = createAdminClient();
  if (await getAffiliate(userId)) return { ok: false, error: 'exists' };

  const check = validateCustomCode(input.code);
  if (!check.ok) return { ok: false, error: check.reason === 'reserved' ? 'code_reserved' : 'code_format' };

  const { error: codeError } = await db.from('referral_codes').insert({ code: check.code, user_id: userId, kind: 'affiliate' });
  if (codeError) {
    if (codeError.code === '23505') {
      const { data: mine } = await db.from('referral_codes').select('code').eq('user_id', userId).eq('kind', 'affiliate').maybeSingle();
      if (mine?.code !== check.code) return { ok: false, error: mine ? 'exists' : 'code_taken' };
    } else {
      throw codeError;
    }
  }

  const { error } = await db.from('affiliates').insert({
    user_id: userId,
    code: check.code,
    full_name: input.fullName,
    country: input.country || null,
    channels: input.channels,
    audience_size: input.audienceSize ?? null,
    promotion_plan: input.promotionPlan || null,
    payout_method: input.payoutMethod,
    payout_email: input.payoutEmail,
  });
  if (error) {
    await db.from('referral_codes').delete().eq('code', check.code).eq('user_id', userId);
    if (error.code === '23505') return { ok: false, error: 'exists' };
    throw error;
  }
  return { ok: true, code: check.code };
}

export async function updatePayoutDetails(userId, { payoutMethod, payoutEmail }) {
  const { error } = await createAdminClient()
    .from('affiliates')
    .update({ payout_method: payoutMethod, payout_email: payoutEmail, updated_at: new Date().toISOString() })
    .eq('user_id', userId);
  if (error) throw error;
}

// ───────────────────────── Dashboards ─────────────────────────

export async function getAffiliateDashboard(userId) {
  const db = createAdminClient();
  const [affiliate, referrals, commissions, payouts] = await Promise.all([
    getAffiliate(userId),
    db.from('referrals').select('first_paid_at').eq('referrer_user_id', userId).eq('kind', 'affiliate'),
    db.from('affiliate_commissions').select('amount_usd, commission_usd, status, available_at, created_at, note')
      .eq('affiliate_user_id', userId).order('created_at', { ascending: false }).limit(500),
    db.from('affiliate_payouts').select('amount_usd, method, reference, paid_at')
      .eq('affiliate_user_id', userId).order('paid_at', { ascending: false }).limit(24),
  ]);
  const refs = referrals.data || [];
  return {
    affiliate,
    signups: refs.length,
    customers: refs.filter((r) => r.first_paid_at).length,
    totals: summarizeCommissions(commissions.data || []),
    commissions: (commissions.data || []).slice(0, 50),
    payouts: payouts.data || [],
  };
}

export async function getFriendStats(userId) {
  const { data } = await createAdminClient()
    .from('referrals').select('rewarded_at').eq('referrer_user_id', userId).eq('kind', 'friend');
  const rows = data || [];
  return { joined: rows.length, rewarded: rows.filter((r) => r.rewarded_at).length };
}
