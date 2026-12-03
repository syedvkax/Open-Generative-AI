import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { LANGS, langFromAcceptLanguage, resolveLang, getTranslator, dirFor, isSupportedLang } from '../lib/i18n/site.js';

const LOCALES = path.resolve('lib/i18n/locales');

test('offers the same 20 languages as the benchmark site', () => {
  assert.equal(LANGS.length, 20);
  for (const l of LANGS) assert.ok(fs.existsSync(path.join(LOCALES, `${l.code}.js`)), l.code);
});

test('every language has every key with the same placeholders', async () => {
  const en = (await import('../lib/i18n/locales/en.js')).default;
  for (const l of LANGS) {
    const dict = (await import(`../lib/i18n/locales/${l.code}.js`)).default;
    for (const [key, text] of Object.entries(en)) {
      assert.ok(typeof dict[key] === 'string' && dict[key].length > 0, `${l.code} missing ${key}`);
      const want = (text.match(/\{\w+\}/g) || []).sort().join();
      const got = (dict[key].match(/\{\w+\}/g) || []).sort().join();
      assert.equal(got, want, `${l.code} placeholders in ${key}`);
    }
  }
});

test('picks language from cookie, then browser, then English', () => {
  assert.equal(resolveLang({ cookie: 'fr', acceptLanguage: 'de' }), 'fr');
  assert.equal(resolveLang({ cookie: 'xx', acceptLanguage: 'pt-BR,pt;q=0.9' }), 'pt');
  assert.equal(langFromAcceptLanguage('zh-CN,zh;q=0.9,en;q=0.8'), 'zh');
  assert.equal(langFromAcceptLanguage('kk,xx;q=0.5'), 'en');
  assert.equal(langFromAcceptLanguage('en;q=0.2,ar;q=0.9'), 'ar');
  assert.equal(langFromAcceptLanguage(''), 'en');
  assert.equal(isSupportedLang('__proto__'), false);
});

test('Arabic and Farsi are right-to-left', () => {
  assert.equal(dirFor('ar'), 'rtl');
  assert.equal(dirFor('fa'), 'rtl');
  assert.equal(dirFor('ja'), 'ltr');
});

test('translator fills placeholders and falls back to the key', () => {
  const t = getTranslator('es');
  assert.equal(t('pricing.credits', { n: 400 }), '400 créditos al mes');
  assert.equal(t('no.such.key'), 'no.such.key');
});
