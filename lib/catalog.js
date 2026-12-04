import 'server-only';
import { unstable_cache, revalidateTag } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  t2iModels,
  i2iModels,
  t2vModels,
  i2vModels,
  v2vModels,
  lipsyncModels,
  audioModels,
  motionControlModels,
  recastModels,
} from 'studio/src/models.js';

// A light, public version of the studio's model catalog for the website:
// name, provider, category and which studio opens it. No prices or
// internal parameters.

export const CATEGORIES = [
  { id: 'text-to-image', key: 'cat.textToImage', studio: 'image', list: t2iModels },
  { id: 'image-editing', key: 'cat.imageEditing', studio: 'image', list: i2iModels },
  { id: 'text-to-video', key: 'cat.textToVideo', studio: 'video', list: t2vModels },
  { id: 'image-to-video', key: 'cat.imageToVideo', studio: 'video', list: i2vModels },
  { id: 'video-to-video', key: 'cat.videoToVideo', studio: 'video', list: v2vModels },
  { id: 'lip-sync', key: 'cat.lipSync', studio: 'lipsync', list: lipsyncModels },
  { id: 'audio', key: 'cat.audio', studio: 'audio', list: audioModels },
  { id: 'motion', key: 'cat.motion', studio: 'motion-control', list: [...motionControlModels, ...recastModels] },
];

// The lab behind each model, worked out from its name. Resellers and
// internal service names are never shown.
const LABS = [
  [/nano banana|imagen|\bveo|gemini|lyria/i, 'Google'],
  [/gpt|sora|dall/i, 'OpenAI'],
  [/flux|kontext/i, 'Black Forest Labs'],
  [/seedream|seedance|seededit|omnihuman|seedvr|bytedance/i, 'ByteDance'],
  [/kling/i, 'Kling AI'],
  [/hailuo|minimax/i, 'MiniMax'],
  [/\bwan|qwen|happy ?horse/i, 'Alibaba'],
  [/midjourney/i, 'Midjourney'],
  [/runway|aleph/i, 'Runway'],
  [/vidu/i, 'Vidu'],
  [/pixverse/i, 'PixVerse'],
  [/luma|\bray[\s-]?\d/i, 'Luma'],
  [/ideogram/i, 'Ideogram'],
  [/recraft/i, 'Recraft'],
  [/hidream/i, 'HiDream'],
  [/hunyuan/i, 'Tencent'],
  [/grok/i, 'xAI'],
  [/ltx/i, 'Lightricks'],
  [/suno/i, 'Suno'],
  [/eleven/i, 'ElevenLabs'],
  [/heygen/i, 'HeyGen'],
  [/topaz/i, 'Topaz Labs'],
  [/stable|sdxl|sd3/i, 'Stability AI'],
  [/leonardo/i, 'Leonardo AI'],
  [/\breve\b/i, 'Reve'],
  [/krea/i, 'Krea'],
  [/latentsync|\bsync\b/i, 'Sync Labs'],
  [/mmaudio/i, 'MMAudio'],
  [/creatify/i, 'Creatify'],
  [/fish/i, 'Fish Audio'],
];

function providerOf(model) {
  const text = `${model.name || ''} ${model.id || ''}`;
  const lab = LABS.find(([pattern]) => pattern.test(text));
  return lab ? lab[1] : 'ThirdIdea';
}

// Plumbing entries that aren't real models for customers.
const HIDDEN_NAMES = /passthrough|api node|internal|spicy/i;

let cache = null;

export function getCatalog() {
  if (cache) return cache;
  const seen = new Set();
  const models = [];
  for (const category of CATEGORIES) {
    for (const model of category.list) {
      const key = `${category.id}:${model.id}`;
      if (!model?.id || !model?.name || seen.has(key) || HIDDEN_NAMES.test(model.name)) continue;
      seen.add(key);
      models.push({
        id: model.id,
        slug: model.id,
        name: model.name,
        provider: providerOf(model),
        category: category.id,
        studio: category.studio,
      });
    }
  }
  cache = {
    models,
    total: models.length,
    counts: Object.fromEntries(CATEGORIES.map((c) => [c.id, models.filter((m) => m.category === c.id).length])),
    providers: [...new Set(models.map((m) => m.provider))],
  };
  return cache;
}

