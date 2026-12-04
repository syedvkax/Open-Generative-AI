import test from 'node:test';
import assert from 'node:assert/strict';
import { splitLangPath, localizedPath, isLocalizablePath, preferredLang, isBot } from '../lib/i18n/routing.js';
import { checkBannedWords, promptExcerpt } from '../lib/moderation.js';

test('language prefixes only apply to public marketing pages', () => {
  assert.deepEqual(splitLangPath('/es/pricing'), { lang: 'es', rest: '/pricing' });
  assert.deepEqual(splitLangPath('/ar'), { lang: 'ar', rest: '/' });
  assert.deepEqual(splitLangPath('/de/models/flux-dev'), { lang: 'de', rest: '/models/flux-dev' });
  assert.equal(splitLangPath('/es/studio'), null);
  assert.equal(splitLangPath('/en/pricing'), null); // English has no prefix
  assert.equal(splitLangPath('/xx/pricing'), null);
  assert.equal(isLocalizablePath('/admin'), false);
  assert.equal(isLocalizablePath('/explore?q=x'), true);
});

test('localizedPath builds addresses and leaves others alone', () => {
  assert.equal(localizedPath('es', '/'), '/es');
  assert.equal(localizedPath('fr', '/pricing?plan=pro'), '/fr/pricing?plan=pro');
  assert.equal(localizedPath('en', '/pricing'), '/pricing');
  assert.equal(localizedPath('es', '/account'), '/account');
  assert.equal(localizedPath('zz', '/pricing'), '/pricing');
});

test('preferredLang reads Accept-Language with weights', () => {
  assert.equal(preferredLang('es-ES,es;q=0.9,en;q=0.8'), 'es');
  assert.equal(preferredLang('pt-BR'), 'pt');
  assert.equal(preferredLang('xx, de;q=0.5'), 'de');
  assert.equal(preferredLang('en-US,fr;q=0.9'), 'en');
  assert.equal(preferredLang(''), 'en');
  assert.equal(preferredLang('ja;q=0.2,ko;q=0.7'), 'ko');
});

test('search engines are never redirected', () => {
  assert.equal(isBot('Mozilla/5.0 (compatible; Googlebot/2.1)'), true);
  assert.equal(isBot('Mozilla/5.0 (compatible; bingbot/2.0)'), true);
  assert.equal(isBot('Mozilla/5.0 (Windows NT 10.0) Chrome/130'), false);
});

test('admin banned words match whole words only', () => {
  assert.ok(checkBannedWords('a photo of acme logo', ['acme']));
  assert.equal(checkBannedWords('a photo of acmecorp', ['acme']), null);
  assert.equal(checkBannedWords('anything', []), null);
  assert.ok(checkBannedWords('ACME shoes', ['acme']));
});

test('promptExcerpt keeps prompt text and hides links', () => {
  const body = new TextEncoder().encode(JSON.stringify({ prompt: 'a red car', image_url: 'https://x.com/a.png' }));
  const out = promptExcerpt(body, 'application/json');
  assert.ok(out.includes('a red car'));
  assert.ok(!out.includes('https://'));
  assert.equal(promptExcerpt(body, 'multipart/form-data'), null);
});
