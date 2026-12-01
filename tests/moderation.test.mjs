import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRules, collectText, isRelaxedEndpoint } from '../lib/moderation.js';

test('relaxed-moderation models and styles are refused', () => {
  assert.equal(isRelaxedEndpoint('seedance-2-spicy-text-to-video'), true);
  assert.ok(checkRules('wan3.0-spicy-text-to-video', { prompt: 'a sunset' }));
  assert.ok(checkRules('grok-imagine', { prompt: 'a sunset', mode: 'spicy' }));
  assert.equal(checkRules('grok-imagine', { prompt: 'a sunset', mode: 'fun' }), null);
});

test('ordinary prompts pass', () => {
  assert.equal(checkRules('nano-banana', { prompt: 'Product photo of a red sneaker on white background' }), null);
  assert.equal(checkRules('nano-banana', { prompt: 'Kids playing football in a park, comic strip style' }), null);
  assert.equal(checkRules('kling', { prompt: 'Teenager skateboarding at sunset' }), null);
});

test('adult content is refused', () => {
  assert.ok(checkRules('nano-banana', { prompt: 'a naked woman on a beach' }));
  assert.ok(checkRules('nano-banana', { prompt: 'NSFW art' }));
});

test('sexualized minors are refused', () => {
  assert.ok(checkRules('nano-banana', { prompt: 'sexy teen girl' }));
});

test('urls and data are not treated as prompt text', () => {
  assert.deepEqual(collectText({ prompt: 'hi', image_url: 'https://x.com/nude.png', list: ['ok'] }), ['hi', 'ok']);
});
