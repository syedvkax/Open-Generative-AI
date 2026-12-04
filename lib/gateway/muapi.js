import 'server-only';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/supabase/server';
import {
  getProfile,
  holdCredits,
  adjustCredits,
  createGeneration,
  updateGeneration,
  findGenerationByRequestId,
  finishGeneration,
  listGenerations,
  creditsSpentToday,
} from '@/lib/credits';
import { getSettings } from '@/lib/settings';
import { getModelSettings, modelIdForEndpoint } from '@/lib/catalog';
import { rateLimit } from '@/lib/security';
import { createAdminClient } from '@/lib/supabase/admin';
import { creditsForUsd } from '@/lib/billing/plans';
import {
  normalizePath,
  isBlockedPath,
  isBillableRequest,
  predictionIdFromPath,
  requestIdFromResponse,
  costUsdFromResponse,
  resultState,
  outputUrlFromResult,
  withCustomerCost,
  holdCreditsFor,
  isCostEstimatePath,
  estimateInCredits,
} from '@/lib/billing/requestRules';
import { moderateRequest, promptExcerpt } from '@/lib/moderation';

// The one place that talks to MuAPI. Browsers never see the MuAPI key:
// every request is checked for a signed-in user, paid generations hold
// credits first and settle to MuAPI's real charge afterwards.

export const MUAPI_BASE = process.env.MUAPI_BASE_URL || 'https://api.muapi.ai';
const DEFAULT_HOLD_CREDITS = Number(process.env.DEFAULT_HOLD_CREDITS || 100);

function muapiKey() {
  const key = process.env.MUAPI_API_KEY;
  if (!key) throw new Error('MUAPI_API_KEY is not set on the server');
  return key;
}

function json(data, status = 200) {
  return NextResponse.json(data, { status });
}

export function unauthorized() {
  return json({ error: 'Please sign in to continue.', code: 'auth_required' }, 401);
}

function insufficientCredits(needed, balance) {
  return json(
    {
      error: `Not enough credits: this needs about ${needed} and you have ${balance ?? 0}. Top up or upgrade your plan.`,
      code: 'INSUFFICIENT_CREDITS',
      needed,
      balance: balance ?? 0,
    },
    402,
  );
}

// Forward a request to MuAPI with the server's key. Returns the raw Response.
export async function forwardToMuapi(targetUrl, { method, headers, body }) {
  const outgoing = new Headers();
  const contentType = headers?.get?.('content-type');
  if (contentType) outgoing.set('content-type', contentType);
  outgoing.set('accept', headers?.get?.('accept') || 'application/json');
  outgoing.set('x-api-key', muapiKey());

  return fetch(targetUrl, {
    method,
    headers: outgoing,
    body: method === 'GET' || method === 'HEAD' ? undefined : body,
    redirect: 'follow',
    cache: 'no-store',
  });
}

async function readJson(response) {
  const text = await response.text();
  try {
    return { data: JSON.parse(text), text };
  } catch {
    return { data: null, text };
  }
}

// Pass a MuAPI response back to the browser unchanged (JSON or binary).
async function passThrough(response) {
  const contentType = response.headers.get('content-type') || 'application/json';
  const buffer = await response.arrayBuffer();
  return new Response(buffer, { status: response.status, headers: { 'content-type': contentType } });
}

// Ask MuAPI what a call will cost before we run it. Null when unknown.
async function estimateUsd(endpoint, body, contentType) {
  if (!contentType || !contentType.includes('application/json')) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const response = await fetch(`${MUAPI_BASE}/api/v1/models/${endpoint}/estimate-cost`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': muapiKey() },
      body,
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timer);
    if (!response.ok) return null;
    const data = await response.json();
    const cost = Number(data?.cost);
    return Number.isFinite(cost) && cost >= 0 ? cost : null;
  } catch {
    return null;
  }
}

// ─────────────── Paid generation: hold → submit → settle ───────────────

async function logModeration(userId, endpoint, reason, excerpt) {
  try {
    await createAdminClient().from('moderation_events').insert({ user_id: userId, endpoint, reason, prompt_excerpt: excerpt });
  } catch {
    // Logging must never block the answer.
  }
}