// Hand-picked names for the homepage. Any that aren't in the catalog are skipped.
const FEATURED = [
  ['Nano Banana Pro', 'text-to-image'], ['GPT Image', 'text-to-image'], ['Midjourney', 'text-to-image'],
  ['Seedream', 'text-to-image'], ['Imagen', 'text-to-image'], ['FLUX', 'text-to-image'],
  ['Veo 3', 'text-to-video'], ['Kling', 'text-to-video'], ['Sora', 'text-to-video'],
  ['Seedance', 'text-to-video'], ['Hailuo', 'text-to-video'], ['Wan', 'image-to-video'],
  ['Ideogram', 'text-to-image'], ['Vidu', 'image-to-video'], ['PixVerse', 'image-to-video'],
];

export function getFeaturedModels(limit = 12) {
  const { models } = getCatalog();
  const picked = [];
  for (const [term, category] of FEATURED) {
    const match = models.find((m) => m.category === category && m.name.toLowerCase().includes(term.toLowerCase()) && !picked.includes(m));
    if (match) picked.push(match);
    if (picked.length >= limit) break;
  }
  return picked;
}

// Model families for the hero animation: image on the left, video on the right.
export const HERO_NAMES = {
  image: ['Nano Banana', 'GPT Image', 'Midjourney', 'FLUX', 'Seedream', 'Imagen 4', 'Ideogram', 'Qwen Image', 'HiDream'],
  video: ['Veo 3', 'Kling', 'Sora 2', 'Seedance', 'Hailuo', 'Wan', 'Runway', 'Vidu', 'PixVerse'],
};

// The full studio definition of a model (inputs, endpoint), for admin tools.
export function getRawModel(id) {
  for (const category of CATEGORIES) {
    const model = category.list.find((m) => m.id === id);
    if (model) return { model, category: category.id, studio: category.studio, endpoint: model.endpoint || model.id };
  }
  return null;
}

// Which catalog model (if any) a gateway endpoint belongs to.
let endpointIndex = null;
export function modelIdForEndpoint(endpoint) {
  if (!endpointIndex) {
    endpointIndex = new Map();
    for (const category of CATEGORIES) {
      for (const model of category.list) {
        if (!model?.id) continue;
        endpointIndex.set(String(model.endpoint || model.id), model.id);
        if (!endpointIndex.has(model.id)) endpointIndex.set(model.id, model.id);
      }
    }
  }
  return endpointIndex.get(String(endpoint || '')) || null;
}

// ───────── Admin model settings (on/off, featured, new, markup) ─────────

async function loadModelSettings() {
  try {
    const { data, error } = await createAdminClient()
      .from('model_settings')
      .select('model_id, enabled, featured, is_new, markup, sort');
    if (error) return {};
    return Object.fromEntries((data || []).map((row) => [row.model_id, row]));
  } catch {
    return {};
  }
}

const cachedModelSettings = unstable_cache(loadModelSettings, ['model-settings'], { tags: ['models'], revalidate: 60 });

export async function getModelSettings() {
  return cachedModelSettings();
}

export function refreshModelSettings() {
  revalidateTag('models');
}

// The catalog as visitors see it: disabled models removed, "new" flags set.
export async function getLiveCatalog() {
  const base = getCatalog();
  const settings = await getModelSettings();
  const models = base.models
    .filter((m) => settings[m.id]?.enabled !== false)
    .map((m) => (settings[m.id]?.is_new ? { ...m, isNew: true } : m));
  return {
    models,
    total: models.length,
    counts: Object.fromEntries(CATEGORIES.map((c) => [c.id, models.filter((m) => m.category === c.id).length])),
    providers: [...new Set(models.map((m) => m.provider))],
  };
}

// Admin-picked featured models first (by sort), else the built-in picks.
export async function getLiveFeatured(limit = 12) {
  const settings = await getModelSettings();
  const live = await getLiveCatalog();
  const picked = Object.values(settings)
    .filter((s) => s.featured && s.enabled !== false)
    .sort((a, b) => (a.sort ?? 999) - (b.sort ?? 999))
    .map((s) => live.models.find((m) => m.id === s.model_id))
    .filter(Boolean);
  const seen = new Set(picked.map((m) => m.id));
  for (const m of getFeaturedModels(limit + 6)) {
    if (picked.length >= limit) break;
    if (!seen.has(m.id) && settings[m.id]?.enabled !== false) {
      picked.push(live.models.find((x) => x.id === m.id && x.category === m.category) || m);
      seen.add(m.id);
    }
  }
  return picked.slice(0, limit);
}
