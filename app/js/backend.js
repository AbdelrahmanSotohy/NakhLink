/* NakhLink — backend layer
 *
 * One interface, two adapters:
 *   • cloud — when the app runs as a Claude artifact link: real accounts (the
 *     viewer's Claude sign-in), a shared realtime database for the Market and
 *     the Vision dataset, photo uploads, and real AI image analysis.
 *   • local — when opened from GitHub Pages or as a file: everything is saved
 *     in this browser and Vision results are simulated.
 * Screens only call NL.backend / NL.market / NL.vision, so a self-hosted
 * backend (see backend/README.md) can be added as a third adapter later.
 *
 * Shared database layout (cloud):
 *   sellers/<userId>        { farm, place, listings: [...] }    everyone reads, each writes own
 *   requests/<userId>       { items: [{ id, listing, seller, qty, date }] }
 *   orderStatus/<userId>    { statuses: { <requestId>: "Confirmed" | "Delivered" } }
 *   dataset/<userId>        { items: [{ id, url, assetId, mode, label, date }] }
 *   data/users/<userId>/profile | progress   private to each person
 */
(function () {
  const NL = window.NL;
  const S = NL.store;

  const B = (NL.backend = {
    mode: 'local',       // 'local' | 'cloud'
    status: 'local',     // 'connecting' | 'cloud' | 'local' | 'offline-cloud'
    me: null,            // { id, name }
    canWrite: true,
    canUpload: false,
    aiVision: false,
    cache: { sellers: {}, requests: {}, orderStatus: {}, dataset: {}, profile: null, progress: null },
  });

  let db = null, user = null, assets = null, sample = null;
  const rerender = () => { if (NL.render) NL.render(); };
  const uid = () => (B.me && B.me.id) || 'local';

  /* ---------------- init ---------------- */
  B.init = async function () {
    if (!window.claude || typeof window.claude.use !== 'function') { B.status = 'local'; return; }
    B.status = 'connecting'; rerender();
    const timeout = new Promise((r) => setTimeout(() => r(null), 12000));
    try {
      db = await Promise.race([window.claude.use('db'), timeout]);
      user = await Promise.race([window.claude.use('user'), timeout]);
    } catch (e) { db = null; }
    if (!db || !user) { B.status = 'local'; rerender(); return; }
    const id = await user.id();
    if (!id) { B.status = 'local'; rerender(); return; }
    let name = '';
    try { const me = await user.me(); name = (me && me.name) || ''; } catch (e) {}
    B.me = { id, name };
    B.mode = 'cloud'; B.status = 'cloud';
    try { const w = await user.can('data.write'); B.canWrite = w !== false; } catch (e) {}
    try { assets = await window.claude.use('assets'); B.canUpload = !!assets; } catch (e) {}
    try {
      sample = await window.claude.use('sample');
      if (sample) { const lim = await sample.limits(); B.aiVision = !!(lim && lim.images); }
    } catch (e) { sample = null; }
    subscribe();
    rerender();
  };

  function subscribe() {
    const watch = (coll, key) => db.collection(coll).onSnapshot((snap) => {
      const out = {};
      snap.docs.forEach((d) => { if (d.exists) out[d.id] = d.data(); });
      B.cache[key] = out;
      rerender();
    }, () => {});
    watch('sellers', 'sellers');
    watch('requests', 'requests');
    watch('orderStatus', 'orderStatus');
    watch('dataset', 'dataset');
    const priv = 'data/users/' + B.me.id;
    db.doc(priv + '/profile').onSnapshot((s) => { B.cache.profile = s.exists ? s.data() : {}; rerender(); }, () => {});
    db.doc(priv + '/progress').onSnapshot((s) => { B.cache.progress = s.exists ? s.data() : {}; rerender(); }, () => {});
  }

  async function write(path, data) {
    try { await db.doc(path).set(data); return true; }
    catch (e) {
      if (e && e.code === 'invalid_argument') { B.canWrite = false; NL.toast(NL.t('You have view-only access to shared data.'), 'warning'); }
      else if (e && e.code === 'quota_exceeded') NL.toast(NL.t('Storage is full. Remove old items and try again.'), 'warning');
      else NL.toast(NL.t('Could not save. Check your connection and try again.'), 'warning');
      return false;
    }
  }

  /* ---------------- people ---------------- */
  const names = {};
  B.nameOf = (id) => {
    if (names[id] !== undefined) return names[id];
    names[id] = '';
    if (user && user.profiles) user.profiles([id]).then((ps) => { names[id] = (ps && ps[id] && ps[id].name) || ''; rerender(); }).catch(() => {});
    return '';
  };

  /* ---------------- profile & progress ---------------- */
  B.profile = () => (B.mode === 'cloud' ? B.cache.profile || {} : S.get('profile', {}));
  B.setProfile = async (p) => {
    if (B.mode === 'cloud') { B.cache.profile = p; return write('data/users/' + uid() + '/profile', p); }
    S.set('profile', p); return true;
  };
  B.progress = () => (B.mode === 'cloud' ? (B.cache.progress && B.cache.progress.courses) || {} : S.get('progress', {}));
  B.setProgress = async (p) => {
    if (B.mode === 'cloud') { B.cache.progress = { courses: p }; return write('data/users/' + uid() + '/progress', { courses: p }); }
    S.set('progress', p); return true;
  };

  /* ---------------- photos ---------------- */
  // Shrink a photo before saving it (keeps uploads small on farm connections)
  B.shrink = (file, max = 900) => new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => resolve({ blob: b, dataUrl: c.toDataURL('image/jpeg', 0.82) }), 'image/jpeg', 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
    img.src = url;
  });
  B.uploadPhoto = async (blob, dataUrl) => {
    if (B.mode === 'cloud' && assets) {
      try { const a = await assets.upload(blob); return { url: a.url || '/_blob/' + a.id, assetId: a.id }; }
      catch (e) { NL.toast(NL.t('Photo upload failed: {msg}', { msg: (e && e.message) || '' }), 'warning'); return null; }
    }
    return { url: dataUrl };
  };
  B.safeUrl = (u) => (typeof u === 'string' && (/^https:\/\//.test(u) || /^\/_blob\//.test(u) || /^data:image\/(jpeg|png|webp);base64,/.test(u)) ? u : '');

  /* ---------------- market ---------------- */
  const M = (NL.market = {});
  const asListing = (sellerId, doc, l) => Object.assign({}, l, {
    uid: sellerId + ':' + l.id, sellerId, farm: doc.farm || l.farm || NL.t('Farm'), place: doc.place || l.place || '',
    mine: sellerId === uid(), demo: /^demo-/.test(sellerId),
  });

  M.listings = () => {
    if (B.mode === 'cloud') {
      const out = [];
      Object.entries(B.cache.sellers).forEach(([sid, doc]) => (doc.listings || []).forEach((l) => out.push(asListing(sid, doc, l))));
      return out.sort((a, b) => (b.date || 0) - (a.date || 0));
    }
    const out = NL.seedSellers.flatMap((s) => s.listings.map((l) => asListing(s.id, s, l)));
    const mine = S.get('myListings', null) || NL.seedMine;
    return mine.map((l) => asListing('local', { farm: (B.profile().farm || NL.config.farm.name), place: 'Liwa' }, l)).concat(out);
  };
  M.mine = () => M.listings().filter((l) => l.mine);
  M.find = (u) => M.listings().find((l) => l.uid === u);

  M.addListing = async (l) => {
    const item = Object.assign({ id: 'L' + Date.now().toString(36), date: Date.now(), views: 0 }, l);
    if (B.mode === 'cloud') {
      const cur = B.cache.sellers[uid()] || {};
      const p = B.profile();
      const doc = { farm: p.farm || cur.farm || NL.t('My farm'), place: p.place || cur.place || 'Al Dhafra', listings: [item].concat(cur.listings || []) };
      return write('sellers/' + uid(), doc);
    }
    const mine = (S.get('myListings', null) || NL.seedMine).slice();
    mine.unshift(item); S.set('myListings', mine); return true;
  };
  M.removeListing = async (u) => {
    const id = u.split(':').pop();
    if (B.mode === 'cloud') {
      const cur = B.cache.sellers[uid()] || {};
      return write('sellers/' + uid(), Object.assign({}, cur, { listings: (cur.listings || []).filter((l) => l.id !== id) }));
    }
    S.set('myListings', (S.get('myListings', null) || NL.seedMine).filter((l) => l.id !== id)); return true;
  };

  // Order requests sent by me
  M.requests = () => {
    if (B.mode === 'cloud') {
      const items = ((B.cache.requests[uid()] || {}).items) || [];
      return items.map((r) => Object.assign({}, r, { status: (((B.cache.orderStatus[r.seller] || {}).statuses) || {})[r.id] || 'Sent' }));
    }
    return S.get('requests', []);
  };
  M.requestOrder = async (listing, qty) => {
    const r = { id: 'RQ' + Date.now().toString(36).toUpperCase(), listing: listing.uid, seller: listing.sellerId, qty, date: Date.now() };
    if (B.mode === 'cloud') {
      const cur = ((B.cache.requests[uid()] || {}).items) || [];
      return write('requests/' + uid(), { items: [r].concat(cur).slice(0, 200) });
    }
    S.set('requests', [Object.assign({ status: 'Sent' }, r)].concat(S.get('requests', []))); return true;
  };

  // Orders other people sent for my listings
  M.orders = () => {
    if (B.mode === 'cloud') {
      const mineStatus = ((B.cache.orderStatus[uid()] || {}).statuses) || {};
      const out = [];
      Object.entries(B.cache.requests).forEach(([buyer, doc]) => (doc.items || []).forEach((r) => {
        if (r.seller === uid()) out.push(Object.assign({}, r, { buyer, status: mineStatus[r.id] || 'New' }));
      }));
      return out.sort((a, b) => b.date - a.date);
    }
    return S.get('orders', NL.seedOrders);
  };
  M.setOrderStatus = async (id, status) => {
    if (B.mode === 'cloud') {
      const cur = ((B.cache.orderStatus[uid()] || {}).statuses) || {};
      return write('orderStatus/' + uid(), { statuses: Object.assign({}, cur, { [id]: status }) });
    }
    S.set('orders', M.orders().map((o) => (o.id === id ? Object.assign({}, o, { status }) : o))); return true;
  };

  /* ---------------- Vision dataset ---------------- */
  NL.dataset = {
    mine: () => (B.mode === 'cloud' ? ((B.cache.dataset[uid()] || {}).items) || [] : S.get('dataset', [])),
    all: () => (B.mode === 'cloud' ? Object.values(B.cache.dataset).flatMap((d) => d.items || []) : S.get('dataset', [])),
    async add(entry) {
      const item = Object.assign({ id: 'D' + Date.now().toString(36), date: Date.now() }, entry);
      if (B.mode === 'cloud') {
        const cur = NL.dataset.mine();
        return write('dataset/' + uid(), { items: [item].concat(cur).slice(0, 400) });
      }
      // Local: keep metadata only (photos would overflow browser storage)
      S.set('dataset', [Object.assign({}, item, { url: '' })].concat(S.get('dataset', [])).slice(0, 400));
      return true;
    },
  };

  /* ---------------- Vision analysis ---------------- */
  function dataUrlToBlob(u) {
    const [head, b64] = u.split(',');
    const mime = (head.match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
    if (!/base64/.test(head)) return new Blob([decodeURIComponent(b64)], { type: mime });
    const bin = atob(b64); const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  async function toPngBlob(u) {
    // SVG sample images are rasterised so the AI receives a normal photo format
    if (!/^data:image\/svg/.test(u)) return dataUrlToBlob(u);
    const img = new Image();
    await new Promise((r, j) => { img.onload = r; img.onerror = j; img.src = u; });
    const c = document.createElement('canvas'); c.width = 800; c.height = 600;
    c.getContext('2d').drawImage(img, 0, 0, 800, 600);
    return new Promise((r) => c.toBlob(r, 'image/png'));
  }

  const PROMPT = {
    health: (lang) => `You are an agricultural assistant for date palm farmers in Al Dhafra, UAE.
Look at the photo. If it does not show a date palm (or part of one), say so.
Assess visible palm health only from what you can see; do not invent details.
Reply with JSON only, no other text:
{"isPalm": true|false, "label": short assessment title, "tone": "good"|"warn"|"bad",
 "summary": one sentence, "signs": [up to 4 visible observations], "actions": [2-4 practical next steps],
 "confidence": integer 0-100}
Consider: frond colour, drooping central fronds, holes or oozing fluid on the trunk (possible red palm weevil),
leaf spots, dryness, nutrient deficiency signs. Always advise confirming serious problems with an expert or the
local agriculture authority (ADAFSA in Abu Dhabi). Write all text values in ${lang}.`,
    variety: (lang, list) => `You are an expert in UAE date varieties. Look at the photo of dates.
If the photo does not show dates, say so. Choose the most likely variety from this list: ${list.join(', ')}, or "Unknown".
Reply with JSON only, no other text:
{"isDates": true|false, "variety": name from the list or "Unknown", "confidence": integer 0-100,
 "alternatives": [{"name": variety, "conf": integer}] (up to 2), "stage": "Khalal"|"Rutab"|"Tamr"|"Unknown",
 "notes": one short sentence on the visible features you used}
Write "notes" in ${lang}; keep variety names in English.`,
  };

  function parseJSON(text) {
    const m = String(text || '').match(/\{[\s\S]*\}/);
    if (!m) throw new Error('no json');
    return JSON.parse(m[0]);
  }
  const str = (v, max = 200) => String(v == null ? '' : v).slice(0, max);
  const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n).map((x) => str(x)) : []);

  NL.vision.analyzeReal = async function (dataUrl, mode) {
    const lang = NL.lang() === 'ar' ? 'Arabic' : 'English';
    const blob = await toPngBlob(dataUrl);
    const input = mode === 'variety' ? PROMPT.variety(lang, NL.varieties) : PROMPT.health(lang);
    const res = await sample(input, { images: [blob], modelTier: 'default' });
    const j = parseJSON(res.text);
    if (mode === 'variety') {
      return { mode, real: true, isDates: j.isDates !== false, variety: str(j.variety, 40) || 'Unknown',
        confidence: Math.max(0, Math.min(100, parseInt(j.confidence, 10) || 0)),
        alternatives: (Array.isArray(j.alternatives) ? j.alternatives : []).slice(0, 2).map((a) => ({ name: str(a && a.name, 40), conf: Math.max(0, Math.min(100, parseInt(a && a.conf, 10) || 0)) })),
        stage: str(j.stage, 20), notes: str(j.notes, 300) };
    }
    const tone = ['good', 'warn', 'bad'].includes(j.tone) ? j.tone : 'warn';
    return { mode, real: true, isPalm: j.isPalm !== false, label: str(j.label, 80), tone, summary: str(j.summary, 300),
      signs: arr(j.signs, 4), actions: arr(j.actions, 4), confidence: Math.max(0, Math.min(100, parseInt(j.confidence, 10) || 0)) };
  };

  // Picks real AI when available, simulated otherwise
  NL.vision.run = async function (dataUrl, mode) {
    if (B.aiVision && sample) {
      try { return await NL.vision.analyzeReal(dataUrl, mode); }
      catch (e) {
        if (e && e.code === 'not_granted') B.aiVision = false;
        NL.toast(NL.t('AI analysis unavailable right now, showing a simulated result.'), 'warning');
      }
    }
    const r = await NL.vision.analyze(dataUrl, mode);
    r.simulated = true;
    return r;
  };
})();