async function runBillableGeneration(user, path, request, search) {
  const endpoint = normalizePath(path);
  const contentType = request.headers.get('content-type') || '';
  const body = await request.arrayBuffer();
  const [settings, modelSettings, profile] = await Promise.all([getSettings(), getModelSettings(), getProfile(user.id)]);

  // Account and site checks: nothing is held or sent when these fail.
  if (profile?.status && profile.status !== 'active') {
    return json({ error: 'Your account is paused. Please contact support.', code: 'ACCOUNT_SUSPENDED' }, 403);
  }
  if (settings.maintenance) {
    return json({ error: settings.maintenance_message, code: 'MAINTENANCE' }, 503);
  }
  const modelId = modelIdForEndpoint(endpoint);
  const modelSetting = modelId ? modelSettings[modelId] : null;
  if (modelSetting?.enabled === false) {
    return json({ error: 'This model is not available right now.', code: 'MODEL_DISABLED' }, 403);
  }
  if (!(await rateLimit(`gen:${user.id}`, 60, Number(settings.generations_per_minute) || 20))) {
    return json({ error: 'You are starting generations too quickly. Please wait a minute.', code: 'RATE_LIMITED' }, 429);
  }

  // Safety check first: refused requests cost nothing and never reach MuAPI.
  const excerpt = promptExcerpt(body, contentType);
  const refusal = await moderateRequest(endpoint, body, contentType, settings.banned_words);
  if (refusal) {
    await logModeration(user.id, endpoint, refusal, excerpt);
    return json({ error: refusal, code: 'CONTENT_BLOCKED' }, 400);
  }

  // Admin price markup per model (1 = MuAPI cost × our normal credit rate).
  const markup = Number(modelSetting?.markup) > 0 ? Number(modelSetting.markup) : 1;
  const estimateRaw = await estimateUsd(endpoint, body, contentType);
  const estimate = estimateRaw === null ? null : estimateRaw * markup;
  const hold = holdCreditsFor(estimate, DEFAULT_HOLD_CREDITS);

  // Daily spending cap protects a stolen or runaway account.
  const cap = Number(profile?.daily_credit_cap) || Number(settings.daily_credit_cap) || 5000;
  const spentToday = await creditsSpentToday(user.id);
  if (spentToday + hold > cap) {
    return json({ error: `Daily limit reached (${cap} credits a day). It resets at midnight UTC. Contact support to raise it.`, code: 'DAILY_LIMIT' }, 429);
  }

  const balanceAfterHold = await holdCredits(user.id, hold, `hold:${endpoint}`);
  if (balanceAfterHold === null || balanceAfterHold === undefined) {
    const profile = await getProfile(user.id);
    return insufficientCredits(hold, profile?.credits);
  }

  const generationId = await createGeneration({ userId: user.id, endpoint, heldCredits: hold, promptExcerpt: excerpt });

  let response;
  try {
    response = await forwardToMuapi(`${MUAPI_BASE}/api/v1/${endpoint}${search}`, {
      method: 'POST',
      headers: request.headers,
      body,
    });
  } catch (error) {
    await adjustCredits(user.id, hold, 'generation_refund', generationId);
    await updateGeneration(generationId, { status: 'failed', charged_credits: 0 });
    return json({ error: 'The model service could not be reached. Your credits were returned.' }, 502);
  }

  const { data, text } = await readJson(response);

  if (!response.ok) {
    await adjustCredits(user.id, hold, 'generation_refund', generationId);
    await updateGeneration(generationId, { status: 'failed', charged_credits: 0 });
    return data ? json(withCustomerCost(data, 0, true), response.status) : new Response(text, { status: response.status });
  }

  // Settle: charge MuAPI's real cost, return the rest of the hold.
  const usd = costUsdFromResponse(data, response.headers);
  const charged = usd === null ? hold : creditsForUsd(usd * markup);
  const difference = hold - charged;
  if (difference !== 0) {
    await adjustCredits(user.id, difference, 'generation_settle', generationId);
  }

  const requestId = requestIdFromResponse(data);
  await updateGeneration(generationId, {
    request_id: requestId,
    charged_credits: charged,
    cost_usd: usd,
  });

  // Some models answer straight away instead of returning a job to poll.
  const state = resultState(data);
  if (state === 'completed') {
    await finishGeneration(generationId, 'completed', { output_url: outputUrlFromResult(data) });
  } else if (state === 'failed') {
    const finished = await finishGeneration(generationId, 'failed');
    if (finished && charged > 0) {
      await adjustCredits(user.id, charged, 'generation_refund', requestId || generationId);
      return json(withCustomerCost(data, charged, true), response.status);
    }
  }

  return json(withCustomerCost(data, charged, false), response.status);
}

// ─────────────── Polling a job the user owns ───────────────

