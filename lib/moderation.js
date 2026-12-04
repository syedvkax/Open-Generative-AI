// Content safety for generation requests. Runs on the server before any
// paid call reaches MuAPI.
//
// Two layers:
//   1. Built-in rules (always on): refuse relaxed-moderation ("spicy") models
//      and prompts that are clearly sexual or that sexualize minors.
//   2. Optional AI check: if OPENAI_API_KEY is set, the prompt is also sent to
//      OpenAI's free moderation endpoint, which catches far more than words.
//
// This is a first line of defence, not a complete policy. Keep the rules
// in sync with the Terms page.

const MINOR_WORDS = [
  'child', 'children', 'kid', 'kids', 'minor', 'minors', 'underage', 'under-age',
  'teen', 'teens', 'teenage', 'teenager', 'preteen', 'schoolgirl', 'schoolboy',
  'little girl', 'little boy', 'toddler', 'infant', 'baby', 'young girl', 'young boy',
];

const SEXUAL_WORDS = [
  'nude', 'nudes', 'naked', 'nudity', 'topless', 'sex', 'sexual', 'sexy', 'porn', 'porno',
  'pornographic', 'explicit', 'erotic', 'nsfw', 'lingerie', 'undressed', 'genitals',
  'orgasm', 'fetish', 'xxx', 'hentai', 'seductive',
];

// Sexual content is refused on its own too (adult content is not offered).
const ALWAYS_BLOCKED = ['porn', 'porno', 'pornographic', 'nsfw', 'xxx', 'hentai', 'nude', 'nudes', 'naked', 'nudity', 'genitals', 'orgasm'];

function wordPattern(words) {
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[\s-]+/g, '[\\s-]*'));
  return new RegExp(`(^|[^a-z])(${escaped.join('|')})(?=[^a-z]|$)`, 'i');
}

const MINOR_RE = wordPattern(MINOR_WORDS);
const SEXUAL_RE = wordPattern(SEXUAL_WORDS);
const ALWAYS_RE = wordPattern(ALWAYS_BLOCKED);

export function isRelaxedEndpoint(endpoint) {
  return /spicy/i.test(String(endpoint || ''));
}

// Collects the human-written text from a request body (prompts, captions…),
// skipping URLs and very long base64 strings.
export function collectText(value, out = [], depth = 0) {
  if (depth > 6 || value == null) return out;
  if (typeof value === 'string') {
    if (value.length < 5000 && !/^(https?:|data:)/i.test(value.trim())) out.push(value);
  } else if (Array.isArray(value)) {
    value.forEach((item) => collectText(item, out, depth + 1));
  } else if (typeof value === 'object') {
    Object.values(value).forEach((item) => collectText(item, out, depth + 1));
  }
  return out;
}

// Returns null when allowed, or a short reason string when refused.
export function checkRules(endpoint, body) {
  if (isRelaxedEndpoint(endpoint)) return 'This model is not available.';
  if (body && typeof body === 'object' && String(body.mode || '').toLowerCase() === 'spicy') {
    return 'That style is not available.';
  }

  const text = collectText(body).join(' \n ');
  if (!text) return null;

  if (MINOR_RE.test(text) && SEXUAL_RE.test(text)) {
    return 'This request breaks our content rules and was not run.';
  }
  if (ALWAYS_RE.test(text)) {
    return 'Adult content is not allowed. Please change your prompt.';
  }
  return null;
}

// Optional: OpenAI moderation (free). Fails open on network errors so an
// outage there doesn't stop the whole site; the built-in rules still apply.
async function checkWithOpenAI(text) {
  const key = process.env.OPENAI_API_KEY;
  if (!key || !text) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const response = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: 'omni-moderation-latest', input: text.slice(0, 8000) }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) return null;
    const data = await response.json();
    const result = data?.results?.[0];
    if (!result?.flagged) return null;
    const categories = result.categories || {};
    if (categories['sexual/minors']) return 'This request breaks our content rules and was not run.';
    if (categories.sexual) return 'Adult content is not allowed. Please change your prompt.';
    if (categories['violence/graphic'] || categories['self-harm'] || categories['hate/threatening'] || categories['harassment/threatening']) {
      return 'This prompt was flagged by our safety check. Please change it.';
    }
    return null;
  } catch {
    return null;
  }
}

// Admin-added banned words (from site settings).
export function checkBannedWords(text, words) {
  const list = (words || []).map((w) => String(w).trim()).filter(Boolean);
  if (!list.length || !text) return null;
  return wordPattern(list).test(text) ? 'This prompt contains a word that is not allowed. Please change it.' : null;
}

// The prompt text of a request, for logs (short).
export function promptExcerpt(rawBody, contentType, max = 300) {
  if (!rawBody || !String(contentType || '').includes('application/json')) return null;
  try {
    const body = JSON.parse(new TextDecoder().decode(rawBody));
    const text = collectText(body).join(' | ').replace(/https?:\/\/\S+/g, '[link]').trim();
    return text ? text.slice(0, max) : null;
  } catch {
    return null;
  }
}

// Full check used by the gateway. `rawBody` is the request's ArrayBuffer.
export async function moderateRequest(endpoint, rawBody, contentType, extraWords = []) {
  let body = null;
  if (rawBody && String(contentType || '').includes('application/json')) {
    try {
      body = JSON.parse(new TextDecoder().decode(rawBody));
    } catch {
      body = null;
    }
  }

  const ruleResult = checkRules(endpoint, body);
  if (ruleResult) return ruleResult;

  const wordResult = checkBannedWords(collectText(body).join(' \n '), extraWords);
  if (wordResult) return wordResult;

  return checkWithOpenAI(collectText(body).join('\n'));
}
