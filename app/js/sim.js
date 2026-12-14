/* NakhLink — device simulator & alert engine
 *
 * Until the AQUA / TERRA / GUARD hardware exists, this module plays the part
 * of the devices. It produces realistic-looking readings (daily temperature
 * cycles, irrigation windows, tank refills…) and lets you trigger demo
 * scenarios such as a red palm weevil detection or a water leak.
 *
 * When real hardware is ready, replace this module with one that reads device
 * messages from the backend (see docs/data-model.md). The rest of the app only
 * talks to NL.sim through the functions exported at the bottom of this file.
 */
(function () {
  const NL = window.NL;
  const C = NL.config;
  const MIN = 60 * 1000;
  const STEP = C.historyStepMin * MIN;

  /* ---------- helpers ---------- */
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967296;
  }
  // Stable noise: same value for the same key + time bucket (so history doesn't jump around)
  const noise = (key, t, amp) => (hash(key + ':' + Math.floor(t / STEP)) - 0.5) * 2 * amp;
  const jitter = (amp) => (Math.random() - 0.5) * 2 * amp;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hourOf = (t) => { const d = new Date(t); return d.getHours() + d.getMinutes() / 60; };
  const wave = (h, peak, amp) => amp * Math.sin(((h - peak + 6) / 24) * 2 * Math.PI);
  function interp(keys, h) {
    for (let i = 0; i < keys.length - 1; i++) {
      const [h0, v0] = keys[i], [h1, v1] = keys[i + 1];
      if (h >= h0 && h <= h1) return v0 + ((v1 - v0) * (h - h0)) / (h1 - h0);
    }
    return keys[0][1];
  }
  const irrigatingAt = (t) => { const h = hourOf(t); return C.irrigationWindows.some(([a, b]) => h >= a && h < b); };

  // Daily shapes (hour → value)
  const TANK = [[0, 80], [4, 92], [5, 90], [7, 62], [12, 78], [16, 86], [17, 84], [19, 56], [24, 80]];
  const SOIL = [[0, 23], [5, 19], [7, 30], [12, 25], [17, 20], [19, 31], [24, 23]];

  /* ---------- state ---------- */
  const state = {
    started: Date.now(),
    events: [],          // active demo scenarios
    alerts: [],
    dismissed: {},       // alert keys the farmer resolved while the condition persists
    devices: {},         // status: battery, rssi, online, lastSeen
    current: {},         // latest readings per device
    lines: {},           // latest per-line flow (AQ-02)
    listeners: { tick: [], alert: [] },
    randomEvents: false,
    timer: null,
  };

  C.devices.forEach((d, i) => {
    state.devices[d.id] = {
      battery: d.id === 'GD-06' ? 18 : Math.round(62 + hash(d.id) * 36),
      rssi: -Math.round(55 + hash(d.id + 'r') * 30),
      online: true,
      lastSeen: Date.now(),
      firmware: 'sim-0.1.' + (i + 1),
    };
  });

  /* ---------- event effects ---------- */
  const RAMP = 12 * 1000; // scenarios ramp up over ~12 s so you can watch them develop
  const progress = (e, t) => clamp((t - e.start) / RAMP, 0, 1);
  const activeEvents = (t) => state.events.filter((e) => t >= e.start && (!e.end || t <= e.end));

  function lineFlowAt(line, t, live) {
    let v = irrigatingAt(t) ? C.lineTargetFlow + noise('L' + line, t, 1.2) : 0;
    for (const e of activeEvents(t)) {
      const p = progress(e, t);
      if (e.type === 'leak' && e.target === line && !irrigatingAt(t)) v += 6.5 * p;
      if (e.type === 'clog' && e.target === line && irrigatingAt(t)) v *= 1 - 0.55 * p;
    }
    if (live && v > 0) v += jitter(0.4);
    return Math.max(0, v);
  }
  function linesAt(t, live) {
    const out = {};
    C.farm.blocks.forEach((b) => (out[b] = lineFlowAt(b, t, live)));
    return out;
  }

  function baseValue(d, m, t) {
    const h = hourOf(t), k = d.id + m;
    switch (m) {
      case 'tank_level': return interp(TANK, h) + noise(k, t, 1.5);
      case 'tds': return 1850 + noise(k, t, 60);
      case 'ph': return 7.6 + noise(k, t, 0.08);
      case 'turbidity': return 1.6 + noise(k, t, 0.3);
      case 'water_temp': return 24 + wave(h, 15, 2.5) + noise(k, t, 0.3);
      case 'flow_total': { const l = linesAt(t); return Object.values(l).reduce((a, b) => a + b, 0); }
      case 'soil_moisture':
        if (d.block === 'N1') return 7 + noise(k, t, 0.6);
        return interp(SOIL, h) + (d.block === 'D' ? -3 : 0) + noise(k, t, 0.8);
      case 'soil_ec': return ({ A: 3.2, D: 4.6, N1: 9.4 })[d.block] + noise(k, t, 0.15);
      case 'soil_temp': return 21 + wave(h, 16, 3) + noise(k, t, 0.3);
      case 'air_temp': return 22 + wave(h, 14, 7) + noise(k, t, 0.4);
      case 'humidity': return 55 - wave(h, 14, 18) + noise(k, t, 2);
      case 'light': return h > 6.5 && h < 17.5 ? 85 * Math.sin((Math.PI * (h - 6.5)) / 11) + noise(k, t, 3) : 0;
      case 'activity': return (d.block === 'E' ? 22 : 8) + noise(k, t, 4);
      case 'trap_count': return d.block === 'E' ? 4 : Math.round(hash(k + Math.floor(t / (6 * 60 * MIN))) * 1.4);
    }
    return 0;
  }

  function applyEvents(d, m, t, v) {
    for (const e of activeEvents(t)) {
      const p = progress(e, t);
      switch (e.type) {
        case 'weevil':
          if (d.block === e.target && m === 'activity') v += 72 * p;
          if (d.block === e.target && m === 'trap_count') v += Math.round(6 * p);
          break;
        case 'salinity':
          if (d.id === 'AQ-01' && m === 'tds') v += 3600 * p;
          break;
        case 'lowtank':
          if (d.id === 'AQ-01' && m === 'tank_level') v = v * (1 - p) + 11 * p;
          break;
        case 'leak':
          if (d.id === 'AQ-01' && m === 'tank_level') v -= 22 * p;
          break;
      }
    }
    return v;
  }

  function valueAt(d, m, t, live) {
    let v = applyEvents(d, m, t, baseValue(d, m, t));
    const def = C.metrics[m];
    if (live && m !== 'trap_count' && m !== 'flow_total') v += jitter(Math.abs(v) * 0.004 + (def.dp ? 0.02 : 0.2));
    if (def.min !== undefined) v = Math.max(def.min, v);
    if (def.max !== undefined) v = Math.min(def.max, v);
    return Math.max(0, v);
  }

  /* ---------- sampling ---------- */
  function sample(now) {
    C.devices.forEach((d) => {
      const st = state.devices[d.id];
      const off = activeEvents(now).some((e) => e.type === 'offline' && e.target === d.id && progress(e, now) >= 1);
      st.online = !off;
      if (!st.online) return;
      st.lastSeen = now;
      st.rssi = clamp(st.rssi + Math.round(jitter(2)), -95, -45);
      const cur = (state.current[d.id] = state.current[d.id] || {});
      if (d.lines) {
        state.lines = linesAt(now, true);
        cur.flow_total = Object.values(state.lines).reduce((a, b) => a + b, 0);
      }
      d.metrics.forEach((m) => { if (m !== 'flow_total') cur[m] = valueAt(d, m, now, true); });
    });
  }

  function history(deviceId, metric) {
    const d = C.devices.find((x) => x.id === deviceId);
    const now = Date.now();
    const end = Math.floor(now / STEP) * STEP;
    const pts = [];
    for (let i = C.historyPoints - 1; i >= 1; i--) {
      const t = end - (i - 1) * STEP - STEP;
      pts.push({ t, v: valueAt(d, metric, t, false) });
    }
    const cur = state.current[deviceId] && state.current[deviceId][metric];
    pts.push({ t: now, v: cur !== undefined ? cur : valueAt(d, metric, now, false) });
    return pts;
  }

  // Litres used per day (integrates line flow in 10-minute steps)
  const dayCache = {};
  function litresBetween(t0, t1) {
    let total = 0;
    for (let t = t0; t < t1; t += 10 * MIN) {
      const l = linesAt(t);
      total += Object.values(l).reduce((a, b) => a + b, 0) * 10;
    }
    return total;
  }
  function dailyUsage(days) {
    const out = [];
    const today = new Date(); today.setHours(0, 0, 0, 0);
    for (let i = days - 1; i >= 0; i--) {
      const start = today.getTime() - i * 24 * 60 * MIN;
      const key = new Date(start).toDateString();
      let litres;
      if (i === 0) litres = litresBetween(start, Date.now());
      else {
        if (dayCache[key] === undefined) dayCache[key] = litresBetween(start, start + 24 * 60 * MIN) * (0.94 + hash(key) * 0.12);
        litres = dayCache[key];
      }
      out.push({ date: new Date(start), m3: litres / 1000, today: i === 0 });
    }
    return out;
  }

  // Average flow per line during the most recent irrigation cycle
  function lastCycleLineAverages() {
    const now = Date.now();
    const sums = {}, counts = {};
    let found = false;
    for (let t = now; t > now - 24 * 60 * MIN; t -= 10 * MIN) {
      if (irrigatingAt(t)) {
        found = true;
        const l = linesAt(t);
        for (const b in l) { sums[b] = (sums[b] || 0) + l[b]; counts[b] = (counts[b] || 0) + 1; }
      } else if (found) break;
    }
    const out = {};
    C.farm.blocks.forEach((b) => (out[b] = counts[b] ? sums[b] / counts[b] : 0));
    return out;
  }

  /* ---------- alert rules ---------- */
  const fmt = (v, m) => { const d = C.metrics[m]; return v.toFixed(d.dp) + (d.unit && d.unit !== '/100' ? ' ' + d.unit : ''); };
  const M = (k, v) => ({ k, v }); // translatable message: key + variables
  const locOf = (d) => (d.block === 'N1' ? M('Plot N1') : d.block ? M('Block {b}', { b: d.block }) : M(d.location));
  const deviceById = (id) => C.devices.find((d) => d.id === id);

  const TEXT = {
    tank_level: { low: true, title: 'Low water tank level', event: 'lowtank',
      actions: ['Check that the well pump is running', 'Delay non-essential irrigation', 'Inspect the main line for leaks'] },
    tds: { title: 'High irrigation water salinity', event: 'salinity',
      actions: ['Avoid irrigating young palms and offshoots with this water', 'Take a water sample to confirm the reading', 'Blend with a lower-salinity source if one is available'] },
    ph: { title: 'Water pH out of range',
      actions: ['Re-test the water to confirm', 'Check the source and any treatment system'] },
    turbidity: { title: 'Cloudy irrigation water',
      actions: ['Check and clean the filters', 'Flush the irrigation lines'] },
    soil_moisture: { low: true, title: 'Dry soil detected',
      actions: ['Check the irrigation line for this block', 'Consider an extra irrigation cycle'] },
    soil_ec: { title: 'High soil salinity',
      actions: ['Leach the soil with good-quality water before planting', 'Prefer salt-tolerant varieties for this area', 'Re-measure after leaching'] },
    activity: { title: 'Possible red palm weevil activity', warnTitle: 'Unusual trunk activity', event: 'weevil',
      actions: ['Inspect the flagged palm and its neighbours for holes, oozing brown fluid and chewed fibres', 'Do not move offshoots or fronds out of this block until inspected', 'Report a confirmed infestation to the local agriculture authority (e.g. ADAFSA)', 'Mark the result of your inspection in the app'] },
    trap_count: { title: 'Weevil trap captures rising', event: 'weevil',
      actions: ['Check and service the pheromone traps in this block', 'Inspect palms near the trap', 'Keep watching GUARD readings for this block'] },
  };

  function thresholdCheck(m, v) {
    const t = C.metrics[m];
    if (t.critAbove !== undefined && v > t.critAbove) return ['critical', t.critAbove, 'above'];
    if (t.critBelow !== undefined && v < t.critBelow) return ['critical', t.critBelow, 'below'];
    if (t.warnAbove !== undefined && v > t.warnAbove) return ['warning', t.warnAbove, 'above'];
    if (t.warnBelow !== undefined && v < t.warnBelow) return ['warning', t.warnBelow, 'below'];
    return null;
  }

  function evaluate() {
    const conds = {};
    const now = Date.now();
    C.devices.forEach((d) => {
      const st = state.devices[d.id];
      const cur = state.current[d.id] || {};
      if (!st.online) {
        conds['offline:' + d.id] = { rule: 'offline', deviceId: d.id, severity: 'warning', title: M('Device offline'),
          message: M('{id} ({name}) has not reported since {time}.', { id: d.id, name: M(d.name), time: new Date(st.lastSeen).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }),
          actions: [M('Check the device power and battery'), M('Check wireless coverage at the device location'), M('Restart the device')], event: 'offline' };
        return;
      }
      if (st.battery < 20) {
        conds['battery:' + d.id] = { rule: 'battery', deviceId: d.id, severity: 'info', title: M('Low device battery'),
          message: M('{id} battery is at {pct}%.', { id: d.id, pct: st.battery }), actions: [M('Replace or recharge the battery soon')] };
      }
      d.metrics.forEach((m) => {
        const tx = TEXT[m];
        if (!tx || cur[m] === undefined) return;
        if (m === 'soil_moisture' && d.block === 'N1') return; // unplanted plot
        const r = thresholdCheck(m, cur[m]);
        if (!r) return;
        let [sev, thr, dir] = r;
        const title = M(sev === 'warning' && tx.warnTitle ? tx.warnTitle : tx.title);
        const message = M(dir === 'above' ? '{metric} at {loc} is {value}, above the {limit} limit.' : '{metric} at {loc} is {value}, below the {limit} limit.',
          { metric: M(C.metrics[m].label), loc: locOf(d), value: fmt(cur[m], m), limit: fmt(thr, m) });
        const c = { rule: m, deviceId: d.id, severity: sev, title, message, actions: tx.actions.map((a) => M(a)), event: tx.event, block: d.block };
        if (m === 'soil_ec' && d.block === 'N1') {
          c.severity = 'info'; c.title = M('Plot N1: soil salinity limits suitability');
          c.message = M('Soil EC in the expansion plot is {value}. Planting here would need soil preparation first.', { value: fmt(cur[m], m) });
        }
        if (m === 'activity' || m === 'trap_count') {
          const ev = activeEvents(now).find((e) => e.type === 'weevil' && e.target === d.block);
          if (ev) { c.palm = ev.palm; if (m === 'activity') c.message = M('GUARD sensors near palm {palm} (Block {b}) detect sustained feeding-like activity ({value}/100).', { palm: ev.palm, b: d.block, value: fmt(cur[m], m) }); }
        }
        conds[m + ':' + d.id] = c;
      });
      if (d.lines) {
        const leaking = Object.entries(state.lines).filter(([, f]) => f > 2 && !irrigatingAt(now));
        leaking.forEach(([b, f]) => {
          conds['leak:' + b] = { rule: 'leak', deviceId: d.id, severity: 'critical', block: b, title: M('Possible leak on line {b}', { b }),
            message: M('Water is flowing on line {b} ({flow} L/min) outside the irrigation schedule.', { b, flow: f.toFixed(1) }),
            actions: [M('Close the valve for line {b}', { b }), M('Walk the line to find the leak'), M('Repair it and confirm the flow returns to zero')], event: 'leak' };
        });
        const avg = lastCycleLineAverages();
        const vals = Object.values(avg).filter((v) => v > 0).sort((a, b) => a - b);
        const median = vals.length ? vals[Math.floor(vals.length / 2)] : 0;
        Object.entries(avg).forEach(([b, v]) => {
          if (median > 0 && v < median * 0.7) {
            conds['uneven:' + b] = { rule: 'uneven', deviceId: d.id, severity: 'warning', block: b, title: M('Uneven irrigation on line {b}', { b }),
              message: M('Line {b} delivered {flow} L/min in the last cycle, {pct}% less than the other lines.', { b, flow: v.toFixed(1), pct: Math.round((1 - v / median) * 100) }),
              actions: [M('Check emitters and filters on line {b}', { b }), M('Flush line {b}', { b }), M('Compare with soil moisture in Block {b}', { b })], event: 'clog' };
          }
        });
      }
    });

    // reconcile
    Object.entries(conds).forEach(([key, c]) => {
      if (state.dismissed[key]) return;
      const existing = state.alerts.find((a) => a.key === key && a.status !== 'resolved');
      if (existing) {
        const escalated = rank(c.severity) > rank(existing.severity);
        Object.assign(existing, c, { updated: now });
        if (escalated) { existing.status = 'active'; emit('alert', existing); }
      } else {
        const a = Object.assign({ id: 'AL-' + Math.random().toString(36).slice(2, 8).toUpperCase(), key, status: 'active', created: now, updated: now }, c);
        state.alerts.unshift(a);
        emit('alert', a);
      }
    });
    state.alerts.forEach((a) => {
      if (a.status !== 'resolved' && !conds[a.key] && !a.historic) {
        a.status = 'resolved'; a.resolvedAt = now; a.resolution = M('Readings returned to normal');
      }
    });
    Object.keys(state.dismissed).forEach((k) => { if (!conds[k]) delete state.dismissed[k]; });
  }
  const rank = (s) => ({ info: 0, warning: 1, critical: 2 })[s];

  /* ---------- scenarios ---------- */
  const SCENARIOS = {
    weevil:   { label: 'Red palm weevil detection', desc: 'GUARD detects feeding activity inside a palm trunk', icon: 'shield' },
    leak:     { label: 'Water leak',                desc: 'Water flows on an irrigation line outside the schedule', icon: 'droplet' },
    salinity: { label: 'Salinity spike',            desc: 'Irrigation water salinity (TDS) rises above safe limits', icon: 'activity' },
    lowtank:  { label: 'Low tank level',            desc: 'The water tank drains below the critical level', icon: 'gauge' },
    clog:     { label: 'Blocked irrigation line',   desc: 'One block received much less water in the last cycle', icon: 'layers' },
    offline:  { label: 'Device goes offline',       desc: 'A TERRA soil station stops reporting', icon: 'wifi' },
  };

  function trigger(type) {
    const now = Date.now();
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const e = { id: 'EV-' + Math.random().toString(36).slice(2, 7), type, start: now };
    if (type === 'weevil') { e.target = pick(['B', 'C', 'D', 'F']); e.palm = e.target + '-' + (10 + Math.floor(Math.random() * 60)); }
    if (type === 'leak') e.target = pick(['A', 'C', 'F']);
    if (type === 'clog') { e.target = pick(['B', 'D', 'E']); e.start = now - 14 * 60 * MIN; }
    if (type === 'offline') { e.target = 'TR-02'; e.start = now - RAMP; }
    state.events = state.events.filter((x) => !(x.type === type && !x.end));
    state.events.push(e);
    tick();
    return e;
  }

  function endEventFor(alert) {
    const now = Date.now();
    state.events.forEach((e) => {
      if (e.end || e.type !== alert.event) return;
      if (e.type === 'weevil' && e.target !== alert.block) return;
      if ((e.type === 'leak' || e.type === 'clog') && e.target !== alert.block) return;
      if (e.type === 'offline' && e.target !== alert.deviceId) return;
      e.end = now;
    });
    state.events = state.events.filter((e) => !e.end || now - e.end < 60 * MIN);
  }

  /* ---------- alert actions (from the app) ---------- */
  function acknowledge(id) {
    const a = state.alerts.find((x) => x.id === id);
    if (a && a.status === 'active') { a.status = 'acknowledged'; a.ackAt = Date.now(); }
  }
  function resolve(id, note) {
    const a = state.alerts.find((x) => x.id === id);
    if (!a) return;
    a.status = 'resolved'; a.resolvedAt = Date.now(); a.resolution = M(note || 'Marked as resolved by farmer');
    if (a.event) endEventFor(a);
    state.dismissed[a.key] = true;
    tick();
  }
  function resetAll() {
    state.events = [];
    state.alerts = state.alerts.filter((a) => a.historic);
    state.dismissed = {};
    tick();
  }

  /* ---------- loop ---------- */
  function emit(name, payload) { state.listeners[name].forEach((fn) => { try { fn(payload); } catch (e) { console.error(e); } }); }
  function tick() {
    const now = Date.now();
    if (state.randomEvents && Math.random() < 0.012) {
      const types = Object.keys(SCENARIOS).filter((t) => !state.events.some((e) => e.type === t && !e.end));
      if (types.length) trigger(types[Math.floor(Math.random() * types.length)]);
    }
    sample(now);
    evaluate();
    emit('tick', now);
  }

  function seedHistory() {
    const now = Date.now();
    const H = 60 * MIN;
    state.alerts.push(
      { id: 'AL-H1', key: 'h1', historic: true, rule: 'tank_level', deviceId: 'AQ-01', severity: 'warning', title: M('Low water tank level'),
        message: M('{metric} at {loc} is {value}, below the {limit} limit.', { metric: M('Tank level'), loc: M('Well & tank'), value: '27 %', limit: '30 %' }), actions: TEXT.tank_level.actions.map((a) => M(a)),
        status: 'resolved', created: now - 26 * H, resolvedAt: now - 24 * H, resolution: M('Pump restarted by farmer') },
      { id: 'AL-H2', key: 'h2', historic: true, rule: 'turbidity', deviceId: 'AQ-01', severity: 'warning', title: M('Cloudy irrigation water'),
        message: M('{metric} at {loc} is {value}, above the {limit} limit.', { metric: M('Turbidity'), loc: M('Well & tank'), value: '6.2 NTU', limit: '5.0 NTU' }), actions: TEXT.turbidity.actions.map((a) => M(a)),
        status: 'resolved', created: now - 52 * H, resolvedAt: now - 49 * H, resolution: M('Filters cleaned') }
    );
  }

  function start() {
    seedHistory();
    sample(Date.now());
    evaluate();
    state.timer = setInterval(tick, C.tickMs);
  }

  /* ---------- derived summaries used by the UI ---------- */
  function healthScore() {
    const w = { critical: 22, warning: 8, info: 2 };
    const pen = state.alerts.filter((a) => a.status !== 'resolved').reduce((s, a) => s + w[a.severity], 0);
    return clamp(100 - pen, 0, 100);
  }
  function blockRisk(block) {
    const g = C.devices.find((d) => d.type === 'guard' && d.block === block);
    const cur = (g && state.current[g.id]) || {};
    const act = cur.activity || 0, traps = cur.trap_count || 0;
    if (act > C.metrics.activity.critAbove || traps > C.metrics.trap_count.critAbove) return 'high';
    if (act > C.metrics.activity.warnAbove || traps > C.metrics.trap_count.warnAbove) return 'medium';
    return 'low';
  }
  function suitability(deviceId) {
    const c = state.current[deviceId] || {};
    const ec = c.soil_ec || 0;
    // Salinity score = expected relative yield from FAO data for date palm: 100 − 3.6 × (ECe − 4.0)
    const factors = [
      { name: 'Soil salinity', score: clamp(100 - 3.6 * Math.max(0, ec - 4), 0, 100), detail: `${ec.toFixed(1)} dS/m` },
      { name: 'Water access', score: deviceId === 'TR-03' ? 40 : 92, detail: M(deviceId === 'TR-03' ? 'No irrigation line yet' : 'On irrigation network') },
      { name: 'Soil temperature', score: clamp(100 - Math.abs((c.soil_temp || 22) - 24) * 4, 0, 100), detail: `${(c.soil_temp || 0).toFixed(1)} °C` },
      { name: 'Drainage (sandy soil)', score: 85, detail: M('From site survey') },
    ];
    const score = Math.round(factors.reduce((s, f) => s + f.score, 0) / factors.length);
    const rating = score >= 85 ? 'Highly suitable' : score >= 65 ? 'Suitable with preparation' : 'Not recommended yet';
    return { score, rating, factors };
  }

  NL.sim = {
    start, tick, trigger, acknowledge, resolve, resetAll,
    on: (name, fn) => state.listeners[name].push(fn),
    get state() { return state; },
    scenarios: SCENARIOS,
    device: deviceById,
    status: (id) => state.devices[id],
    current: (id) => state.current[id] || {},
    lines: () => state.lines,
    history, dailyUsage, lastCycleLineAverages, healthScore, blockRisk, suitability,
    irrigatingNow: () => irrigatingAt(Date.now()),
    alerts: () => state.alerts,
    activeAlerts: () => state.alerts.filter((a) => a.status !== 'resolved'),
    activeEvents: () => activeEvents(Date.now()),
    setRandomEvents: (on) => (state.randomEvents = !!on),
    thresholdCheck,
  };
})();