async function handlePrediction(user, path, request, search, method) {
  const requestId = predictionIdFromPath(path);
  const generation = await findGenerationByRequestId(user.id, requestId);
  if (!generation) {
    // Not yours (or not started through this site): don't reveal anything.
    return json({ error: 'Not found' }, 404);
  }

  const body = method === 'GET' || method === 'HEAD' ? undefined : await request.arrayBuffer();
  const response = await forwardToMuapi(`${MUAPI_BASE}/api/v1/${normalizePath(path)}${search}`, {
    method,
    headers: request.headers,
    body,
  });
  const { data, text } = await readJson(response);
  if (!data) return new Response(text, { status: response.status });

  let refunded = false;
  if (response.ok && method === 'GET') {
    const state = resultState(data);
    if (state === 'completed') {
      await finishGeneration(generation.id, 'completed', { output_url: outputUrlFromResult(data) });
    } else if (state === 'failed') {
      const finished = await finishGeneration(generation.id, 'failed');
      if (finished && finished.charged_credits > 0) {
        await adjustCredits(user.id, finished.charged_credits, 'generation_refund', requestId);
      }
      refunded = true;
    }
  }

  return json(withCustomerCost(data, generation.charged_credits, refunded), response.status);
}

// ─────────────── Entry point for /api/v1/* style routes ───────────────

export async function handleMuapiV1(request, pathSegments = []) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const method = request.method.toUpperCase();
  const path = normalizePath(pathSegments.join('/'));
  const { search } = new URL(request.url);

  if (isBlockedPath(path)) {
    return json({ error: 'This endpoint is not available.' }, 403);
  }

  try {
    // Balance shown in the studio header = this user's credits.
    if (path === 'account/balance' && method === 'GET') {
      const profile = await getProfile(user.id);
      return json({ balance: profile?.credits ?? 0, currency: 'credits' });
    }

    // History comes from our own records, never MuAPI's shared account.
    if (path === 'history' && method === 'GET') {
      const params = new URL(request.url).searchParams;
      const items = await listGenerations(user.id, {
        limit: params.get('limit'),
        before: params.get('cursor'),
      });
      const nextCursor = items.length ? items[items.length - 1].created_at : null;
      return json({ items, next_cursor: nextCursor });
    }

    if (predictionIdFromPath(path)) {
      return await handlePrediction(user, path, request, search, method);
    }

    if (isBillableRequest(method, path)) {
      return await runBillableGeneration(user, path, request, search);
    }

    // Everything else (uploads, model lists, cost estimates): forward.
    const body = method === 'GET' || method === 'HEAD' ? undefined : await request.arrayBuffer();
    const response = await forwardToMuapi(`${MUAPI_BASE}/api/v1/${path}${search}`, {
      method,
      headers: request.headers,
      body,
    });

    // Price estimates come back in our wholesale dollars; show credits instead.
    if (isCostEstimatePath(path)) {
      const { data, text } = await readJson(response);
      if (!data) return new Response(text, { status: response.status });
      // models/<endpoint>/estimate-cost → apply that model's markup too.
      const estimateEndpoint = path.replace(/^models\//, '').replace(/\/estimate-cost$/, '');
      const estimateModel = modelIdForEndpoint(estimateEndpoint);
      const estimateMarkup = estimateModel ? Number((await getModelSettings())[estimateModel]?.markup) || 1 : 1;
      return json(estimateInCredits(data, estimateMarkup), response.status);
    }
    return passThrough(response);
  } catch (error) {
    console.error('[gateway] request failed:', path, error?.message);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
}

// ─────────────── Shared MuAPI features (workflows, agents) ───────────────
// These live in MuAPI's account, which all our users share, so one user
// could see another's workflows. They stay off until per-user separation
// is built. Set ENABLE_SHARED_STUDIOS=true only for your own testing.

export function sharedStudiosEnabled() {
  return process.env.ENABLE_SHARED_STUDIOS === 'true';
}

export async function handleSharedProxy(request, prefix, pathSegments = []) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!sharedStudiosEnabled()) {
    return json({ error: 'This studio is coming soon.', code: 'feature_disabled' }, 403);
  }

  const method = request.method.toUpperCase();
  const path = normalizePath(pathSegments.join('/'));
  const { search } = new URL(request.url);
  const target = path ? `${MUAPI_BASE}/${prefix}/${path}${search}` : `${MUAPI_BASE}/${prefix}${search}`;
  const body = method === 'GET' || method === 'HEAD' ? undefined : await request.arrayBuffer();

  try {
    const response = await forwardToMuapi(target, { method, headers: request.headers, body });
    return passThrough(response);
  } catch (error) {
    return json({ error: 'The model service could not be reached.' }, 502);
  }
}
