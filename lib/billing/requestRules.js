// Pure rules for the MuAPI gateway: which calls cost credits, which are
// owned by a user, and how cost data is rewritten before it reaches the
// browser. Kept free of Next.js / Supabase imports so it can be unit-tested.

import { creditsForUsd } from './plans.js';

// POSTs to these /api/v1 paths are utilities, not paid generations.
const FREE_POST_PREFIXES = [
  'upload_file',
  'get_upload_url',
  'models/',             // models/<id>/estimate-cost
  'app/calculate_dynamic_cost',
  'account/',
  'history',
  'predictions/',
];

// Paths that are never forwarded: they would expose data across all users,
// because every user shares our single MuAPI account.
const BLOCKED_PREFIXES = [
  'account/api-keys',
  'account/keys',
  'white-label',
];

export function normalizePath(path) {
  return String(path || '').replace(/^\/+/, '').replace(/\/+$/, '');
}

export function isBlockedPath(path) {
  const p = normalizePath(path);
  return BLOCKED_PREFIXES.some((prefix) => p.startsWith(prefix));
}

// True when this call starts a generation that MuAPI will charge for.
export function isBillableRequest(method, path) {
  if (String(method).toUpperCase() !== 'POST') return false;
  const p = normalizePath(path);
  if (!p) return false;
  return !FREE_POST_PREFIXES.some((prefix) => p === prefix.replace(/\/$/, '') || p.startsWith(prefix));
}

// predictions/<id>/result or predictions/<id>/media → <id>
export function predictionIdFromPath(path) {
  const match = normalizePath(path).match(/^predictions\/([^/]+)(?:\/|$)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function requestIdFromResponse(data) {
  return data?.request_id || data?.id || data?.data?.request_id || null;
}

// MuAPI reports its charge as { cost: { amount_usd } } in the body
// and as an X-MuAPI-Cost-USD header.
// A missing value returns null (unknown), never 0 — otherwise a response
// without cost data would make the generation free.
function parseUsd(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

export function costUsdFromResponse(data, headers) {
  const fromBody = parseUsd(data?.cost?.amount_usd);
  if (fromBody !== null) return fromBody;
  return parseUsd(headers?.get?.('x-muapi-cost-usd'));
}

const SUCCESS = new Set(['completed', 'succeeded', 'success']);
const FAILURE = new Set(['failed', 'error', 'cancelled', 'canceled']);

export function resultState(data) {
  const status = String(data?.status || '').toLowerCase();
  if (SUCCESS.has(status)) return 'completed';
  if (FAILURE.has(status)) return 'failed';
  return 'pending';
}

export function outputUrlFromResult(data) {
  return data?.outputs?.[0] || data?.url || data?.output?.url || null;
}

// Replace MuAPI's cost (our wholesale price) with the customer's credits,
// so the browser never sees what we pay.
export function withCustomerCost(data, credits, refunded = false) {
  if (!data || typeof data !== 'object') return data;
  const copy = { ...data };
  if ('cost' in copy || credits != null) {
    copy.cost = { amount_credits: credits ?? 0, refunded: Boolean(refunded) };
  }
  return copy;
}

// Hold before submitting. Known price → that price plus 25% headroom;
// unknown price → a fixed default. The difference is returned on settle.
export function holdCreditsFor(estimatedUsd, defaultHold = 100) {
  const est = creditsForUsd(estimatedUsd);
  if (!est) return defaultHold;
  return Math.max(1, Math.ceil(est * 1.25));
}

// models/<id>/estimate-cost and app/calculate_dynamic_cost return dollars.
export function isCostEstimatePath(path) {
  const p = normalizePath(path);
  return /^models\/[^/]+\/estimate-cost$/.test(p) || p === 'app/calculate_dynamic_cost';
}

// Rewrites { cost: 0.72, currency: 'USD' } as { cost: 72, credits: 72, currency: 'CRD' }.
export function estimateInCredits(data, markup = 1) {
  if (!data || typeof data !== 'object') return data;
  const copy = { ...data };
  for (const field of ['cost', 'amount', 'estimated_cost', 'amount_usd']) {
    const value = Number(copy[field]);
    if (copy[field] != null && Number.isFinite(value)) {
      const credits = creditsForUsd(value * (Number(markup) > 0 ? Number(markup) : 1));
      copy[field] = credits;
      copy.credits = credits;
    }
  }
  if ('currency' in copy || 'credits' in copy) copy.currency = 'CRD';
  delete copy.amount_usd;
  return copy;
}
