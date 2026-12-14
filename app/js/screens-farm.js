/* NakhLink — farm screens: Home, Farm (map + devices), Device, Modules, Alerts */
(function () {
  const NL = window.NL;
  const C = NL.config;
  const S = () => NL.sim;
  const t = (k, v) => NL.t(k, v);
  const ic = (n, s, c) => NL.icon(n, s, c);
  NL.routes = NL.routes || {};
  NL.actions = NL.actions || {};
  NL.ui = NL.ui || {};
  Object.assign(NL.ui, { farmTab: 'map', metricSel: {}, alertFilter: 'open' });

  const blockOf = (b) => (b === 'N1' ? t('Plot N1') : t('Block {b}', { b }));
  NL.devLoc = (d) => (d.block === 'N1' ? t('Plot N1 (unplanted)') : d.block ? t('Block {b}', { b: d.block }) : t(d.location));
  const riskWord = (r) => t({ high: 'High', medium: 'Medium', low: 'Low' }[r]);
  const riskLvl = (r) => (r === 'high' ? 'critical' : r === 'medium' ? 'warning' : 'ok');
  const hh = (h) => String(h).padStart(2, '0') + ':00';
  const weekday = (d) => d.toLocaleDateString(NL.locale(), { weekday: 'short' });

  function nextIrrigation() {
    const now = new Date(), h = now.getHours() + now.getMinutes() / 60;
    for (const [a, b] of C.irrigationWindows) {
      if (h >= a && h < b) return { now: true, text: t('Irrigating now · until {time}', { time: hh(b) }) };
      if (h < a) return { now: false, text: t('Next irrigation at {time}', { time: hh(a) }) };
    }
    return { now: false, text: t('Next irrigation at {time} tomorrow', { time: hh(C.irrigationWindows[0][0]) }) };
  }
  NL.nextIrrigation = nextIrrigation;

  /* ---------- shared pieces ---------- */
  NL.alertRow = (a) => `
    <button class="alert-row sev-${a.severity} ${a.status}" data-alert="${a.id}">
      <span class="sev-icon">${ic(a.severity === 'info' ? 'info' : 'alert', 18)}</span>
      <span class="ar-main"><b>${NL.esc(NL.tx(a.title))}</b><span>${NL.esc(a.deviceId)}${a.block ? ' · ' + blockOf(a.block) : ''} · ${NL.ago(a.status === 'resolved' ? a.resolvedAt : a.created)}</span></span>
      ${a.status === 'resolved' ? NL.pill('ok', t('Resolved')) : a.status === 'acknowledged' ? NL.pill('ack', t('Seen')) : NL.pill(a.severity)}
    </button>`;

  NL.openAlert = (id) => {
    const a = S().alerts().find((x) => x.id === id);
    if (!a) return;
    const d = S().device(a.deviceId);
    const checks = NL.ui.checks || (NL.ui.checks = {});
    NL.sheet.open(`
      <div class="sheet-head sev-${a.severity}">
        <span class="sev-icon big">${ic(a.severity === 'info' ? 'info' : 'alert', 22)}</span>
        <div>${NL.pill(a.severity)} ${a.status === 'acknowledged' ? NL.pill('ack', t('Seen')) : ''}${a.status === 'resolved' ? NL.pill('ok', t('Resolved')) : ''}
        <h2>${NL.esc(NL.tx(a.title))}</h2></div>
      </div>
      <p class="lead">${NL.esc(NL.tx(a.message))}</p>
      <div class="kv">
        <div><span>${t('Device')}</span><b>${NL.esc(a.deviceId)} · ${NL.esc(d ? t(d.name) : '')}</b></div>
        <div><span>${t('Location')}</span><b>${NL.esc(a.palm ? t('Palm {palm}', { palm: a.palm }) : d ? NL.devLoc(d) : '—')}</b></div>
        <div><span>${t('Raised')}</span><b>${NL.time(a.created)} (${NL.ago(a.created)})</b></div>
        ${a.status === 'resolved' ? `<div><span>${t('Resolved')}</span><b>${NL.esc(NL.tx(a.resolution))}</b></div>` : ''}
      </div>
      <h3 class="sub">${t('Recommended actions')}</h3>
      <ul class="checklist">${(a.actions || []).map((x, i) => `<li><label><input type="checkbox" data-check="${a.id}:${i}" ${checks[a.id + ':' + i] ? 'checked' : ''}><span>${NL.esc(NL.tx(x))}</span></label></li>`).join('')}</ul>
      <div class="btn-row">
        ${a.status === 'active' ? `<button class="btn btn-ghost" data-sheet-act="ack">${ic('check', 18)}${t('Acknowledge')}</button>` : ''}
        ${a.status !== 'resolved' ? `<button class="btn btn-primary" data-sheet-act="resolve">${ic('check', 18)}${t('Mark as resolved')}</button>` : ''}
      </div>
      ${d ? `<a class="btn btn-link" href="#/device/${d.id}" data-close-sheet>${t('View device')} ${ic('chevR', 16, 'flip')}</a>` : ''}
      ${a.rule === 'activity' || a.rule === 'trap_count' ? `<a class="btn btn-link" href="#/lesson/rpw/guard-alert" data-close-sheet>${ic('book', 16)} ${t('What to do when GUARD alerts you')}</a>` : ''}
    `, (body) => {
      body.querySelectorAll('[data-check]').forEach((cb) => cb.addEventListener('change', () => (checks[cb.dataset.check] = cb.checked)));
      body.querySelectorAll('[data-close-sheet]').forEach((l) => l.addEventListener('click', () => NL.sheet.close()));
      body.querySelectorAll('[data-sheet-act]').forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.sheetAct === 'ack') { S().acknowledge(a.id); NL.toast(`${ic('check', 16)} ${t('Alert acknowledged')}`); }
        else { S().resolve(a.id); NL.toast(`${ic('check', 16)} ${t('Marked as resolved')}`); }
        NL.sheet.close(); NL.render();
      }));
    });
  };

  function moduleCard(type, body, status, spark) {
    const ty = C.deviceTypes[type];
    return `<a class="module-card" href="#/module/${type}" style="--c:${ty.color}">
      <div class="mc-head"><span class="mc-icon">${ic(ty.icon, 18)}</span><span class="mc-name">${ty.short}<small>${t(ty.focus)}</small></span>${NL.pill(status[0], status[1])}</div>
      <div class="mc-body">${body}${spark || ''}</div></a>`;
  }
  const worst = (levels) => (levels.includes('critical') ? 'critical' : levels.includes('warning') ? 'warning' : 'ok');

  /* ---------- HOME ---------- */
  NL.routes.home = {
    tab: 'home', live: true,
    render() {
      const p = NL.backend.profile();
      const h = new Date().getHours();
      const greet = h < 12 ? t('Good morning') : h < 18 ? t('Good afternoon') : t('Good evening');
      const name = p.name || (NL.backend.me && NL.backend.me.name) || t('Farmer');
      const score = S().healthScore();
      const active = S().activeAlerts();
      const crit = active.filter((a) => a.severity === 'critical');
      const online = C.devices.filter((d) => S().status(d.id).online).length;
      const aq = S().current('AQ-01');
      const usage = S().dailyUsage(7);
      const t1 = S().current('TR-01'), t2 = S().current('TR-02');
      const moist = [t1.soil_moisture, t2.soil_moisture].filter((v) => v !== undefined);
      const avgMoist = moist.reduce((a, b) => a + b, 0) / (moist.length || 1);
      const risks = C.farm.blocks.map((b) => [b, S().blockRisk(b)]);
      const hi = risks.filter((r) => r[1] === 'high'), med = risks.filter((r) => r[1] === 'medium');
      const irr = nextIrrigation();
      const aquaLevel = worst(['tank_level', 'tds', 'ph', 'turbidity'].map((m) => NL.levelOf(m, aq[m])));
      const scoreCol = score >= 80 ? '#C9E8B8' : score >= 55 ? '#F2D08A' : '#F5A49A';

      return `
      <section class="hero">
        <div class="hero-top">
          <div>
            <div class="hero-greet">${greet}, ${NL.esc(name.split(' ')[0])}</div>
            <h1>${NL.esc(p.farm || t(C.farm.name))}</h1>
            <div class="hero-sub">${ic('pin', 14)} ${t(C.farm.region)}</div>
          </div>
          <div class="hero-score">${NL.chart.ring(score, { size: 84, stroke: 8, color: scoreCol, track: 'rgba(255,255,255,.18)', text: '#fff' })}<span>${t('Farm health')}</span></div>
        </div>
        <div class="hero-stats">
          <div><b>${C.farm.blocks.length * C.farm.palmsPerBlock}</b><span>${t('Palms')}</span></div>
          <div><b>${online}/${C.devices.length}</b><span>${t('Devices online')}</span></div>
          <div><b>${active.length}</b><span>${t('Open alerts')}</span></div>
        </div>
      </section>

      ${crit.length ? `<button class="crit-banner" data-alert="${crit[0].id}">${ic('alert', 22)}<span><b>${crit.length === 1 ? t('1 critical alert') : t('{n} critical alerts', { n: crit.length })}</b><small>${NL.esc(NL.tx(crit[0].title))}${crit[0].palm ? ' · ' + t('Palm {palm}', { palm: crit[0].palm }) : ''}</small></span>${ic('chevR', 18, 'flip')}</button>` : ''}

      <div class="section-title"><h2>${t('Today on the farm')}</h2><span class="live-dot">${t('Live')}</span></div>
      <div class="module-grid">
        ${moduleCard('aqua', `<div class="mc-metric"><b>${NL.fmt(aq.tank_level, 'tank_level')}<small>%</small></b><span>${t('Tank level')}</span></div><div class="mc-metric"><b>${usage[6].m3.toFixed(1)}<small>m³</small></b><span>${t('Used today')}</span></div>`,
          aquaLevel === 'ok' ? ['ok', t('Good')] : [aquaLevel], NL.chart.spark(S().history('AQ-01', 'tank_level').map((x) => x.v), '#3A8DDE'))}
        ${moduleCard('terra', `<div class="mc-metric"><b>${avgMoist.toFixed(0)}<small>%</small></b><span>${t('Soil moisture')}</span></div><div class="mc-metric"><b>${NL.fmt(t1.air_temp, 'air_temp')}<small>°C</small></b><span>${t('Air temp')}</span></div>`,
          [NL.levelOf('soil_moisture', avgMoist), avgMoist < 12 ? t('Dry') : t('Normal')], NL.chart.spark(S().history('TR-01', 'soil_moisture').map((x) => x.v), '#8D6E63'))}
        ${moduleCard('guard', `<div class="mc-metric"><b>${hi.length ? t('High') : med.length ? t('Medium') : t('Low')}</b><span>${t('Weevil risk')}</span></div><div class="mc-metric"><b>${hi.length ? hi.map((r) => r[0]).join(', ') : med.length ? med.map((r) => r[0]).join(', ') : '—'}</b><span>${t('Blocks to watch')}</span></div>`,
          hi.length ? ['critical', t('Alert')] : med.length ? ['warning', t('Watch')] : ['ok', t('Clear')])}
      </div>

      <div class="card">
        <div class="card-head"><h3>${ic('droplet', 18)} ${t('Water use · last 7 days')}</h3><span class="muted">${irr.text}</span></div>
        ${NL.chart.bars(usage.map((u) => ({ v: u.m3, label: u.today ? t('Today') : weekday(u.date), hi: u.today })), { values: true, dp: 1, label: t('Daily water use in cubic metres') })}
        <div class="card-foot muted">${t('m³ per day · measured by AQUA flow sensors')}</div>
      </div>

      <div class="section-title"><h2>${t('Recent alerts')}</h2><a href="#/alerts">${t('See all')}</a></div>
      <div class="list">${S().alerts().slice(0, 3).map(NL.alertRow).join('') || NL.empty('check', t('No alerts'), t('Everything looks good.'))}</div>

      <div class="section-title"><h2>${t('Quick actions')}</h2></div>
      <div class="quick-grid">
        <a href="#/vision" class="quick">${ic('scan', 22)}<span>${t('Scan a palm')}</span></a>
        <a href="#/guard" class="quick">${ic('shield', 22)}<span>${t('GUARD scan')}</span></a>
        <a href="#/academy" class="quick">${ic('book', 22)}<span>${t('Learn')}</span></a>
        <a href="#/market" class="quick">${ic('store', 22)}<span>${t('Sell dates')}</span></a>
      </div>
      ${NL.simNote(t('Simulation mode: farm readings come from the NakhLink simulator until AQUA, TERRA and GUARD hardware is connected. Try demo scenarios in Settings.'))}
      `;
    },
  };

  /* ---------- FARM MAP ---------- */
  function farmMap() {
    const irrigating = S().irrigatingNow();
    const lines = S().lines();
    const events = S().activeEvents();
    const leak = events.find((e) => e.type === 'leak');
    const clog = events.find((e) => e.type === 'clog');
    const weevil = events.filter((e) => e.type === 'weevil');
    const bw = 98, bh = 100, gap = 10, x0 = 12, y0 = 84;
    let s = `<svg class="farm-map" viewBox="0 0 340 352" role="img" aria-label="${t('Farm map')}" direction="ltr">
      <rect x="0" y="0" width="340" height="352" rx="16" fill="#F7F3EA"/>
      <g class="dev-mark" data-go="#/device/AQ-01"><rect x="12" y="12" width="74" height="40" rx="10" fill="#EEF6FD" stroke="#3A8DDE" stroke-width="1.5"/>
        <text x="49" y="29" text-anchor="middle" class="map-t">${t('Tank')}</text><text x="49" y="43" text-anchor="middle" class="map-s">AQ-01</text></g>
      <path d="M86 32 H 250 M60 52 V 68 H ${x0 + 2 * (bw + gap) + 8} " class="pipe ${irrigating ? 'flowing' : ''}"/>
      <g class="dev-mark" data-go="#/device/AQ-02"><rect x="250" y="16" width="78" height="32" rx="10" fill="#EEF6FD" stroke="#3A8DDE" stroke-width="1.5"/>
        <text x="289" y="31" text-anchor="middle" class="map-t">${t('Manifold')}</text><text x="289" y="43" text-anchor="middle" class="map-s">AQ-02</text></g>`;
    C.farm.blocks.forEach((b, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const x = x0 + col * (bw + gap), y = y0 + row * (bh + gap);
      const risk = S().blockRisk(b);
      const fill = risk === 'high' ? '#FCE4E1' : risk === 'medium' ? '#FBF0D9' : '#EAF4EE';
      const stroke = risk === 'high' ? '#C0392B' : risk === 'medium' ? '#C9A24B' : '#9CC9AE';
      const ev = weevil.find((e) => e.target === b);
      const lineCls = leak && leak.target === b ? 'pipe leak' : clog && clog.target === b ? 'pipe weak' + (irrigating ? ' flowing' : '') : 'pipe' + (irrigating ? ' flowing' : '');
      s += `<g class="blk" data-block="${b}" tabindex="0" role="button" aria-label="${t('Block {b}', { b })}">
        <rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="${risk === 'low' ? 1.2 : 2}"/>
        <path d="M${x + 8} ${row === 0 ? 68 : y0 + bh} V ${y + bh - 6}" class="${lineCls}"/>
        <text x="${x + 16}" y="${y + 15}" class="map-b">${b}</text>`;
      for (let k = 0; k < C.farm.palmsPerBlock; k++) {
        const c = k % 8, r = Math.floor(k / 8);
        s += `<circle cx="${x + 22 + c * 10}" cy="${y + 24 + r * 8}" r="2.6" fill="${risk === 'high' ? '#D98C82' : '#4C9A6A'}"/>`;
      }
      if (ev) {
        const n = parseInt(ev.palm.split('-')[1], 10) - 1;
        const px = x + 22 + (n % 8) * 10, py = y + 24 + Math.floor(n / 8) * 8;
        s += `<circle cx="${px}" cy="${py}" r="9" class="pulse"/><circle cx="${px}" cy="${py}" r="4.2" fill="#C0392B" stroke="#fff" stroke-width="1.5"/>`;
      }
      s += `<circle cx="${x + bw - 11}" cy="${y + 12}" r="6.5" fill="#fff" stroke="#C0392B" stroke-width="1.5"/><text x="${x + bw - 11}" y="${y + 15}" text-anchor="middle" class="map-g">G</text>`;
      if (b === 'A' || b === 'D') s += `<rect x="${x + bw - 30}" y="${y + 5}" width="12" height="13" rx="3" fill="#fff" stroke="#8D6E63" stroke-width="1.5"/><text x="${x + bw - 24}" y="${y + 15}" text-anchor="middle" class="map-g" fill="#8D6E63">T</text>`;
      if (leak && leak.target === b) s += `<circle cx="${x + 8}" cy="${y + bh - 14}" r="5" fill="#C0392B"/>`;
      s += `</g>`;
      if (lines[b] !== undefined && irrigating) s += `<text x="${x + bw - 4}" y="${y + bh - 4}" text-anchor="end" class="map-s">${lines[b].toFixed(0)} L/min</text>`;
    });
    s += `<g class="blk" data-block="N1" role="button" aria-label="${t('Plot N1')}"><rect x="12" y="304" width="316" height="38" rx="12" fill="#FBF6EC" stroke="#C9A24B" stroke-dasharray="6 5" stroke-width="1.5"/>
      <text x="26" y="327" class="map-t">${t('Plot N1 · unplanted expansion area')}</text>
      <rect x="296" y="313" width="12" height="13" rx="3" fill="#fff" stroke="#8D6E63" stroke-width="1.5"/><text x="302" y="323" text-anchor="middle" class="map-g" fill="#8D6E63">T</text></g></svg>`;
    return s;
  }

  function blockSheet(b) {
    const closeLinks = (body) => body.querySelectorAll('[data-close-sheet]').forEach((l) => l.addEventListener('click', () => NL.sheet.close()));
    if (b === 'N1') {
      const s = S().suitability('TR-03');
      NL.sheet.open(`<h2>${t('Plot N1 · expansion area')}</h2><p class="lead">${t('Unplanted area surveyed by TERRA station TR-03.')}</p>
        <div class="suit-row">${NL.chart.ring(s.score, { size: 76, stroke: 8, color: s.score >= 85 ? 'var(--g600)' : s.score >= 65 ? 'var(--sand)' : 'var(--danger)' })}<div><b>${t(s.rating)}</b><span class="muted">${t('Suitability score')}</span></div></div>
        <a class="btn btn-primary block" href="#/module/terra" data-close-sheet>${t('Open TERRA analysis')} ${ic('chevR', 16, 'flip')}</a>`, closeLinks);
      return;
    }
    const g = C.devices.find((d) => d.type === 'guard' && d.block === b);
    const gc = S().current(g.id);
    const tr = C.devices.find((d) => d.type === 'terra' && d.block === b);
    const tc = tr ? S().current(tr.id) : null;
    const risk = S().blockRisk(b);
    const avg = S().lastCycleLineAverages()[b];
    const alerts = S().activeAlerts().filter((a) => a.block === b);
    NL.sheet.open(`
      <h2>${t('Block {b}', { b })}</h2><p class="lead">${t('{n} palms · irrigation line {b}', { n: C.farm.palmsPerBlock, b })}</p>
      <div class="tiles">
        <div class="tile lvl-${riskLvl(risk)}"><span>${t('Weevil risk')}</span><b>${riskWord(risk)}</b></div>
        <div class="tile"><span>${t('Trunk activity')}</span><b>${NL.fmt(gc.activity, 'activity')}<small>/100</small></b></div>
        <div class="tile"><span>${t('Trap captures')}</span><b>${NL.fmt(gc.trap_count, 'trap_count')}</b></div>
        <div class="tile"><span>${t('Last cycle flow')}</span><b>${avg.toFixed(1)}<small>L/min</small></b></div>
        ${tc ? `<div class="tile"><span>${t('Soil moisture')}</span><b>${NL.fmt(tc.soil_moisture, 'soil_moisture')}<small>%</small></b></div><div class="tile"><span>${t('Soil EC')}</span><b>${NL.fmt(tc.soil_ec, 'soil_ec')}<small>dS/m</small></b></div>` : ''}
      </div>
      ${alerts.length ? `<h3 class="sub">${t('Open alerts')}</h3><div class="list">${alerts.map(NL.alertRow).join('')}</div>` : ''}
      <a class="btn btn-ghost block" href="#/device/${g.id}" data-close-sheet>${ic('shield', 18)} ${t('GUARD {id} details', { id: g.id })}</a>`,
      (body) => {
        closeLinks(body);
        body.querySelectorAll('[data-alert]').forEach((el) => el.addEventListener('click', () => { NL.sheet.close(); setTimeout(() => NL.openAlert(el.dataset.alert), 50); }));
      });
  }
  NL.actions.block = blockSheet;

  function deviceRow(d) {
    const st = S().status(d.id), ty = C.deviceTypes[d.type], cur = S().current(d.id);
    const m = d.metrics[0];
    const bars = st.rssi > -60 ? 4 : st.rssi > -70 ? 3 : st.rssi > -80 ? 2 : 1;
    const lvl = st.online ? worst(d.metrics.map((mm) => NL.levelOf(mm, cur[mm]))) : 'offline';
    return `<a class="device-row" href="#/device/${d.id}">
      <span class="dr-icon" style="--c:${ty.color}">${ic(ty.icon, 20)}</span>
      <span class="dr-main"><b>${d.id} · ${NL.esc(t(d.name))}</b><span>${NL.esc(NL.devLoc(d))} · ${st.online ? t('updated {ago}', { ago: NL.ago(st.lastSeen) }) : t('last seen {ago}', { ago: NL.ago(st.lastSeen) })}</span></span>
      <span class="dr-side"><b>${st.online ? NL.fmt(cur[m], m) + ' <small>' + NL.unit(m) + '</small>' : '—'}</b>
        <span class="dr-meta"><span class="sig s${bars}"><i></i><i></i><i></i><i></i></span><span class="batt ${st.battery < 20 ? 'low' : ''}">${st.battery}%</span>${lvl === 'offline' ? NL.pill('offline', t('Offline')) : lvl !== 'ok' ? NL.pill(lvl) : ''}</span></span>
    </a>`;
  }

  NL.routes.farm = {
    tab: 'farm', live: true, title: 'My farm',
    render() {
      const tab = NL.ui.farmTab;
      const online = C.devices.filter((d) => S().status(d.id).online).length;
      let html = `<div class="page-head"><h1>${t('My farm')}</h1><p class="muted">${t('{blocks} blocks · {palms} palms · {online}/{total} devices online', { blocks: C.farm.blocks.length, palms: C.farm.blocks.length * C.farm.palmsPerBlock, online, total: C.devices.length })}</p></div>
        <div class="segment"><button class="${tab === 'map' ? 'on' : ''}" data-act="farmTab" data-arg="map">${ic('farm', 16)} ${t('Map')}</button><button class="${tab === 'devices' ? 'on' : ''}" data-act="farmTab" data-arg="devices">${ic('cpu', 16)} ${t('Devices')}</button></div>`;
      if (tab === 'map') {
        html += `<div class="card map-card">${farmMap()}
          <div class="legend"><span><i class="lg-palm"></i>${t('Palm')}</span><span><i class="lg-line"></i>${t('Irrigation line')}</span><span><i class="lg-g"></i>GUARD</span><span><i class="lg-t"></i>TERRA</span><span><i class="lg-risk"></i>${t('Weevil risk')}</span></div>
          <p class="muted small center">${t('Tap a block for details.')} ${S().irrigatingNow() ? t('Irrigation is running now.') : nextIrrigation().text + '.'}</p></div>`;
      } else {
        ['aqua', 'terra', 'guard'].forEach((type) => {
          const ty = C.deviceTypes[type];
          html += `<div class="section-title"><h2 style="color:${ty.color}">${ic(ty.icon, 18)} ${ty.name}</h2><a href="#/module/${type}">${t('Overview')}</a></div>
            <div class="list">${C.devices.filter((d) => d.type === type).map(deviceRow).join('')}</div>`;
        });
      }
      return html;
    },
    mount(view) {
      view.querySelectorAll('[data-block]').forEach((g) => {
        g.addEventListener('click', () => blockSheet(g.dataset.block));
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter') blockSheet(g.dataset.block); });
      });
    },
  };
  NL.actions.farmTab = (x) => { NL.ui.farmTab = x; NL.render(); };

  /* ---------- DEVICE DETAIL ---------- */
  function thresholdsOf(def) {
    const thr = [];
    if (def.warnAbove !== undefined) thr.push({ value: def.warnAbove, color: 'var(--sand)' });
    if (def.critAbove !== undefined) thr.push({ value: def.critAbove, color: 'var(--danger)' });
    if (def.warnBelow !== undefined) thr.push({ value: def.warnBelow, color: 'var(--sand)' });
    if (def.critBelow !== undefined) thr.push({ value: def.critBelow, color: 'var(--danger)' });
    return thr;
  }
  NL.routes.device = {
    tab: 'farm', live: true, back: '#/farm',
    title: (id) => id,
    render(id) {
      const d = S().device(id);
      if (!d) return NL.empty('cpu', t('Device not found'), id);
      const ty = C.deviceTypes[d.type], st = S().status(id), cur = S().current(id);
      const sel = NL.ui.metricSel[id] || d.metrics[0];
      const def = C.metrics[sel];
      const thr = thresholdsOf(def);
      const alerts = S().alerts().filter((a) => a.deviceId === id).slice(0, 5);
      let extra = '';
      if (d.lines) {
        const irr = S().irrigatingNow();
        const data = irr ? S().lines() : S().lastCycleLineAverages();
        extra = `<div class="card"><div class="card-head"><h3>${t('Flow per irrigation line')}</h3><span class="muted">${irr ? t('Live') : t('Last cycle average')}</span></div>
          ${NL.chart.bars(C.farm.blocks.map((b) => ({ v: data[b] || 0, label: b, color: (data[b] || 0) < C.lineTargetFlow * 0.7 ? 'var(--sand)' : 'var(--g600)' })), { target: C.lineTargetFlow, values: true, label: t('Flow per irrigation line') })}
          <div class="card-foot muted">${t('L/min · dashed line = target {n} L/min', { n: C.lineTargetFlow })}</div></div>`;
      }
      if (d.type === 'terra') extra = suitCard(id, d);
      if (d.type === 'guard') {
        const r = S().blockRisk(d.block);
        extra = `<div class="card risk-card risk-${r}"><div class="card-head"><h3>${ic('shield', 18)} ${t('Block {b} weevil risk', { b: d.block })}</h3>${NL.pill(riskLvl(r), riskWord(r))}</div>
          <p class="muted">${t('GUARD combines trunk activity (feeding-like vibration) with pheromone trap captures. The sensing method is under investigation; values are simulated.')}</p></div>`;
      }
      return `
      <div class="device-hero" style="--c:${ty.color}">
        <span class="dh-icon">${ic(ty.icon, 28)}</span>
        <div><div class="dh-type">${ty.name}</div><h1>${NL.esc(t(d.name))}</h1><div class="muted">${d.id} · ${NL.esc(NL.devLoc(d))}</div></div>
      </div>
      <div class="status-strip">
        <div><span>${t('Status')}</span><b class="${st.online ? 'ok' : 'bad'}">● ${st.online ? t('Online') : t('Offline')}</b></div>
        <div><span>${t('Battery')}</span><b class="${st.battery < 20 ? 'bad' : ''}">${st.battery}%</b></div>
        <div><span>${t('Signal')}</span><b dir="ltr">${st.rssi} dBm</b></div>
        <div><span>${t('Updated')}</span><b>${NL.ago(st.lastSeen)}</b></div>
      </div>
      <div class="tiles">
        ${d.metrics.map((m) => { const lvl = st.online ? NL.levelOf(m, cur[m]) : 'off'; return `<button class="tile lvl-${lvl} ${m === sel ? 'sel' : ''}" data-act="metric" data-arg="${id}|${m}"><span>${t(C.metrics[m].label)}</span><b>${NL.fmt(cur[m], m)}<small>${NL.unit(m)}</small></b></button>`; }).join('')}
      </div>
      <div class="card">
        <div class="card-head"><h3>${t('{metric} · last 24 h', { metric: t(def.label) })}</h3><span class="muted">${def.unit === '/100' ? t('index') : def.unit}</span></div>
        ${NL.chart.line(S().history(id, sel), { color: ty.color, thresholds: thr, label: t(def.label), min: def.min, max: def.max })}
        ${thr.length ? `<div class="card-foot muted"><span class="lg"><i class="lg-dash sand"></i> ${t('warning')}</span><span class="lg"><i class="lg-dash red"></i> ${t('critical')}</span><span class="note">${NL.esc(t(C.thresholdsNote))}</span></div>` : ''}
      </div>
      ${extra}
      <div class="section-title"><h2>${t('Device alerts')}</h2></div>
      <div class="list">${alerts.map(NL.alertRow).join('') || NL.empty('check', t('No alerts'), t('This device has not raised any alerts.'))}</div>
      ${NL.simNote(t('Simulated device · firmware {fw}. Real devices will send the same data format (see docs/data-model.md).', { fw: st.firmware }))}`;
    },
  };
  NL.actions.metric = (arg) => { const [id, m] = arg.split('|'); NL.ui.metricSel[id] = m; NL.render(); };

  function suitCard(id, d) {
    const s = S().suitability(id);
    const col = (v) => (v >= 85 ? 'var(--g600)' : v >= 65 ? 'var(--sand)' : 'var(--danger)');
    return `<div class="card"><div class="card-head"><h3>${ic('layers', 18)} ${t('{area} suitability', { area: blockOf(d.block) })}</h3>${NL.pill(s.score >= 85 ? 'ok' : s.score >= 65 ? 'warning' : 'critical', t(s.rating))}</div>
      <div class="suit-row">${NL.chart.ring(s.score, { size: 84, stroke: 9, color: col(s.score) })}
        <div class="factors">${s.factors.map((f) => `<div class="factor"><div><span>${t(f.name)}</span><small>${NL.esc(NL.tx(f.detail))}</small></div><div class="bar"><i style="width:${f.score}%;background:${col(f.score)}"></i></div></div>`).join('')}</div></div>
      <div class="card-foot muted">${t('Salinity score uses the FAO yield model for date palm · other factors to be refined with experts')}</div></div>`;
  }

  /* ---------- MODULE OVERVIEWS ---------- */
  NL.routes.module = {
    tab: 'farm', live: true, back: '#/',
    title: (type) => (C.deviceTypes[type] ? C.deviceTypes[type].name : ''),
    render(type) {
      const ty = C.deviceTypes[type];
      if (!ty) return NL.empty('info', t('Unknown module'), '');
      const devs = C.devices.filter((d) => d.type === type);
      let body = '';
      if (type === 'aqua') {
        const c = S().current('AQ-01');
        const q = ['tds', 'ph', 'turbidity', 'water_temp'];
        const ql = worst(q.map((m) => NL.levelOf(m, c[m])));
        const usage = S().dailyUsage(7);
        const week = usage.reduce((a, u) => a + u.m3, 0);
        const irr = nextIrrigation();
        const lines = irr.now ? S().lines() : S().lastCycleLineAverages();
        const t1 = S().current('TR-01').soil_moisture || 0, t2 = S().current('TR-02').soil_moisture || 0;
        const tips = [];
        if (NL.levelOf('tds', c.tds) !== 'ok') tips.push(['alert', t('Salinity is high. Avoid using this water on young palms and offshoots until a sample is tested.')]);
        const weak = C.farm.blocks.filter((b) => lines[b] > 0 && lines[b] < C.lineTargetFlow * 0.7);
        if (weak.length) tips.push(['droplet', t('Line {lines} delivered less water than the others. Check emitters and filters before the next cycle.', { lines: weak.join(', ') })]);
        if (t1 - t2 > 2) tips.push(['layers', t('Block D soil is {n}% drier than Block A. Consider adding about 10 minutes to line D.', { n: (t1 - t2).toFixed(0) })]);
        if (NL.levelOf('tank_level', c.tank_level) !== 'ok') tips.push(['gauge', t('Tank level is low. Delay non-essential irrigation and check the pump.')]);
        tips.push(['sun', t('{when}. Morning and evening cycles reduce evaporation losses.', { when: irr.text })]);
        body = `
        <div class="two-col">
          <div class="card center"><h3 class="card-h">${t('Tank level')}</h3>${NL.chart.ring(c.tank_level || 0, { size: 104, stroke: 10, color: '#3A8DDE', label: Math.round(c.tank_level || 0) + '%' })}<div class="muted small">${irr.text}</div></div>
          <div class="card"><h3 class="card-h">${t('Water quality')} ${NL.pill(ql, ql === 'ok' ? t('Good') : undefined)}</h3>
            ${q.map((m) => `<div class="qrow"><span>${t(C.metrics[m].label)}</span><b class="lvl-t-${NL.levelOf(m, c[m])}">${NL.fmt(c[m], m)} <small>${NL.unit(m)}</small></b></div>`).join('')}</div>
        </div>
        <div class="card"><div class="card-head"><h3>${t('Distribution by line')}</h3><span class="muted">${irr.now ? t('Live') : t('Last cycle')}</span></div>
          ${NL.chart.bars(C.farm.blocks.map((b) => ({ v: lines[b] || 0, label: t('Line {b}', { b }), color: (lines[b] || 0) < C.lineTargetFlow * 0.7 ? 'var(--sand)' : '#3A8DDE' })), { target: C.lineTargetFlow, values: true })}
          <div class="card-foot muted">${t('L/min per block line · target {n} L/min', { n: C.lineTargetFlow })}</div></div>
        <div class="card"><div class="card-head"><h3>${t('Consumption')}</h3><span class="muted">${t('{n} m³ this week', { n: week.toFixed(0) })}</span></div>
          ${NL.chart.bars(usage.map((u) => ({ v: u.m3, label: u.today ? t('Today') : weekday(u.date), hi: u.today, color: u.today ? '#3A8DDE' : '#BFDBF5' })), { values: true, dp: 1 })}</div>
        <div class="card tips"><h3 class="card-h">${ic('sparkles', 18)} ${t('Smart water recommendations')}</h3>${tips.map((x) => `<div class="tip">${ic(x[0], 18)}<span>${NL.esc(x[1])}</span></div>`).join('')}<div class="card-foot muted">${t('Rule-based recommendations · will improve with field data')}</div></div>`;
      }
      if (type === 'terra') {
        const env = S().current('TR-01');
        body = `
        <div class="env-strip">
          <div>${ic('thermo', 18)}<b>${NL.fmt(env.air_temp, 'air_temp')}°C</b><span>${t('Air')}</span></div>
          <div>${ic('droplet', 18)}<b>${NL.fmt(env.humidity, 'humidity')}%</b><span>${t('Humidity')}</span></div>
          <div>${ic('sun', 18)}<b>${NL.fmt(env.light, 'light')}</b><span>klux</span></div>
          <div>${ic('layers', 18)}<b>${NL.fmt(env.soil_temp, 'soil_temp')}°C</b><span>${t('Soil')}</span></div>
        </div>
        <div class="section-title"><h2>${t('Cultivation suitability by area')}</h2></div>
        ${devs.map((d) => suitCard(d.id, d)).join('')}`;
      }
      if (type === 'guard') {
        const gOf = (b) => C.devices.find((d) => d.type === 'guard' && d.block === b);
        const risks = C.farm.blocks.map((b) => ({ b, r: S().blockRisk(b), c: S().current(gOf(b).id) }));
        const hi = risks.filter((x) => x.r === 'high').length, med = risks.filter((x) => x.r === 'medium').length;
        const top = risks.slice().sort((a, b) => (b.c.activity || 0) - (a.c.activity || 0))[0];
        body = `
        <a class="card link-card g-cta" href="#/guard">${ic('cpu', 24)}<span><b>${t('Scan a tree with the GUARD device')}</b><small>${t('Real device over USB · Fast (2 min) or Thorough (15 min) scan')}</small></span>${ic('chevR', 18, 'flip')}</a>
        <p class="muted small">${t('The block overview below uses simulated data until GUARD readings are collected across the farm.')}</p>
        <div class="card guard-sum ${hi ? 'risk-high' : med ? 'risk-medium' : ''}">
          <div><b>${hi ? t('High') : med ? t('Medium') : t('Low')}</b><span>${t('Overall risk')}</span></div>
          <div><b>${C.farm.blocks.length * C.farm.palmsPerBlock}</b><span>${t('Palms covered')}</span></div>
          <div><b>${hi + med}</b><span>${t('Blocks to watch')}</span></div>
        </div>
        <div class="risk-grid">${risks.map((x) => `<a class="risk-tile risk-${x.r}" href="#/device/${gOf(x.b).id}">
          <b>${t('Block {b}', { b: x.b })}</b>${NL.pill(riskLvl(x.r), riskWord(x.r))}
          <span>${t('Activity {n}/100', { n: NL.fmt(x.c.activity, 'activity') })}</span><span>${t('Traps {n}', { n: NL.fmt(x.c.trap_count, 'trap_count') })}</span></a>`).join('')}</div>
        <div class="card"><div class="card-head"><h3>${t('Highest activity · Block {b}', { b: top.b })}</h3><span class="muted">24 h</span></div>
          ${NL.chart.line(S().history(gOf(top.b).id, 'activity'), { color: '#C0392B', min: 0, max: 100, thresholds: thresholdsOf(C.metrics.activity) })}</div>
        <a class="card link-card" href="#/course/rpw">${ic('book', 22)}<span><b>${t('Red palm weevil: know the signs')}</b><small>${t('NakhLink Academy · {n} lessons', { n: 3 })}</small></span>${ic('chevR', 18, 'flip')}</a>`;
      }
      return `<div class="module-hero" style="--c:${ty.color}"><span class="dh-icon">${ic(ty.icon, 26)}</span><div><h1>${ty.name}</h1><span>${t(ty.focus)}</span></div></div>
        ${body}
        <div class="section-title"><h2>${t('Devices')}</h2></div>
        <div class="list">${devs.map(deviceRow).join('')}</div>`;
    },
  };

  /* ---------- ALERTS ---------- */
  NL.routes.alerts = {
    tab: 'home', live: true, back: '#/', title: 'Alerts',
    render() {
      const all = S().alerts();
      const f = NL.ui.alertFilter;
      const groups = { open: all.filter((a) => a.status !== 'resolved'), resolved: all.filter((a) => a.status === 'resolved'), all };
      const rank = { critical: 0, warning: 1, info: 2 };
      const sorted = groups[f].slice().sort((a, b) => (a.status === 'resolved') - (b.status === 'resolved') || rank[a.severity] - rank[b.severity] || b.created - a.created);
      return `<div class="page-head"><h1>${t('Alerts')}</h1><p class="muted">${t('Intelligent alerts from AQUA, TERRA and GUARD')}</p></div>
        <div class="chips">${[['open', 'Open'], ['resolved', 'Resolved'], ['all', 'All']].map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-act="alertFilter" data-arg="${k}">${t(l)} <span>${groups[k].length}</span></button>`).join('')}</div>
        <div class="list">${sorted.map(NL.alertRow).join('') || NL.empty('check', t('Nothing here'), f === 'open' ? t('No open alerts. Your farm looks good.') : t('No alerts yet.'))}</div>`;
    },
  };
  NL.actions.alertFilter = (k) => { NL.ui.alertFilter = k; NL.render(); };
})();
