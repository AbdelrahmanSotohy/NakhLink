// Every text the app can show must have an Arabic translation.  Run: npm test
const test = require('node:test');
const assert = require('node:assert');
const keys = require('./collect-keys');
const { load } = require('./helpers');

test('every app text has an Arabic translation', () => {
  const NL = load(['i18n.js', 'lang-ar.js']);
  const missing = keys.filter((k) => !NL.dict.ar[k]);
  assert.deepStrictEqual(missing, [], 'Missing Arabic for:\n' + missing.join('\n'));
});

test('translations keep the same {placeholders}', () => {
  const NL = load(['i18n.js', 'lang-ar.js']);
  const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
  const bad = Object.entries(NL.dict.ar).filter(([en, ar]) => ph(en) !== ph(ar)).map(([en]) => en);
  assert.deepStrictEqual(bad, []);
});

test('t() fills variables and falls back to English', () => {
  const NL = load(['i18n.js', 'lang-ar.js']);
  assert.strictEqual(NL.t('Block {b}', { b: 'C' }), 'Block C');
  NL.setLang('ar');
  assert.strictEqual(NL.t('Block {b}', { b: 'C' }), 'القطعة C');
  assert.strictEqual(NL.t('Some text that is not translated'), 'Some text that is not translated');
  assert.strictEqual(NL.tx({ k: 'Palm {palm}', v: { palm: 'B-12' } }), 'النخلة B-12');
});

test('every Academy lesson has Arabic text', () => {
  const NL = load(['i18n.js', 'config.js', 'sim.js', 'data.js']);
  for (const c of NL.academy) {
    assert.ok(c.ar && c.ar.title, c.id + ' title');
    for (const l of c.lessons) {
      assert.ok(l.ar_title, l.id + ' title');
      assert.strictEqual(l.ar.length, l.body.length, l.id + ' has the same number of paragraphs');
    }
  }
});
