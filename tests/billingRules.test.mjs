import test from 'node:test';
import assert from 'node:assert/strict';
import { creditsForUsd, planForStripePrice, getPlan, getTopup, PLANS, TOPUPS } from '../lib/billing/plans.js';
import {
  isBillableRequest,
  isBlockedPath,
  predictionIdFromPath,
  costUsdFromResponse,
  resultState,
  withCustomerCost,
  holdCreditsFor,
  isCostEstimatePath,
  estimateInCredits,
} from '../lib/billing/requestRules.js';

test('credits: 1 credit per cent of model cost, rounded up, at least 1', () => {
  assert.equal(creditsForUsd(0.12), 12);      // Nano Banana Pro
  assert.equal(creditsForUsd(0.72), 72);      // Kling 3.0 standard (no float drift)
  assert.equal(creditsForUsd(2.5), 250);      // Veo 3.1
  assert.equal(creditsForUsd(0.003), 1);      // Flux Schnell rounds up to 1
  assert.equal(creditsForUsd(0.0042), 1);
  assert.equal(creditsForUsd(0), 0);
  assert.equal(creditsForUsd(null), 0);
  assert.equal(creditsForUsd('abc'), 0);
});

test('only generation POSTs are billable', () => {
  assert.equal(isBillableRequest('POST', 'nano-banana-pro'), true);
  assert.equal(isBillableRequest('POST', '/kling-v3.0-standard-text-to-video/'), true);
  assert.equal(isBillableRequest('POST', 'ai-clipping'), true);
  assert.equal(isBillableRequest('GET', 'nano-banana-pro'), false);
  assert.equal(isBillableRequest('POST', 'upload_file'), false);
  assert.equal(isBillableRequest('POST', 'models/seedance-2/estimate-cost'), false);
  assert.equal(isBillableRequest('POST', 'app/calculate_dynamic_cost'), false);
  assert.equal(isBillableRequest('POST', 'predictions/abc/result'), false);
  assert.equal(isBillableRequest('POST', 'account/balance'), false);
  assert.equal(isBillableRequest('POST', ''), false);
});

test('account key endpoints are blocked', () => {
  assert.equal(isBlockedPath('account/api-keys'), true);
  assert.equal(isBlockedPath('white-label/settings'), true);
  assert.equal(isBlockedPath('nano-banana'), false);
});

test('prediction ids are read from poll paths', () => {
  assert.equal(predictionIdFromPath('predictions/req_123/result'), 'req_123');
  assert.equal(predictionIdFromPath('/predictions/req%20x/media'), 'req x');
  assert.equal(predictionIdFromPath('nano-banana'), null);
});

test('MuAPI cost comes from the body, then the header', () => {
  const headers = new Headers({ 'x-muapi-cost-usd': '0.5' });
  assert.equal(costUsdFromResponse({ cost: { amount_usd: 0.12 } }, headers), 0.12);
  assert.equal(costUsdFromResponse({}, headers), 0.5);
  assert.equal(costUsdFromResponse({}, new Headers()), null);   // missing ≠ free
  assert.equal(costUsdFromResponse({ cost: {} }, undefined), null);
  assert.equal(costUsdFromResponse({ cost: { amount_usd: 0 } }, undefined), 0);
});

test('job states', () => {
  assert.equal(resultState({ status: 'Completed' }), 'completed');
  assert.equal(resultState({ status: 'succeeded' }), 'completed');
  assert.equal(resultState({ status: 'failed' }), 'failed');
  assert.equal(resultState({ status: 'processing' }), 'pending');
});

test('our wholesale cost never reaches the browser', () => {
  const out = withCustomerCost({ status: 'processing', cost: { amount_usd: 0.12, amount_credits: 3 } }, 12);
  assert.deepEqual(out.cost, { amount_credits: 12, refunded: false });
  assert.equal(JSON.stringify(out).includes('amount_usd'), false);
});

test('hold covers the estimate plus 25%, or a default when unknown', () => {
  assert.equal(holdCreditsFor(0.12), 15);
  assert.equal(holdCreditsFor(2.5), 313);
  assert.equal(holdCreditsFor(null, 100), 100);
});

test('plans and packs are wired to Stripe price env vars', () => {
  const env = { STRIPE_PRICE_CREATOR: 'price_creator' };
  assert.equal(planForStripePrice('price_creator', env)?.id, 'creator');
  assert.equal(planForStripePrice('price_other', env), null);
  assert.equal(getPlan('agency')?.monthlyCredits, 8000);
  assert.equal(getTopup('topup_1000')?.credits, 1000);
  assert.equal(new Set(PLANS.map((p) => p.stripePriceEnv)).size, PLANS.length);
  assert.equal(new Set(TOPUPS.map((p) => p.stripePriceEnv)).size, TOPUPS.length);
});

test('price estimates are shown in credits', () => {
  assert.equal(isCostEstimatePath('models/seedance-2/estimate-cost'), true);
  assert.equal(isCostEstimatePath('app/calculate_dynamic_cost'), true);
  assert.equal(isCostEstimatePath('nano-banana'), false);
  assert.deepEqual(estimateInCredits({ cost: 0.72, currency: 'USD' }), { cost: 72, credits: 72, currency: 'CRD' });
});
