// Referral and affiliate program rules in one place. Pure functions only,
// so they can be tested without a database. Change the numbers here.

export const REF_COOKIE = 'ti_ref';
export const REF_COOKIE_DAYS = 60;            // last click within 60 days wins

export const FRIEND_REFERRER_CREDITS = 200;   // to the person who shared the link
export const NEW_CUSTOMER_BONUS_CREDITS = 100; // to the friend, on their first payment

export const AFFILIATE_RATE = 0.30;           // 30% of each payment (before tax)
export const AFFILIATE_MONTHS = 12;           // for the customer's first 12 months
export const HOLD_DAYS = 30;                  // wait for refunds/chargebacks
export const MIN_PAYOUT_USD = 50;

// A new account can be linked to a referral only shortly after it was made,
// so existing users can't attach themselves to a link later.
export const NEW_ACCOUNT_MINUTES = 60 * 24;

const CODE_RE = /^[a-z0-9][a-z0-9-]{2,23}$/;
// Whole words nobody may use, and fragments that would look like us.
const RESERVED = new Set(['admin', 'support', 'help', 'api', 'studio', 'team', 'staff', 'billing', 'login']);
const BRAND_FRAGMENTS = ['thirdidea', 'third-idea', 'official'];

export function normalizeCode(value) {
  const code = String(value || '').trim().toLowerCase();
  return CODE_RE.test(code) ? code : null;
}

// For codes people choose themselves (affiliates).
export function validateCustomCode(value) {
  const code = normalizeCode(value);
  if (!code) return { ok: false, reason: 'format' };
  if (code.endsWith('-')) return { ok: false, reason: 'format' };
  if (RESERVED.has(code) || BRAND_FRAGMENTS.some((word) => code.includes(word))) return { ok: false, reason: 'reserved' };
  return { ok: true, code };
}

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export function randomCode(length = 8, random = Math.random) {
  let out = '';
  for (let i = 0; i < length; i++) out += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return out;
}

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export function commissionFor(amountUsd, rate = AFFILIATE_RATE) {
  const amount = Number(amountUsd);
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return round2(amount * rate);
}

// Commission still owed after a (partial) refund of the payment.
export function commissionAfterRefund(amountUsd, refundedUsd, rate = AFFILIATE_RATE) {
  const kept = Math.max(0, Number(amountUsd) - Number(refundedUsd || 0));
  return commissionFor(kept, rate);
}

export function addDays(date, days) {
  return new Date(new Date(date).getTime() + days * 24 * 60 * 60 * 1000);
}

export function addMonths(date, months) {
  const d = new Date(date);
  const result = new Date(d);
  result.setUTCMonth(d.getUTCMonth() + months);
  return result;
}

// True while a customer still earns their affiliate commission.
export function withinCommissionWindow(firstPaidAt, paidAt, months = AFFILIATE_MONTHS) {
  if (!firstPaidAt) return true; // this is the first payment
  return new Date(paidAt) < addMonths(firstPaidAt, months);
}

export function isNewAccount(createdAt, now = new Date()) {
  if (!createdAt) return false;
  const age = new Date(now).getTime() - new Date(createdAt).getTime();
  return age >= 0 && age <= NEW_ACCOUNT_MINUTES * 60 * 1000;
}

// What the customer paid before tax, in dollars, for a Stripe invoice.
export function invoiceAmountUsd(invoice) {
  const paid = Number(invoice?.amount_paid || 0);
  let tax = 0;
  if (typeof invoice?.tax === 'number') tax = invoice.tax;
  else if (Array.isArray(invoice?.total_taxes)) tax = invoice.total_taxes.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  return round2(Math.max(0, paid - tax) / 100);
}

// Same for a one-off Checkout session (top-ups).
export function sessionAmountUsd(session) {
  const total = Number(session?.amount_total || 0);
  const tax = Number(session?.total_details?.amount_tax || 0);
  return round2(Math.max(0, total - tax) / 100);
}

// Splits an affiliate's commissions into the dashboard totals.
export function summarizeCommissions(rows, now = new Date()) {
  const t = { pending: 0, available: 0, paid: 0 };
  for (const row of rows || []) {
    const value = Number(row.commission_usd || 0);
    if (row.status === 'paid') t.paid += value;
    else if (row.status === 'pending') {
      if (new Date(row.available_at) <= now) t.available += value;
      else t.pending += value;
    }
  }
  return { pending: round2(t.pending), available: round2(t.available), paid: round2(t.paid) };
}
