// Market data and price guide checks.  Run: npm test
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./helpers');

test('every variety has a sourced price guide entry', () => {
  const NL = load(['i18n.js', 'config.js', 'sim.js', 'data.js']);
  for (const v of NL.varieties) {
    const g = NL.priceGuide.find((x) => x.variety === v);
    assert.ok(g, v);
    assert.ok(g.price > 5 && g.price < 100, v + ' price is realistic');
    assert.ok(g.source.length > 3, v + ' has a source');
  }
  for (const [, url] of NL.priceSources) assert.match(url, /^https:\/\//);
});

test('sample listings use prices within the guide range', () => {
  const NL = load(['i18n.js', 'config.js', 'sim.js', 'data.js']);
  for (const s of NL.seedSellers) for (const l of s.listings) {
    const [lo, hi] = NL.priceGuide.find((g) => g.variety === l.variety).range.split('–').map(Number);
    assert.ok(l.price >= lo && l.price <= hi, `${l.variety} AED ${l.price} within ${lo}–${hi}`);
  }
});
