import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeCode, validateCustomCode, randomCode, commissionFor, commissionAfterRefund,
  withinCommissionWindow, isNewAccount, invoiceAmountUsd, sessionAmountUsd, summarizeCommissions,
  addDays,
} from '../lib/referrals/rules.js';

test('codes are lower-case, 3–24 letters, digits or dashes', () => {
  assert.equal(normalizeCode('  AliStudio '), 'alistudio');
  assert.equal(normalizeCode('ab'), null);
  assert.equal(normalizeCode('-abc'), null);
  assert.equal(normalizeCode('has space'), null);
  assert.equal(normalizeCode('x'.repeat(25)), null);
  assert.equal(normalizeCode("abc'; drop"), null);
});

test('custom affiliate codes cannot impersonate the company', () => {
  assert.deepEqual(validateCustomCode('MyChannel'), { ok: true, code: 'mychannel' });
  assert.equal(validateCustomCode('thirdidea-deals').ok, false);
  assert.equal(validateCustomCode('official1').ok, false);
  assert.equal(validateCustomCode('abc-').ok, false);
  assert.equal(validateCustomCode('studio').ok, false);
  assert.equal(validateCustomCode('alistudio').ok, true, 'ordinary names that contain a reserved word are fine');
  assert.equal(validateCustomCode('rapid-edits').ok, true);
});

test('random codes are valid codes', () => {
  for (let i = 0; i < 50; i++) assert.ok(normalizeCode(randomCode()));
});

test('commission is 30% of the amount, rounded to cents', () => {
  assert.equal(commissionFor(29), 8.7);
  assert.equal(commissionFor(12), 3.6);
  assert.equal(commissionFor(0), 0);
  assert.equal(commissionFor(-5), 0);
  assert.equal(commissionFor('abc'), 0);
  assert.equal(commissionFor(9.99), 3);
});

test('refunds reduce the commission in proportion', () => {
  assert.equal(commissionAfterRefund(29, 29), 0);
  assert.equal(commissionAfterRefund(30, 10), 6);
  assert.equal(commissionAfterRefund(30, 50), 0);
});

test('commission stops 12 months after the first payment', () => {
  const first = '2026-01-15T00:00:00Z';
  assert.equal(withinCommissionWindow(null, '2026-01-15T00:00:00Z'), true);
  assert.equal(withinCommissionWindow(first, '2026-12-14T00:00:00Z'), true);
  assert.equal(withinCommissionWindow(first, '2027-01-15T00:00:00Z'), false);
});

test('only accounts made in the last day can be linked to a referral', () => {
  const now = new Date('2026-12-04T12:00:00Z');
  assert.equal(isNewAccount('2026-12-04T11:00:00Z', now), true);
  assert.equal(isNewAccount('2026-12-02T11:00:00Z', now), false);
  assert.equal(isNewAccount(null, now), false);
});

test('tax is left out of the commission base', () => {
  assert.equal(invoiceAmountUsd({ amount_paid: 3190, tax: 290 }), 29);
  assert.equal(invoiceAmountUsd({ amount_paid: 3190, total_taxes: [{ amount: 290 }] }), 29);
  assert.equal(invoiceAmountUsd({ amount_paid: 2900 }), 29);
  assert.equal(sessionAmountUsd({ amount_total: 3300, total_details: { amount_tax: 300 } }), 30);
});

test('dashboard splits held, payable and paid commission', () => {
  const now = new Date('2026-12-04T00:00:00Z');
  const rows = [
    { status: 'pending', commission_usd: 8.7, available_at: addDays(now, 10).toISOString() },
    { status: 'pending', commission_usd: 3.6, available_at: addDays(now, -1).toISOString() },
    { status: 'pending', commission_usd: -3.6, available_at: addDays(now, -1).toISOString() },
    { status: 'paid', commission_usd: 50, available_at: addDays(now, -40).toISOString() },
    { status: 'void', commission_usd: 9, available_at: addDays(now, -40).toISOString() },
  ];
  assert.deepEqual(summarizeCommissions(rows, now), { pending: 8.7, available: 0, paid: 50 });
});
