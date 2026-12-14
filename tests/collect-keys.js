// Lists every English text key the app can show, for checking translations.
// Usage: node tests/collect-keys.js  (prints JSON array)
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..', 'app', 'js');
const keys = new Set();
const lit = /(?:\bt|NL\.t|\bM)\(\s*'((?:[^'\\]|\\.)*)'/g;
for (const f of fs.readdirSync(dir)) {
  if (f === 'lang-ar.js') continue;
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  let m; while ((m = lit.exec(src))) keys.add(m[1].replace(/\\'/g, "'"));
}
// Data-driven keys
const ctx = { window: {}, localStorage: { getItem: () => null, setItem() {} }, document: { documentElement: {} }, console };
ctx.window.localStorage = ctx.localStorage; vm.createContext(ctx);
for (const f of ['i18n.js', 'config.js', 'sim.js', 'data.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx);
const NL = ctx.window.NL, C = NL.config;
Object.values(C.metrics).forEach((m) => keys.add(m.label));
Object.values(C.deviceTypes).forEach((d) => keys.add(d.focus));
C.devices.forEach((d) => { keys.add(d.name); keys.add(d.location); });
[C.farm.name, C.farm.region, C.thresholdsNote].forEach((k) => keys.add(k));
Object.values(NL.sim.scenarios).forEach((s) => { keys.add(s.label); keys.add(s.desc); });
NL.academy.forEach((c) => { keys.add(c.category); keys.add(c.level); });
NL.seedSellers.forEach((s) => { keys.add(s.farm); keys.add(s.place); s.listings.forEach((l) => { keys.add(l.grade); keys.add(l.stage); keys.add(l.desc); }); });
NL.seedOrders.forEach((o) => keys.add(o.buyer));
NL.priceGuide.forEach((g) => keys.add(g.note));
const src = fs.readFileSync(path.join(dir, 'sim.js'), 'utf8');
const textBlock = src.slice(src.indexOf('const TEXT'), src.indexOf('function thresholdCheck'));
let m; const q = /'((?:[^'\\]|\\.)+)'/g;
while ((m = q.exec(textBlock))) if (!/^(lowtank|salinity|weevil|offline|clog|leak)$/.test(m[1])) keys.add(m[1]);
const dataSrc = fs.readFileSync(path.join(dir, 'data.js'), 'utf8');
const hb = dataSrc.slice(dataSrc.indexOf('const HEALTH'), dataSrc.indexOf('NL.vision = {'));
while ((m = q.exec(hb))) if (!/^(good|warn|bad)$/.test(m[1])) keys.add(m[1]);
['Critical', 'Warning', 'Info', 'Normal', 'Highly suitable', 'Suitable with preparation', 'Not recommended yet',
 'Soil salinity', 'Water access', 'Soil temperature', 'Drainage (sandy soil)', 'Home', 'Farm', 'Vision', 'Academy', 'Market',
 'My farm', 'Alerts', 'Settings', 'Course', 'Lesson', 'Open', 'Resolved', 'All', 'Browse', 'Sell', 'Orders', 'Sent', 'New', 'Confirmed', 'Delivered',
 'Premium', 'Grade A', 'Standard', 'Fresh', 'Tamr', 'Rutab', 'Khalal', 'Unknown', 'Getting started', 'Water', 'Protection', 'Planting', 'Harvest',
 'Liwa', 'Madinat Zayed', 'Ghayathi', 'Mirfa', 'Ruwais', 'Sila', 'Delma', 'High', 'Medium', 'Low', 'Nutrient deficiency',
 'Pest damage (possible red palm weevil)', 'Leaf spot / fungal disease', 'Water stress', 'Other', 'Dates',
 'Critical alerts', 'Weevil detections, leaks, empty tank', 'Warnings', 'Water quality, uneven irrigation, offline devices', 'Daily summary', 'One message each evening'].forEach((k) => keys.add(k));
keys.delete(''); keys.delete('English text with {vars}');
const out = [...keys].filter((k) => !/^[A-Z]{2}-\d\d$/.test(k)).sort();
if (require.main === module) console.log(JSON.stringify(out, null, 1));
module.exports = out;
