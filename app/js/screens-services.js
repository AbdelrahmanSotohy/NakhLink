/* NakhLink — digital services: Vision, Academy, Market, Settings */
(function () {
  const NL = window.NL;
  const C = NL.config;
  const B = () => NL.backend;
  const t = (k, v) => NL.t(k, v);
  const ic = (n, s, c) => NL.icon(n, s, c);
  Object.assign(NL.ui, {
    vision: { mode: 'health', img: null, result: null, busy: false, saved: false },
    marketTab: 'browse', marketFilter: 'All', marketQuery: '', academyCat: 'All',
  });

  /* ======================= VISION ======================= */
  function sampleImage(mode) {
    const seed = Math.floor(Math.random() * 1e6);
    const svg = mode === 'variety'
      ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><!--${seed}--><rect width="400" height="300" fill="#F3E3C3"/>
         ${Array.from({ length: 14 }, (_, i) => { const x = 60 + (i % 5) * 65 + (Math.floor(i / 5) % 2) * 30, y = 70 + Math.floor(i / 5) * 70; const hue = 18 + (seed % 20); return `<ellipse cx="${x}" cy="${y}" rx="30" ry="20" transform="rotate(${(i * 37) % 60 - 30} ${x} ${y})" fill="hsl(${hue},60%,${28 + (i % 3) * 6}%)"/><ellipse cx="${x - 8}" cy="${y - 7}" rx="10" ry="4" fill="#fff" opacity=".25"/>`; }).join('')}</svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><!--${seed}--><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE3F2"/><stop offset="1" stop-color="#F4E8CF"/></linearGradient></defs>
         <rect width="400" height="300" fill="url(#s)"/><rect y="250" width="400" height="50" fill="#D9B26A"/>
         <path d="M200 260 C 204 200, 206 150, 202 95" stroke="#6D4C41" stroke-width="16" fill="none" stroke-linecap="round"/>
         <g stroke="hsl(${100 + (seed % 30)},45%,${32 + (seed % 12)}%)" stroke-width="9" fill="none" stroke-linecap="round">
         <path d="M202 95 C 170 70, 120 70, 85 105"/><path d="M202 95 C 235 68, 285 70, 318 108"/><path d="M202 95 C 180 55, 150 35, 115 38"/>
         <path d="M202 95 C 222 52, 255 35, 290 40"/><path d="M202 95 C 200 60, 204 35, 210 15"/><path d="M202 95 C 160 98, 130 125, 115 150"/><path d="M202 95 C 245 98, 275 125, 290 150"/></g>
         <circle cx="192" cy="112" r="7" fill="#B9822E"/><circle cx="206" cy="115" r="7" fill="#B9822E"/><circle cx="199" cy="124" r="7" fill="#B9822E"/></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // Simulated results carry English keys (translate); real AI results are already in the chosen language
  const rx = (r, s) => NL.esc(r.translate ? t(s) : s);
  const HEALTH_LABELS = ['Healthy', 'Nutrient deficiency', 'Pest damage (possible red palm weevil)', 'Leaf spot / fungal disease', 'Water stress', 'Other'];

  function resultCard(r) {
    const badge = r.simulated ? NL.pill('sim', t('Simulated')) : NL.pill('info', t('AI analysis'));
    if (r.mode === 'variety') {
      if (r.isDates === false) return `<div class="card result-card tone-warn"><div class="card-head"><h3>${ic('sparkles', 18)} ${t('Variety identified')}</h3>${badge}</div><p>${t('This photo does not seem to show dates. Try a closer photo of the fruit.')}</p></div>`;
      return `<div class="card result-card"><div class="card-head"><h3>${ic('sparkles', 18)} ${t('Variety identified')}</h3>${badge}</div>
        <div class="variety"><b>${NL.esc(NL.vName(r.variety))}</b><span>${t('{n}% confidence', { n: r.confidence })}</span></div>
        <div class="bar big"><i style="width:${r.confidence}%"></i></div>
        ${r.stage && r.stage !== 'Unknown' ? `<div class="qrow"><span>${t('Stage')}</span><b>${NL.esc(t(r.stage))}</b></div>` : ''}
        ${r.notes ? `<p class="muted small">${NL.esc(r.notes)}</p>` : ''}
        ${r.alternatives && r.alternatives.length ? `<h4 class="sub">${t('Other possibilities')}</h4>${r.alternatives.map((a) => `<div class="qrow"><span>${NL.esc(NL.vName(a.name))}</span><b>${a.conf}%</b></div>`).join('')}` : ''}
        ${NL.varieties.includes(r.variety) ? `<a class="btn btn-ghost block" href="#/market" data-act="sellVariety" data-arg="${NL.esc(r.variety)}">${ic('store', 18)} ${t('Sell {v} dates on Market', { v: NL.vName(r.variety) })}</a>` : ''}</div>`;
    }
    if (r.isPalm === false) return `<div class="card result-card tone-warn"><div class="card-head"><h3>${ic('sparkles', 18)} ${t('Health assessment')}</h3>${badge}</div><p>${t('This photo does not seem to show a date palm. Try a photo of the crown, fronds or trunk.')}</p></div>`;
    const tone = { good: 'ok', warn: 'warning', bad: 'critical' }[r.tone];
    return `<div class="card result-card tone-${r.tone}"><div class="card-head"><h3>${ic('sparkles', 18)} ${t('Health assessment')}</h3>${badge}</div>
      <div class="variety"><b>${rx(r, r.label)}</b>${r.tone === 'good' ? '' : NL.pill(tone, r.tone === 'warn' ? t('Check') : t('Act now'))}</div>
      <p>${rx(r, r.summary)}</p><div class="muted small">${t('Confidence {n}%', { n: r.confidence })}</div>
      ${r.signs.length ? `<h4 class="sub">${t('What the model noticed')}</h4><ul class="dots">${r.signs.map((s) => `<li>${rx(r, s)}</li>`).join('')}</ul>` : ''}
      <h4 class="sub">${t('Recommended next steps')}</h4><ul class="checklist plain">${r.actions.map((s) => `<li>${ic('check', 16)}<span>${rx(r, s)}</span></li>`).join('')}</ul>
      <p class="muted small">${t('AI can be wrong. Confirm serious problems with an expert or ADAFSA before acting.')}</p></div>`;
  }

  function datasetCard(v) {
    const opts = v.mode === 'variety' ? NL.varieties.concat(['Unknown']) : HEALTH_LABELS;
    const guess = v.result ? (v.mode === 'variety' ? v.result.variety : '') : '';
    if (v.saved) return `<div class="card ds-card done">${ic('check', 20)}<span><b>${t('Added to the training dataset')}</b><small>${t('Thank you! Every labelled photo helps train NakhLink Vision.')}</small></span></div>`;
    return `<div class="card ds-card"><h3 class="card-h">${ic('upload', 18)} ${t('Help train NakhLink Vision')}</h3>
      <p class="muted small">${t('Tell us what this photo really shows. Labelled photos from local farms are needed to train our own model (Stage 4).')}</p>
      <form id="dsf" class="form"><label>${v.mode === 'variety' ? t('Correct variety') : t('What is really wrong with this palm?')}
        <select name="label">${opts.map((o) => `<option value="${NL.esc(o)}" ${o === guess ? 'selected' : ''}>${NL.esc(v.mode === 'variety' ? NL.vName(o) : t(o))}</option>`).join('')}</select></label>
        <label>${t('Notes (optional)')}<input name="notes" placeholder="${t('e.g. checked by an ADAFSA inspector')}"></label>
        <button class="btn btn-ghost block" type="submit">${ic('upload', 16)} ${t('Add to dataset')}</button></form></div>`;
  }

  NL.routes.vision = {
    tab: 'vision', title: 'Vision',
    render() {
      const v = NL.ui.vision;
      const all = NL.dataset.all();
      const real = B().aiVision;
      return `<div class="service-hero vision-hero"><span class="sh-icon">${ic('scan', 26)}</span><div><h1>NakhLink Vision</h1><p>${t('AI image analysis for palm health and date variety identification')}</p></div></div>
      <div class="segment"><button class="${v.mode === 'health' ? 'on' : ''}" data-act="visionMode" data-arg="health">${ic('palm', 16)} ${t('Palm health')}</button><button class="${v.mode === 'variety' ? 'on' : ''}" data-act="visionMode" data-arg="variety">${ic('sparkles', 16)} ${t('Date variety')}</button></div>
      <div class="card capture ${v.busy ? 'busy' : ''}">
        ${v.img ? `<div class="preview"><img src="${v.img}" alt="${t('Selected photo')}">${v.busy ? `<div class="scanline"></div><div class="scan-label">${t('Analysing…')}</div>` : ''}</div>`
          : `<div class="dropzone">${ic('camera', 40)}<b>${v.mode === 'health' ? t('Photograph the palm crown or trunk') : t('Photograph a handful of dates')}</b><span>${t('Good light, subject filling most of the frame')}</span></div>`}
        <div class="btn-row">
          <label class="btn btn-ghost">${ic('upload', 18)} ${v.img ? t('Change photo') : t('Upload photo')}<input id="vision-file" type="file" accept="image/*" capture="environment" hidden></label>
          ${v.img ? `<button class="btn btn-primary" data-act="visionRun" ${v.busy ? 'disabled' : ''}>${ic('sparkles', 18)} ${t('Analyse')}</button>` : `<button class="btn btn-primary" data-act="visionSample">${ic('play', 16)} ${t('Try a sample')}</button>`}
        </div>
      </div>
      ${v.result ? resultCard(v.result) + datasetCard(v) : ''}
      <div class="card ds-stats"><div class="card-head"><h3>${ic('layers', 18)} ${t('Training dataset')}</h3><span class="muted">${t('Labelled photos: {n}', { n: all.length })}</span></div>
        <div class="bar big"><i style="width:${Math.min(100, (all.length / 500) * 100)}%"></i></div>
        <div class="muted small">${t('Goal: 500 labelled photos before training the first model')}</div></div>
      ${NL.vision.history.length ? `<div class="section-title"><h2>${t('Recent scans')}</h2></div><div class="list">${NL.vision.history.slice(0, 5).map((h) => `<div class="scan-row"><img src="${h.img}" alt=""><span><b>${NL.esc(h.result.mode === 'variety' ? NL.vName(h.result.variety) : (h.result.translate ? t(h.result.label) : h.result.label))}</b><small>${h.result.mode === 'variety' ? t('Variety') : t('Health')} · ${NL.ago(h.t)}</small></span></div>`).join('')}</div>` : ''}
      ${real ? NL.simNote(t('Analysis is done by Claude AI. Results are guidance only; our own trained model is planned for Stage 4.'))
        : NL.simNote(t('AI analysis works when the app is opened from its Claude link. Here, results are simulated so the flow can be tested.'))}`;
    },
    mount(view) {
      const f = view.querySelector('#vision-file');
      if (f) f.addEventListener('change', async () => {
        const file = f.files && f.files[0];
        if (!file) return;
        try {
          const { dataUrl } = await B().shrink(file, 1000);
          Object.assign(NL.ui.vision, { img: dataUrl, result: null, saved: false });
        } catch (e) { NL.toast(t('Could not read that photo.'), 'warning'); }
        NL.render();
      });
      const ds = view.querySelector('#dsf');
      if (ds) ds.addEventListener('submit', async (e) => {
        e.preventDefault();
        const v = NL.ui.vision, fd = new FormData(ds);
        const btn = ds.querySelector('button'); btn.disabled = true;
        let photo = { url: '' };
        if (B().mode === 'cloud' && !/^data:image\/svg/.test(v.img)) {
          const blob = await (await fetch(v.img)).blob();
          photo = (await B().uploadPhoto(blob, v.img)) || { url: '' };
        }
        const ok = await NL.dataset.add({ mode: v.mode, label: fd.get('label'), notes: String(fd.get('notes') || '').slice(0, 200),
          aiGuess: v.result ? (v.mode === 'variety' ? v.result.variety : v.result.label) : '', url: photo.url || '', assetId: photo.assetId || '' });
        if (ok) { v.saved = true; NL.toast(`${ic('check', 16)} ${t('Added to the training dataset')}`); }
        NL.render();
      });
    },
  };
  NL.actions.visionMode = (m) => { Object.assign(NL.ui.vision, { mode: m, result: null, saved: false }); NL.render(); };
  NL.actions.visionSample = () => { Object.assign(NL.ui.vision, { img: sampleImage(NL.ui.vision.mode), result: null, saved: false }); NL.render(); NL.actions.visionRun(); };
  NL.actions.visionRun = () => {
    const v = NL.ui.vision;
    if (!v.img || v.busy) return;
    v.busy = true; v.result = null; v.saved = false; NL.render();
    NL.vision.run(v.img, v.mode).then((r) => {
      v.busy = false; v.result = r;
      NL.vision.history.unshift({ img: v.img, result: r, t: Date.now() });
      if (location.hash.startsWith('#/vision')) NL.render();
    }).catch(() => { v.busy = false; NL.toast(t('Analysis failed. Please try again.'), 'warning'); NL.render(); });
  };
  NL.actions.sellVariety = (v) => { NL.ui.marketTab = 'sell'; NL.ui.prefillVariety = v; };

  /* ======================= ACADEMY ======================= */
  const progress = () => B().progress();
  const doneIn = (c) => (progress()[c.id] || []).filter((id) => c.lessons.some((l) => l.id === id)).length;

  NL.routes.academy = {
    tab: 'academy', title: 'Academy',
    render() {
      const total = NL.academy.reduce((s, c) => s + c.lessons.length, 0);
      const done = NL.academy.reduce((s, c) => s + doneIn(c), 0);
      const cats = ['All'].concat([...new Set(NL.academy.map((c) => c.category))]);
      const list = NL.academy.filter((c) => NL.ui.academyCat === 'All' || c.category === NL.ui.academyCat);
      return `<div class="service-hero academy-hero"><span class="sh-icon">${ic('book', 26)}</span><div><h1>${t('NakhLink Academy')}</h1><p>${t('Practical guidance for new and experienced palm farmers')}</p></div>
          <div class="hero-ring">${NL.chart.ring(total ? (done / total) * 100 : 0, { size: 62, stroke: 7, color: '#C9E8B8', track: 'rgba(255,255,255,.2)', text: '#fff', label: done + '/' + total })}</div></div>
        <div class="chips scroll">${cats.map((c) => `<button class="chip ${NL.ui.academyCat === c ? 'on' : ''}" data-act="academyCat" data-arg="${c}">${t(c)}</button>`).join('')}</div>
        <div class="list">${list.map((c) => { const d = doneIn(c); return `<a class="course-row" href="#/course/${c.id}">
          <span class="course-icon">${ic(c.icon, 24)}</span>
          <span class="cr-main"><b>${NL.esc(NL.cTitle(c))}</b><span>${t(c.level)} · ${t('{n} lessons', { n: c.lessons.length })} · ${t('{n} min', { n: c.mins })}</span>
          <span class="bar"><i style="width:${(d / c.lessons.length) * 100}%"></i></span></span>
          ${d === c.lessons.length ? `<span class="done-badge">${ic('check', 16)}</span>` : ic('chevR', 18, 'flip')}</a>`; }).join('')}</div>
        ${NL.simNote(t('Content is based on FAO and ADAFSA sources and will be reviewed by agricultural experts (see docs/expert-review.md).'))}`;
    },
  };
  NL.actions.academyCat = (c) => { NL.ui.academyCat = c; NL.render(); };

  NL.routes.course = {
    tab: 'academy', back: '#/academy', title: 'Course',
    render(id) {
      const c = NL.academy.find((x) => x.id === id);
      if (!c) return NL.empty('book', t('Course not found'), '');
      const done = progress()[c.id] || [];
      const next = c.lessons.find((l) => !done.includes(l.id)) || c.lessons[0];
      return `<div class="course-hero"><span class="course-icon big">${ic(c.icon, 30)}</span><div><span class="muted">${t(c.category)} · ${t(c.level)}</span><h1>${NL.esc(NL.cTitle(c))}</h1><span class="muted">${t('{n} lessons', { n: c.lessons.length })} · ${t('about {n} minutes', { n: c.mins })}</span></div></div>
        <div class="list">${c.lessons.map((l, i) => `<a class="lesson-row ${done.includes(l.id) ? 'done' : ''}" href="#/lesson/${c.id}/${l.id}"><span class="ln">${done.includes(l.id) ? ic('check', 16) : i + 1}</span><b>${NL.esc(NL.lTitle(l))}</b>${ic('chevR', 18, 'flip')}</a>`).join('')}</div>
        <a class="btn btn-primary block" href="#/lesson/${c.id}/${next.id}">${ic('play', 16, 'flip')} ${done.length ? (done.length === c.lessons.length ? t('Review course') : t('Continue')) : t('Start course')}</a>`;
    },
  };

  NL.routes.lesson = {
    tab: 'academy', title: 'Lesson',
    back: (cid) => '#/course/' + cid,
    render(cid, lid) {
      const c = NL.academy.find((x) => x.id === cid);
      const i = c ? c.lessons.findIndex((l) => l.id === lid) : -1;
      if (i < 0) return NL.empty('book', t('Lesson not found'), '');
      const l = c.lessons[i], nxt = c.lessons[i + 1];
      const done = (progress()[c.id] || []).includes(l.id);
      return `<div class="lesson"><span class="muted">${NL.esc(NL.cTitle(c))} · ${t('Lesson {i} of {n}', { i: i + 1, n: c.lessons.length })}</span><h1>${NL.esc(NL.lTitle(l))}</h1>
        ${NL.lBody(l).map((p) => `<p>${NL.esc(p)}</p>`).join('')}</div>
        <button class="btn btn-primary block" data-act="lessonDone" data-arg="${c.id}|${l.id}|${nxt ? nxt.id : ''}">${ic('check', 18)} ${done ? t('Completed') : t('Mark as complete')}${nxt ? ' · ' + t('next lesson') : ''}</button>`;
    },
  };
  NL.actions.lessonDone = async (arg) => {
    const [cid, lid, nxt] = arg.split('|');
    const p = Object.assign({}, progress()); p[cid] = [...new Set((p[cid] || []).concat(lid))];
    await B().setProgress(p);
    NL.toast(`${ic('check', 16)} ${t('Lesson completed')}`);
    location.hash = nxt ? `#/lesson/${cid}/${nxt}` : `#/course/${cid}`;
  };

  /* ======================= MARKET ======================= */
  const dateArt = (hue) => `<svg viewBox="0 0 120 80" class="date-art" aria-hidden="true"><rect width="120" height="80" fill="hsl(${hue + 18},55%,92%)"/>
    ${[[30, 42, -20], [55, 34, 15], [80, 44, -10], [45, 56, 25], [72, 60, -30], [96, 30, 10]].map(([x, y, r], i) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="10" transform="rotate(${r} ${x} ${y})" fill="hsl(${hue},58%,${26 + (i % 3) * 7}%)"/><ellipse cx="${x - 4}" cy="${y - 4}" rx="5" ry="2" fill="#fff" opacity=".3" transform="rotate(${r} ${x} ${y})"/>`).join('')}</svg>`;
  // Sample listings (demo sellers and the starter listing) get a free Wikimedia photo
  const sampleFor = (l) => (!l.photo && (l.demo || l.id === 'my1') && NL.samplePhotos[l.id]) || null;
  const img = (src, l) => `<img class="date-photo" src="${NL.esc(src)}" alt="${NL.esc(NL.vName(l.variety))}" loading="lazy" referrerpolicy="no-referrer" data-hue="${Number(l.hue) || 28}">`;
  const pic = (l) => {
    const u = B().safeUrl(l.photo);
    if (u) return img(u, l);
    const s = sampleFor(l);
    if (s) return `<span class="photo-wrap">${img(s.src, l)}${s.exact ? '' : `<span class="photo-tag">${t('Example photo')}</span>`}</span>`;
    return dateArt(Number(l.hue) || 28);
  };
  // No internet or a blocked image: show the drawn picture instead of a broken one
  document.addEventListener('error', (e) => {
    const el = e.target;
    if (el && el.tagName === 'IMG' && el.classList.contains('date-photo')) {
      const wrap = el.closest('.photo-wrap') || el;
      wrap.outerHTML = dateArt(Number(el.dataset.hue) || 28);
    }
  }, true);
  const photoCredits = () => !NL.photoCredits.length ? '' : `<details class="credits"><summary>${t('Photo credits')}</summary>
    <p class="muted small">${t('Sample listing photos are free-to-use stock photos. The Barhi photo is from Wikimedia Commons:')}</p>
    <ul class="sources">${NL.photoCredits.map((c) => `<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(c.file)}" target="_blank" rel="noopener noreferrer">${NL.esc(c.caption)}</a> · ${NL.esc(c.author)} · ${c.licenseUrl ? `<a href="${c.licenseUrl}" target="_blank" rel="noopener noreferrer">${NL.esc(c.license)}</a>` : NL.esc(t(c.license))}</li>`).join('')}</ul></details>`;
  const guideFor = (v) => NL.priceGuide.find((g) => g.variety === v);

  function listingCard(l) {
    return `<button class="listing" data-act="listing" data-arg="${NL.esc(l.uid)}">${pic(l)}
      <span class="li-body"><b>${NL.esc(NL.vName(l.variety))}</b><span class="muted">${NL.esc(t(l.grade))} · ${NL.esc(t(l.stage))}</span>
      <span class="price">${t('AED')} ${NL.esc(l.price)}<small>/${t('kg')}</small></span><span class="muted small">${ic('pin', 12)} ${NL.esc(t(l.farm))}</span>
      ${l.demo ? `<span class="tag">${t('Sample seller')}</span>` : ''}</span></button>`;
  }

  NL.routes.market = {
    tab: 'market', title: 'Market',
    render() {
      const tab = NL.ui.marketTab;
      let body = '';
      if (tab === 'browse') {
        const vars = ['All'].concat(NL.varieties);
        const q = NL.ui.marketQuery.toLowerCase();
        const list = NL.market.listings().filter((l) => !l.mine && (NL.ui.marketFilter === 'All' || l.variety === NL.ui.marketFilter) && (!q || [l.variety, NL.vName(l.variety), l.farm, l.place, l.grade].join(' ').toLowerCase().includes(q)));
        body = `<div class="search">${ic('search', 18)}<input id="mk-q" type="search" placeholder="${t('Search varieties, farms, places')}" value="${NL.esc(NL.ui.marketQuery)}"></div>
          <div class="chips scroll">${vars.map((v) => `<button class="chip ${NL.ui.marketFilter === v ? 'on' : ''}" data-act="mkFilter" data-arg="${v}">${v === 'All' ? t('All') : NL.vName(v)}</button>`).join('')}</div>
          <button class="card link-card price-link" data-act="priceGuide">${ic('activity', 20)}<span><b>${t('UAE price guide')}</b><small>${t('Real reference prices per kg, with sources')}</small></span>${ic('chevR', 18, 'flip')}</button>
          <div class="listing-grid">${list.map(listingCard).join('') || NL.empty('search', t('No listings found'), t('Try another variety or search term.'))}</div>
          ${photoCredits()}`;
      } else if (tab === 'sell') {
        const mine = NL.market.mine();
        const orders = NL.market.orders();
        body = `<div class="stat-row"><div><b>${mine.length}</b><span>${t('Active listings')}</span></div><div><b>${mine.reduce((s, l) => s + (l.views || 0), 0)}</b><span>${t('Views')}</span></div><div><b>${orders.filter((o) => o.status === 'New').length}</b><span>${t('New orders')}</span></div></div>
          <button class="btn btn-primary block" data-act="newListing">${ic('plus', 18)} ${t('New listing')}</button>
          <div class="section-title"><h2>${t('My listings')}</h2></div>
          <div class="list">${mine.map((l) => `<div class="my-listing">${pic(l)}<span class="li-body"><b>${NL.esc(NL.vName(l.variety))} · ${NL.esc(t(l.grade))}</b><span class="muted">${NL.esc(l.qty)} ${t('kg')} · ${t('AED')} ${NL.esc(l.price)}/${t('kg')}</span></span><button class="icon-btn" data-act="delListing" data-arg="${NL.esc(l.uid)}" aria-label="${t('Delete listing')}">${ic('trash', 18)}</button></div>`).join('') || NL.empty('store', t('No listings yet'), t('Create your first listing to reach customers directly.'))}</div>`;
      } else {
        const orders = NL.market.orders();
        const reqs = NL.market.requests();
        const buyerName = (o) => (B().mode === 'cloud' ? B().nameOf(o.buyer) || t('A buyer') : t(o.buyer));
        body = `<div class="section-title"><h2>${t('Incoming orders')}</h2></div>
          <div class="list">${orders.map((o) => { const l = NL.market.find(o.listing) || { variety: 'Dates' }; return `<div class="order-row"><span class="or-main"><b>${NL.esc(o.qty)} ${t('kg')} ${NL.esc(NL.vName(l.variety))}</b><span class="muted">${NL.esc(buyerName(o))} · ${NL.ago(o.date)}</span></span>
            ${o.status === 'New' ? `<button class="btn btn-sm btn-primary" data-act="orderStatus" data-arg="${NL.esc(o.id)}|Confirmed">${t('Confirm')}</button>` : o.status === 'Confirmed' ? `<button class="btn btn-sm btn-ghost" data-act="orderStatus" data-arg="${NL.esc(o.id)}|Delivered">${t('Mark delivered')}</button>` : NL.pill('ok', t('Delivered'))}</div>`; }).join('') || NL.empty('cart', t('No orders yet'), t('Orders for your listings appear here.'))}</div>
          <div class="section-title"><h2>${t('My purchase requests')}</h2></div>
          <div class="list">${reqs.map((r) => { const l = NL.market.find(r.listing) || { variety: 'Dates', farm: '' }; return `<div class="order-row"><span class="or-main"><b>${NL.esc(r.qty)} ${t('kg')} ${NL.esc(NL.vName(l.variety))}</b><span class="muted">${NL.esc(t(l.farm))} · ${NL.ago(r.date)}</span></span>${NL.pill(r.status === 'Sent' ? 'ack' : 'ok', t(r.status))}</div>`; }).join('') || NL.empty('cart', t('No requests'), t('Order requests you send from Browse appear here.'))}</div>`;
      }
      const shared = B().mode === 'cloud';
      return `<div class="service-hero market-hero"><span class="sh-icon">${ic('store', 26)}</span><div><h1>${t('NakhLink Market')}</h1><p>${t('Sell your dates directly to customers')}</p></div></div>
        <div class="segment three">${[['browse', 'Browse', 'search'], ['sell', 'Sell', 'plus'], ['orders', 'Orders', 'cart']].map(([k, l, i]) => `<button class="${tab === k ? 'on' : ''}" data-act="mkTab" data-arg="${k}">${ic(i, 16)} ${t(l)}</button>`).join('')}</div>
        ${body}
        ${NL.simNote(shared ? t('Live shared market: listings and orders are visible to everyone using this NakhLink link. Sample sellers are marked.') : t('Saved on this device only. Open the app from its Claude link to use the shared market.'))}`;
    },
    mount(view) {
      const q = view.querySelector('#mk-q');
      if (q) q.addEventListener('input', () => {
        NL.ui.marketQuery = q.value;
        const pos = q.selectionStart;
        NL.render();
        const nq = document.getElementById('mk-q'); nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) {}
      });
      if (NL.ui.prefillVariety && NL.ui.marketTab === 'sell') { const v = NL.ui.prefillVariety; NL.ui.prefillVariety = null; setTimeout(() => NL.actions.newListing(v), 50); }
    },
  };
  NL.actions.mkTab = (x) => { NL.ui.marketTab = x; NL.render(); };
  NL.actions.mkFilter = (v) => { NL.ui.marketFilter = v; NL.render(); };
  NL.actions.delListing = async (u) => { if (await NL.market.removeListing(u)) NL.toast(`${ic('trash', 16)} ${t('Listing removed')}`); NL.render(); };
  NL.actions.orderStatus = async (arg) => { const [id, s] = arg.split('|'); if (await NL.market.setOrderStatus(id, s)) NL.toast(`${ic('check', 16)} ${t('Order updated')}`); NL.render(); };

  NL.actions.priceGuide = () => {
    NL.sheet.open(`<h2>${t('UAE price guide')}</h2><p class="lead">${t('Reference prices per kg from UAE date markets and retailers, 2025–2026. Prices vary with season, grade and packaging.')}</p>
      <table class="ptable"><thead><tr><th>${t('Variety')}</th><th>${t('Typical')}</th><th>${t('Range')}</th></tr></thead><tbody>
      ${NL.priceGuide.map((g) => `<tr><td><b>${NL.vName(g.variety)}</b><small>${NL.esc(t(g.note))}</small></td><td class="num">${t('AED')} ${g.price}</td><td class="num">${g.range}</td></tr>`).join('')}</tbody></table>
      <h3 class="sub">${t('Sources')}</h3><ul class="sources">${NL.priceSources.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${NL.esc(n)}</a></li>`).join('')}</ul>`);
  };

  NL.actions.listing = (u) => {
    const l = NL.market.find(u);
    if (!l) return;
    let qty = 5;
    const g = guideFor(l.variety);
    const seller = l.demo ? t('Sample seller') : (B().mode === 'cloud' && !l.mine ? B().nameOf(l.sellerId) : '');
    NL.sheet.open(`<div class="sheet-art">${pic(l)}</div>
      <h2>${NL.esc(NL.vName(l.variety))} <span class="muted">· ${NL.esc(t(l.grade))}</span></h2>
      <p class="lead">${NL.esc(l.demo ? t(l.desc) : l.desc)}</p>
      <div class="kv"><div><span>${t('Seller')}</span><b>${NL.esc(t(l.farm))}${seller ? ' · ' + NL.esc(seller) : ''}</b></div><div><span>${t('Location')}</span><b>${NL.esc(t(l.place))}${l.place ? ', ' : ''}${t('Al Dhafra')}</b></div><div><span>${t('Stage')}</span><b>${NL.esc(t(l.stage))}</b></div><div><span>${t('Available')}</span><b>${NL.esc(l.qty)} ${t('kg')}</b></div></div>
      ${g ? `<p class="muted small">${t('Market guide for {v}: AED {p}/kg (range {r}).', { v: NL.vName(l.variety), p: g.price, r: g.range })}</p>` : ''}
      ${l.mine ? '' : `<div class="qty-row"><span>${t('Quantity')}</span><div class="stepper"><button data-q="-5" aria-label="${t('Less')}">−</button><b id="q" dir="ltr">${qty} ${t('kg')}</b><button data-q="5" aria-label="${t('More')}">+</button></div></div>
      <div class="total-row"><span>${t('Estimated total')}</span><b id="tot">${t('AED')} ${qty * l.price}</b></div>
      <button class="btn btn-primary block" id="req" ${B().canWrite ? '' : 'disabled'}>${ic('cart', 18)} ${t('Send order request')}</button>`}`,
      (body) => {
        body.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
          qty = Math.max(5, Math.min(Number(l.qty) || 5, qty + Number(b.dataset.q)));
          body.querySelector('#q').textContent = qty + ' ' + t('kg');
          body.querySelector('#tot').textContent = t('AED') + ' ' + qty * l.price;
        }));
        const r = body.querySelector('#req');
        if (r) r.addEventListener('click', async () => {
          r.disabled = true;
          if (await NL.market.requestOrder(l, qty)) NL.toast(`${ic('check', 16)} ${t('Request sent to {farm}', { farm: t(l.farm) })}`);
          NL.sheet.close(); NL.render();
        });
      });
  };

  NL.actions.newListing = (prefill) => {
    const v0 = typeof prefill === 'string' && NL.varieties.includes(prefill) ? prefill : NL.varieties[0];
    NL.sheet.open(`<h2>${t('New listing')}</h2><p class="lead">${B().mode === 'cloud' ? t('Your listing will be visible to everyone using NakhLink Market.') : t('Listings are saved on this device in offline mode.')}</p>
      <form id="lf" class="form">
        <label class="photo-pick"><span id="ph-prev">${ic('camera', 28)}<small>${t('Add a photo of your dates')}</small></span><input id="ph" type="file" accept="image/*" hidden></label>
        <label>${t('Variety')}<select name="variety" id="lv">${NL.varieties.map((v) => `<option value="${v}" ${v === v0 ? 'selected' : ''}>${NL.vName(v)}</option>`).join('')}</select></label>
        <div class="form-2"><label>${t('Grade')}<select name="grade"><option value="Premium">${t('Premium')}</option><option value="Grade A" selected>${t('Grade A')}</option><option value="Standard">${t('Standard')}</option></select></label>
        <label>${t('Stage')}<select name="stage"><option value="Tamr">${t('Tamr')}</option><option value="Rutab">${t('Rutab')}</option><option value="Khalal">${t('Khalal')}</option></select></label></div>
        <div class="form-2"><label>${t('Quantity (kg)')}<input name="qty" type="number" min="1" max="100000" value="100" required></label>
        <label>${t('Price (AED/kg)')}<input name="price" id="lp" type="number" min="1" max="1000" step="0.5" value="${guideFor(v0).price}" required></label></div>
        <p class="muted small" id="pg">${t('Market guide: AED {p}/kg (range {r})', { p: guideFor(v0).price, r: guideFor(v0).range })}</p>
        <label>${t('Description')}<textarea name="desc" rows="3" maxlength="300" placeholder="${t('Packing, delivery or pickup details')}"></textarea></label>
        <button class="btn btn-primary block" type="submit">${ic('check', 18)} ${t('Publish listing')}</button>
      </form>`, (body) => {
      let photo = null;
      const ph = body.querySelector('#ph');
      ph.addEventListener('change', async () => {
        const f = ph.files && ph.files[0]; if (!f) return;
        try { photo = await B().shrink(f, 900); body.querySelector('#ph-prev').innerHTML = `<img src="${photo.dataUrl}" alt="">`; }
        catch (e) { NL.toast(t('Could not read that photo.'), 'warning'); }
      });
      body.querySelector('#lv').addEventListener('change', (e) => {
        const g = guideFor(e.target.value);
        body.querySelector('#lp').value = g.price;
        body.querySelector('#pg').textContent = t('Market guide: AED {p}/kg (range {r})', { p: g.price, r: g.range });
      });
      body.querySelector('#lf').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
        const f = new FormData(e.target);
        let up = null;
        if (photo) up = await B().uploadPhoto(photo.blob, photo.dataUrl);
        const ok = await NL.market.addListing({ variety: f.get('variety'), grade: f.get('grade'), stage: f.get('stage'),
          qty: Math.max(1, Number(f.get('qty')) || 1), price: Math.max(1, Number(f.get('price')) || 1),
          desc: String(f.get('desc') || '').slice(0, 300) || t('Fresh from the farm.'), hue: 20 + Math.floor(Math.random() * 25),
          photo: up ? up.url : '', photoId: up && up.assetId ? up.assetId : '' });
        NL.sheet.close();
        if (ok) NL.toast(`${ic('check', 16)} ${t('Listing published')}`);
        NL.render();
      });
    });
  };

  /* ======================= SETTINGS ======================= */
  NL.routes.settings = {
    tab: null, back: '#/', title: 'Settings',
    render() {
      const p = B().profile();
      const n = NL.store.get('notify', { critical: true, warning: true, daily: false });
      const active = NL.sim.activeEvents();
      const cloud = B().mode === 'cloud';
      const me = B().me;
      return `<div class="page-head"><h1>${t('Settings')}</h1></div>
      <div class="card account ${cloud ? 'on' : ''}"><span class="acc-icon">${ic(cloud ? 'user' : 'cpu', 22)}</span><span>
        <b>${cloud ? t('Signed in as {name}', { name: NL.esc((me && me.name) || t('NakhLink user')) }) : B().status === 'connecting' ? t('Connecting to your account…') : t('Offline mode')}</b>
        <small>${cloud ? t('Your profile and progress are saved to your account. Market and Vision dataset are shared.') : t('Data is saved in this browser only. Open the app from its Claude link to sign in and share data.')}</small></span></div>

      <div class="card"><h3 class="card-h">${ic('globe', 18)} ${t('Language')}</h3>
        <div class="segment"><button class="${NL.lang() === 'en' ? 'on' : ''}" data-act="lang" data-arg="en">English</button><button class="${NL.lang() === 'ar' ? 'on' : ''}" data-act="lang" data-arg="ar" lang="ar">العربية</button></div></div>

      <div class="card"><h3 class="card-h">${ic('user', 18)} ${t('Profile')}</h3>
        <form id="pf" class="form"><div class="form-2"><label>${t('Your name')}<input name="name" maxlength="60" value="${NL.esc(p.name || '')}" placeholder="${NL.esc((me && me.name) || t('Farmer'))}"></label>
        <label>${t('Farm name')}<input name="farm" maxlength="60" value="${NL.esc(p.farm || '')}" placeholder="${t(C.farm.name)}"></label></div>
        <label>${t('Area')}<select name="place">${['Liwa', 'Madinat Zayed', 'Ghayathi', 'Mirfa', 'Ruwais', 'Sila', 'Delma'].map((x) => `<option value="${x}" ${p.place === x ? 'selected' : ''}>${t(x)}</option>`).join('')}</select></label>
        <button class="btn btn-ghost" type="submit">${ic('check', 16)} ${t('Save profile')}</button></form></div>

      <div class="card demo-card"><h3 class="card-h">${ic('play', 18)} ${t('Demo scenarios')}</h3>
        <p class="muted small">${t('Trigger events to show how NakhLink detects problems and guides the farmer. Each alert clears when you mark it as resolved.')}</p>
        <div class="scenarios">${Object.entries(NL.sim.scenarios).map(([k, s]) => `<button class="scenario ${active.some((e) => e.type === k) ? 'running' : ''}" data-act="scenario" data-arg="${k}">${ic(s.icon, 20)}<span><b>${t(s.label)}</b><small>${t(s.desc)}</small></span>${active.some((e) => e.type === k) ? `<em>${t('Running')}</em>` : ic('play', 14, 'flip')}</button>`).join('')}</div>
        <label class="switch-row"><span><b>${t('Random events')}</b><small>${t('Occasionally trigger scenarios on their own')}</small></span><input type="checkbox" id="rnd" ${NL.sim.state.randomEvents ? 'checked' : ''}><i></i></label>
        <button class="btn btn-ghost block" data-act="resetSim">${ic('refresh', 16)} ${t('Clear scenarios and alerts')}</button></div>

      <div class="card"><h3 class="card-h">${ic('bell', 18)} ${t('Notifications')}</h3>
        ${NL.notify.supported() ? `<label class="switch-row"><span><b>${t('Phone notifications')}</b><small>${NL.notify.permission() === 'denied' ? t('Blocked in browser settings') : t('Show alerts as phone notifications, even when the app is in the background')}</small></span><input type="checkbox" id="pushn" ${n.phone && NL.notify.permission() === 'granted' ? 'checked' : ''}><i></i></label>`
          : `<p class="muted small">${t('Phone notifications are available when the app is installed from GitHub Pages. In this view alerts appear inside the app.')}</p>`}
        ${[['critical', 'Critical alerts', 'Weevil detections, leaks, empty tank'], ['warning', 'Warnings', 'Water quality, uneven irrigation, offline devices'], ['daily', 'Daily summary', 'One message each evening']].map(([k, l, d]) => `<label class="switch-row"><span><b>${t(l)}</b><small>${t(d)}</small></span><input type="checkbox" data-notify="${k}" ${n[k] ? 'checked' : ''}><i></i></label>`).join('')}</div>

      <div class="card"><h3 class="card-h">${ic('info', 18)} ${t('App')}</h3>
        <div class="qrow"><span>${t('Farm data')}</span><b>${t('Simulator (no hardware connected)')}</b></div>
        <div class="qrow"><span>${t('Shared data')}</span><b>${cloud ? t('Connected') : t('This device only')}</b></div>
        <div class="qrow"><span>${t('Offline use')}</span><b>${NL.notify.offlineReady() ? t('Ready') : t('Not available in this view')}</b></div>
        <div class="qrow"><span>${t('Version')}</span><b>${C.version}</b></div>
        <button class="btn btn-ghost block danger" data-act="resetApp">${ic('trash', 16)} ${t('Reset saved app data')}</button></div>

      <div class="card about"><div class="about-logo">${ic('palm', 28)}</div><b>NakhLink</b><span class="muted small">${t('Built by team Dhabi tec · Al Dhafra, UAE')}</span></div>`;
    },
    mount(view) {
      view.querySelector('#pf').addEventListener('submit', async (e) => {
        e.preventDefault(); const f = new FormData(e.target);
        const ok = await B().setProfile({ name: String(f.get('name')).trim().slice(0, 60), farm: String(f.get('farm')).trim().slice(0, 60), place: f.get('place') });
        if (ok) NL.toast(`${ic('check', 16)} ${t('Profile saved')}`);
      });
      view.querySelector('#rnd').addEventListener('change', (e) => { NL.sim.setRandomEvents(e.target.checked); NL.store.set('randomEvents', e.target.checked); });
      view.querySelectorAll('[data-notify]').forEach((cb) => cb.addEventListener('change', () => {
        const n = NL.store.get('notify', { critical: true, warning: true, daily: false }); n[cb.dataset.notify] = cb.checked; NL.store.set('notify', n);
      }));
      const pn = view.querySelector('#pushn');
      if (pn) pn.addEventListener('change', async () => {
        const n = NL.store.get('notify', { critical: true, warning: true, daily: false });
        if (pn.checked) {
          const ok = await NL.notify.enable();
          n.phone = ok; pn.checked = ok;
          NL.toast(ok ? t('Phone notifications on') : t('Notifications were not allowed'), ok ? 'ok' : 'warning');
        } else n.phone = false;
        NL.store.set('notify', n);
      });
    },
  };
  NL.actions.lang = (l) => { NL.setLang(l); NL.render(); };
  NL.actions.scenario = (k) => {
    NL.sim.trigger(k);
    NL.toast(`${ic('play', 16)} ${t('Scenario started: {name}. Watch for the alert.', { name: t(NL.sim.scenarios[k].label) })}`);
    NL.render();
  };
  NL.actions.resetSim = () => { NL.sim.resetAll(); NL.toast(`${ic('refresh', 16)} ${t('Simulation reset')}`); NL.render(); };
  NL.actions.resetApp = () => { NL.store.clear(); NL.toast(`${ic('trash', 16)} ${t('Saved data cleared')}`); NL.render(); };
})();
