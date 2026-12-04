'use server';

import { requireAdminAction, logAdmin } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { COVER_BUCKET, coverPath, refreshCovers, storeCoverFromUrl } from '@/lib/covers';
import { getRawModel } from '@/lib/catalog';
import { getSettings, saveSetting } from '@/lib/settings';
import { buildCoverPayload, estimateCoverCost, submitCoverJob, checkCoverJob, defaultCoverPrompt } from '@/lib/muapiAdmin';
import { done } from '@/lib/adminActions';

const ROLES = ['owner', 'support'];
const KEY_RE = /^(model|studio):[a-z0-9][a-z0-9._-]{0,100}$/i;
const PAGE = '/admin/covers';

async function saveCover(key, fields, adminEmail) {
  const { error } = await createAdminClient().from('media_covers').upsert({
    key, ...fields, updated_by: adminEmail, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  refreshCovers();
}

// Step 1 of an upload: a one-time address the browser uploads the file to.
export async function createUploadTarget(key, fileName, contentType, size) {
  const { user } = await requireAdminAction(ROLES);
  if (!KEY_RE.test(key)) return { error: 'Unknown cover.' };
  if (!/^(image\/(png|jpeg|webp|gif|avif)|video\/(mp4|webm))$/.test(contentType)) return { error: 'Use a PNG, JPG, WebP, GIF, MP4 or WebM file.' };
  if (size > 50 * 1024 * 1024) return { error: 'Files must be under 50 MB.' };
  const path = coverPath(key, fileName);
  const { data, error } = await createAdminClient().storage.from(COVER_BUCKET).createSignedUploadUrl(path);
  if (error) return { error: error.message };
  return { path: data.path || path, token: data.token, by: user.email };
}

// Step 2: record the uploaded file as the cover.
export async function saveUploadedCover(key, path, contentType) {
  const { user } = await requireAdminAction(ROLES);
  if (!KEY_RE.test(key)) return { error: 'Unknown cover.' };
  const { data } = createAdminClient().storage.from(COVER_BUCKET).getPublicUrl(path);
  await saveCover(key, { url: data.publicUrl, kind: contentType.startsWith('video/') ? 'video' : 'image', source: 'upload', status: 'ready', request_id: null, error: null }, user.email);
  await logAdmin(user.email, 'cover.upload', key);
  return { ok: true };
}

export async function setCoverFromUrl(formData) {
  const { user } = await requireAdminAction(ROLES);
  const key = String(formData.get('key') || '');
  const url = String(formData.get('url') || '').trim();
  if (!KEY_RE.test(key) || !/^https:\/\/\S+$/.test(url)) done(PAGE, 'Enter a full https:// address.');
  try {
    const stored = await storeCoverFromUrl(key, url);
    await saveCover(key, { ...stored, source: 'url', status: 'ready', request_id: null, error: null }, user.email);
    await logAdmin(user.email, 'cover.url', key, { url });
  } catch (error) {
    done(PAGE, `Could not save that file: ${error.message}`);
  }
  done(PAGE, 'Cover saved.');
}

export async function removeCover(formData) {
  const { user } = await requireAdminAction(ROLES);
  const key = String(formData.get('key') || '');
  await createAdminClient().from('media_covers').delete().eq('key', key);
  refreshCovers();
  await logAdmin(user.email, 'cover.remove', key);
  done(PAGE, 'Cover removed; the generated artwork is shown again.');
}

// Generate a cover with a model (costs real money from the MuAPI wallet).
export async function generateCover(formData) {
  const { user } = await requireAdminAction(ROLES);
  const key = String(formData.get('key') || '');
  const modelId = String(formData.get('modelId') || '');
  let prompt = String(formData.get('prompt') || '').trim().slice(0, 1500);
  if (!KEY_RE.test(key)) done(PAGE, 'Unknown cover.');
  const raw = getRawModel(modelId);
  if (!raw || !['text-to-image', 'text-to-video'].includes(raw.category)) done(PAGE, 'Pick a text-to-image or text-to-video model to generate with.');
  if (!prompt) prompt = defaultCoverPrompt(raw.category === 'text-to-video' ? 'video' : 'image', key.length);

  const settings = await getSettings();
  const payload = buildCoverPayload(raw.model, prompt);
  const estimate = await estimateCoverCost(raw.endpoint, payload);
  const budget = Number(settings.cover_budget_usd) || 0;
  const spent = Number(settings.cover_spent_usd) || 0;
  if (estimate !== null && spent + estimate > budget) {
    done(PAGE, `Over the cover budget: this costs about $${estimate.toFixed(2)} and $${(budget - spent).toFixed(2)} is left. Raise the budget in Site settings.`);
  }

  let job;
  try {
    job = await submitCoverJob(raw.endpoint, payload);
  } catch (error) {
    done(PAGE, `The model refused the request: ${error.message}`);
  }
  const cost = job.costUsd ?? estimate ?? 0;
  await saveSetting('cover_spent_usd', Math.round((spent + cost) * 10000) / 10000, user.email);
  await logAdmin(user.email, 'cover.generate', key, { modelId, prompt, cost });

  if (job.output) {
    const stored = await storeCoverFromUrl(key, job.output);
    await saveCover(key, { ...stored, source: 'generated', status: 'ready', prompt, model_id: modelId, cost_usd: cost, request_id: job.requestId || null, error: null }, user.email);
    done(PAGE, 'Cover generated.');
  }
  await saveCover(key, { status: 'pending', source: 'generated', prompt, model_id: modelId, request_id: job.requestId, cost_usd: cost, error: null }, user.email);
  done(PAGE, `Generating with ${raw.model.name}. Images take about 20 seconds, videos 1–3 minutes. This page checks automatically.`);
}

// Called every few seconds by the page while something is generating.
export async function checkPendingCovers() {
  const { user } = await requireAdminAction(ROLES);
  const db = createAdminClient();
  const { data: rows } = await db.from('media_covers').select('key, request_id').eq('status', 'pending').not('request_id', 'is', null);
  let finished = 0;
  for (const row of rows || []) {
    const result = await checkCoverJob(row.request_id);
    if (result.status === 'completed') {
      try {
        const stored = await storeCoverFromUrl(row.key, result.output);
        await saveCover(row.key, { ...stored, status: 'ready', error: null }, user.email);
      } catch (error) {
        await saveCover(row.key, { status: 'failed', error: error.message }, user.email);
      }
      finished += 1;
    } else if (result.status === 'failed') {
      await saveCover(row.key, { status: 'failed', error: String(result.error || 'Generation failed') }, user.email);
      finished += 1;
    }
  }
  return { pending: (rows || []).length - finished, finished };
}
