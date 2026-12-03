import 'server-only';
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
