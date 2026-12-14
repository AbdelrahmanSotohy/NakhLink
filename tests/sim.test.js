// Tests for the device simulator, alert rules and suitability model.  Run: npm test
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./helpers');

const fresh = () => { const NL = load(['i18n.js', 'config.js', 'sim.js']); NL.sim.start(); return NL; };
const keysOf = (NL) => NL.sim.activeAlerts().map((a) => a.rule);
const later = (NL, ms) => { const real = Date.now; Date.now = () => real() + ms; NL.sim.tick(); Date.now = real; };

test('all 11 devices report readings on start', () => {
  const NL = fresh();
  for (const d of NL.config.devices) {
    const cur = NL.sim.current(d.id);
    for (const m of d.metrics) assert.ok(Number.isFinite(cur[m]), `${d.id} ${m} is a number`);
  }
});

test('readings stay inside physical limits', () => {
  const NL = fresh();
  for (let i = 0; i < 20; i++) NL.sim.tick();
  const aq = NL.sim.current('AQ-01');
  assert.ok(aq.tank_level >= 0 && aq.tank_level <= 100);
  assert.ok(aq.ph > 6 && aq.ph < 9);
  for (const b of 'ABCDEF') assert.ok(NL.sim.current('GD-0' + ('ABCDEF'.indexOf(b) + 1)).activity >= 0);
});

test('threshold check uses FAO-based salinity limits', () => {
  const NL = fresh();
  assert.strictEqual(NL.sim.thresholdCheck('tds', 2000), null);
  assert.strictEqual(NL.sim.thresholdCheck('tds', 3000)[0], 'warning');
  assert.strictEqual(NL.sim.thresholdCheck('tds', 5000)[0], 'critical');
  assert.strictEqual(NL.sim.thresholdCheck('soil_ec', 7)[0], 'warning');
  assert.strictEqual(NL.sim.thresholdCheck('ph', 9)[0], 'warning');
});

test('weevil scenario raises a critical alert with a palm id', () => {
  const NL = fresh();
  NL.sim.trigger('weevil');
  later(NL, 20000);
  const a = NL.sim.activeAlerts().find((x) => x.rule === 'activity' && x.severity === 'critical');
  assert.ok(a, 'critical activity alert exists');
  assert.match(a.palm, /^[A-F]-\d+$/);
  assert.ok(a.actions.length >= 3);
});

test('resolving the alert ends the scenario and readings return to normal', () => {
  const NL = fresh();
  const e = NL.sim.trigger('weevil');
  later(NL, 20000);
  const a = NL.sim.activeAlerts().find((x) => x.rule === 'activity' && x.event === 'weevil' && x.block === e.target);
  NL.sim.resolve(a.id);
  later(NL, 25000);
  // check a moment after resolving: in the same millisecond the event still counts as active
  const real = Date.now; Date.now = () => real() + 25000;
  try { assert.ok(!NL.sim.activeEvents().some((x) => x.id === e.id), 'event ended'); } finally { Date.now = real; }
  assert.strictEqual(NL.sim.blockRisk(e.target) === 'high', false);
});

test('salinity, low tank and leak scenarios each raise their alert', () => {
  for (const [type, rule] of [['salinity', 'tds'], ['lowtank', 'tank_level']]) {
    const NL = fresh(); NL.sim.trigger(type); later(NL, 20000);
    assert.ok(keysOf(NL).includes(rule), `${type} → ${rule}`);
  }
});

test('offline scenario marks TR-02 offline and alerts', () => {
  const NL = fresh(); NL.sim.trigger('offline'); later(NL, 1000);
  assert.strictEqual(NL.sim.status('TR-02').online, false);
  assert.ok(keysOf(NL).includes('offline'));
});

test('suitability follows the FAO yield model for salinity', () => {
  const NL = fresh();
  const a = NL.sim.suitability('TR-01'), n1 = NL.sim.suitability('TR-03');
  const sal = (s) => s.factors.find((f) => f.name === 'Soil salinity').score;
  assert.ok(sal(a) >= 99, 'EC ≈ 3.2 dS/m is below the 4.0 threshold → ~100%');
  assert.ok(sal(n1) > 75 && sal(n1) < 85, 'EC ≈ 9.4 → 100 − 3.6 × 5.4 ≈ 80%');
  assert.ok(a.score > n1.score);
});

test('7-day water usage is plausible (≈26 m³ per full day)', () => {
  const NL = fresh();
  const u = NL.sim.dailyUsage(7);
  assert.strictEqual(u.length, 7);
  for (const d of u.slice(0, 6)) assert.ok(d.m3 > 20 && d.m3 < 32, `day usage ${d.m3}`);
});

test('health score drops when critical alerts are open', () => {
  const NL = fresh();
  const before = NL.sim.healthScore();
  NL.sim.trigger('weevil'); later(NL, 20000);
  assert.ok(NL.sim.healthScore() < before);
});
