import 'server-only';
import { MUAPI_BASE } from '@/lib/gateway/muapi';

// Server-side MuAPI calls made by admins (not billed to any user), used to
// generate website covers. Uses the same MUAPI_API_KEY as the gateway.

function key() {
  const k = process.env.MUAPI_API_KEY;
  if (!k) throw new Error('MUAPI_API_KEY is not set in Vercel yet.');
  return k;
}

// The smallest sensible request for a model: the prompt, a wide frame,
// the shortest duration and the lowest resolution, to keep cost down.
export function buildCoverPayload(model, prompt) {
  const inputs = model?.inputs || {};
  const payload = { prompt };
  const ar = inputs.aspect_ratio;
  if (ar?.enum) payload.aspect_ratio = ar.enum.includes('16:9') ? '16:9' : ar.enum[0];
  const duration = inputs.duration;
  if (duration) {
    if (Array.isArray(duration.enum) && duration.enum.length) payload.duration = [...duration.enum].sort((a, b) => Number(a) - Number(b))[0];
    else if (duration.minValue !== undefined) payload.duration = duration.minValue;
    else if (duration.default !== undefined) payload.duration = duration.default;
  }
  const resolution = inputs.resolution;
  if (resolution?.enum?.length) {
    const sorted = [...resolution.enum].sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10));
    payload.resolution = sorted.find((r) => /720/.test(r)) || sorted[0];
  }
  if (inputs.num_images) payload.num_images = 1;
  if (inputs.generate_audio) payload.generate_audio = false;
  return payload;
}

export async function estimateCoverCost(endpoint, payload) {
  try {
    const response = await fetch(`${MUAPI_BASE}/api/v1/models/${endpoint}/estimate-cost`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key() },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const data = await response.json();
    const cost = Number(data?.cost);
    return Number.isFinite(cost) ? cost : null;
  } catch {
    return null;
  }
}

export async function submitCoverJob(endpoint, payload) {
  const response = await fetch(`${MUAPI_BASE}/api/v1/${endpoint}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key() },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.detail || data?.error || `MuAPI said ${response.status}`);
  const requestId = data?.request_id || data?.id || data?.data?.request_id;
  const cost = Number(data?.cost?.amount_usd ?? response.headers.get('x-muapi-cost-usd'));
  const output = Array.isArray(data?.outputs) ? data.outputs[0] : null;
  return { requestId, costUsd: Number.isFinite(cost) ? cost : null, output, status: data?.status };
}

// { status: 'pending' | 'completed' | 'failed', output }
export async function checkCoverJob(requestId) {
  const response = await fetch(`${MUAPI_BASE}/api/v1/predictions/${encodeURIComponent(requestId)}/result`, {
    headers: { 'x-api-key': key() },
    cache: 'no-store',
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) return { status: 'pending' };
  const status = String(data.status || data?.data?.status || '').toLowerCase();
  const outputs = data.outputs || data?.data?.outputs || [];
  if (['completed', 'succeeded', 'success'].includes(status) && outputs[0]) return { status: 'completed', output: outputs[0] };
  if (['failed', 'error', 'cancelled'].includes(status)) return { status: 'failed', error: data.error || 'failed' };
  return { status: 'pending' };
}

// Prompts for covers: brand-safe, visual, varied by kind.
export const COVER_PROMPTS = {
  image: [
    'A cinematic product photo of a glass perfume bottle on wet black stone, soft violet and cyan rim light, water droplets, shallow depth of field, ultra detailed',
    'Portrait of a smiling young woman with freckles in golden hour light, soft film grain, natural skin texture, 85mm lens, editorial photography',
    'A cozy minimalist living room with large windows, morning sunlight, plants, warm wood, architectural photography',
    'Futuristic city at dusk with flying trams, neon reflections on wet streets, wide cinematic shot, highly detailed',
    'Gourmet burger with melting cheese on a dark slate board, steam, studio food photography, dramatic lighting',
    'A red sports car on a mountain road at sunrise, motion blur, automotive advertising photo',
  ],
  video: [
    'Slow cinematic dolly shot through a neon-lit rainy city street at night, reflections on wet asphalt, people with umbrellas',
    'A golden retriever running across a sunny meadow toward the camera, slow motion, shallow depth of field',
    'Aerial drone shot flying over turquoise ocean waves crashing on a white sand beach at sunrise',
    'Close-up of coffee being poured into a white cup in slow motion, steam rising, warm morning light',
    'A paper boat sailing down a small stream in a forest, soft sunlight through the trees, macro lens',
  ],
};

export function defaultCoverPrompt(kind, seed = 0) {
  const list = COVER_PROMPTS[kind] || COVER_PROMPTS.image;
  return list[Math.abs(seed) % list.length];
}
