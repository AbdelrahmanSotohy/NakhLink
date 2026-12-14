/* NakhLink — GUARD scanner (real device over USB)
 *
 * Connects to the GUARD device with the USB cable using the browser's Web
 * Serial support (Chrome or Edge on a laptop). No Wi-Fi, no Bluetooth, no
 * internet and no accounts: data stays on the cable, this computer and this
 * browser. Messages are one JSON object per line (docs/guard-protocol.md).
 *
 * Everything shown here comes from the device. Nothing is simulated: if the
 * device is not connected, the page says so.
 */
(function () {
  const NL = window.NL;
  const t = (k, v) => NL.t(k, v);
  const ic = (n, s, c) => NL.icon(n, s, c);
  const esc = (x) => NL.esc(x);
  const num = (x, dp = 0) => (Number.isFinite(Number(x)) ? Number(x).toFixed(dp) : '—');
  const ID_OK = /^[A-Za-z0-9_-]{1,40}$/;

  const G = (NL.guardLink = {
    supported: typeof navigator !== 'undefined' && 'serial' in navigator,
    port: null, reader: null, writer: null, closed: null,
    connected: false, connecting: false,
    status: null, progress: null, result: null,
    lastMsg: 0, levels: [], pingTimer: null, error: '',
  });
  Object.assign(NL.ui, { guardBlock: 'A', guardPalm: 1, guardMode: 'fast' });

  /* ---------- history (this browser only) ---------- */
  const history = () => NL.store.get('guardScans', []);
  function saveResult(r) {
    const list = history();
    if (list.some((x) => x.scan_id === r.scan_id && x.device_id === r.device_id)) return false;   // never duplicate
    const keep = {};
    ['device_id', 'scan_id', 'tree_id', 'outcome', 'reason', 'mode', 'duration_s', 'usable_recording_s', 'noisy_s', 'clipped_s',
      'missing_s', 'candidate_bursts', 'bursts_per_usable_min', 'rate_lower_bound_per_min', 'threshold_per_min', 'usable_periods', 'active_periods',
      'median_filtered_rms_adc', 'actual_sample_rate_hz', 'dropped_samples',
      'band_low_hz', 'band_high_hz', 'fw'].forEach((k) => { if (r[k] !== undefined) keep[k] = typeof r[k] === 'string' ? r[k].slice(0, 60) : r[k]; });
    keep.saved_at = Date.now();
    keep.experimental = true;
    NL.store.set('guardScans', [keep].concat(list).slice(0, 300));
    return true;
  }

  /* ---------- serial link ---------- */
  async function send(obj) {
    if (!G.writer) return;
    try { await G.writer.write(new TextEncoder().encode(JSON.stringify(obj) + '\n')); }
    catch (e) { G.error = t('Could not send to GUARD. Check the cable.'); refresh(); }
  }

  function handle(msg) {
    if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;
    G.lastMsg = Date.now();
    if (msg.type === 'status') {
      G.status = msg;
      pushLevel(msg.level);
      if (msg.state !== 'scanning') G.progress = null;
      if (msg.error) NL.toast(esc(errorText(msg.error)), 'warning');
    } else if (msg.type === 'progress') {
      G.progress = msg;
      pushLevel(msg.live_level);
    } else if (msg.type === 'result') {
      if (!ID_OK.test(String(msg.scan_id || ''))) return;
      G.result = msg;
      if (saveResult(msg)) NL.toast(`${ic('shield', 16)} ${t('GUARD scan saved for tree {tree}', { tree: esc(msg.tree_id) })}`);
      send({ cmd: 'ack', scan_id: msg.scan_id });
    }
    refresh();
  }
  function pushLevel(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return;
    G.levels.push(n);
    if (G.levels.length > 120) G.levels.shift();
  }

  async function readLoop() {
    const decoder = new TextDecoderStream();
    G.closed = G.port.readable.pipeTo(decoder.writable).catch(() => {});
    G.reader = decoder.readable.getReader();
    let buf = '';
    try {
      for (;;) {
        const { value, done } = await G.reader.read();
        if (done) break;
        buf += value;
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim();
          buf = buf.slice(i + 1);
          if (line[0] === '{') { try { handle(JSON.parse(line)); } catch (e) { /* ignore broken line */ } }
        }
        if (buf.length > 8192) buf = '';
      }
    } catch (e) { /* device unplugged */ }
    markDisconnected();
  }

  function markDisconnected() {
    if (!G.connected && !G.port) return;
    clearInterval(G.pingTimer);
    G.connected = false;
    G.port = G.reader = G.writer = null;
    refresh();
  }

  G.connect = async function () {
    if (!G.supported || G.connecting) return;
    G.error = '';
    G.connecting = true; refresh();
    try {
      // Espressif's USB ID (ESP32-C3 built-in USB) so only GUARD-type boards are listed
      G.port = await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x303a }] });
      await G.port.open({ baudRate: 115200 });
      G.writer = G.port.writable.getWriter();
      G.connected = true;
      G.status = G.progress = null;
      G.levels = [];
      readLoop();
      send({ cmd: 'ping' });
      G.pingTimer = setInterval(() => send({ cmd: 'ping' }), 3000);
    } catch (e) {
      G.port = null;
      if (e && e.name === 'NotFoundError') G.error = '';                       // chooser closed
      else if (e && e.name === 'SecurityError') G.error = t('This view does not allow USB access. Open the app from its folder in Chrome or Edge.');
      else G.error = t('Could not open GUARD: {msg}', { msg: (e && e.message) || '' });
    }
    G.connecting = false;
    refresh();
  };

  G.disconnect = async function () {
    clearInterval(G.pingTimer);
    try { if (G.reader) await G.reader.cancel(); } catch (e) {}
    try { if (G.closed) await G.closed; } catch (e) {}
    try { if (G.writer) { G.writer.releaseLock(); } } catch (e) {}
    try { if (G.port) await G.port.close(); } catch (e) {}
    markDisconnected();
  };

  if (G.supported) navigator.serial.addEventListener('disconnect', (e) => { if (e.target === G.port) markDisconnected(); });

  function refresh() { if (location.hash.startsWith('#/guard') && NL.render) NL.render(); }

  /* ---------- text ---------- */
  function errorText(code) {
    const m = {
      busy: () => t('GUARD is already running another scan.'),
      already_running: () => t('This scan is already running.'),
      invalid_id: () => t('Invalid tree or scan ID.'),
      invalid_duration: () => t('Invalid scan length.'),
      bad_json: () => t('GUARD could not read a message.'),
      unknown_cmd: () => t('GUARD did not recognise a command.'),
    };
    return m[code] ? m[code]() : t('GUARD reported: {code}', { code });
  }
  function outcomeView(o, reason) {
    if (o === 'suspicious_activity') return { lvl: 'warning', title: t('Suspicious acoustic activity'), text: t('Repeat the scan or request a specialist inspection.') };
    if (o === 'no_suspicious_activity') return { lvl: 'ok', title: t('No suspicious activity detected'), text: t('Infestation cannot be ruled out.') };
    if (reason === 'weak_evidence_scan_longer' || reason === 'activity_not_consistent')
      return { lvl: 'ack', title: t('Inconclusive'), text: t('Some activity, but not enough evidence yet. Scan again.') };
    return { lvl: 'ack', title: t('Inconclusive'), text: t('Not enough usable signal. Check the contact and scan again.') };
  }
  function reasonText(r) {
    const m = {
      below_experimental_threshold: () => t('Burst activity stayed below the experimental threshold.'),
      repeated_impulse_activity: () => t('Repeated impulse-like vibrations were recorded.'),
      excessive_noise: () => t('Too much background noise (wind, rain or machinery).'),
      signal_clipping: () => t('The signal was too strong and clipped. Check the sensor mounting.'),
      acquisition_dropouts: () => t('Too many samples were lost during recording.'),
      no_signal_check_contact: () => t('No signal from the sensor. Check the contact and wiring.'),
      weak_evidence_scan_longer: () => t('Some activity was recorded, but not enough to be 80% confident. Run a Thorough scan.'),
      activity_not_consistent: () => t('Activity came in one short moment instead of throughout the scan (a knock, gust or drop?). Scan again.'),
    };
    return m[r] ? m[r]() : esc(r || '');
  }
  const modeName = (m) => (m === 'thorough' ? t('Thorough (15 min)') : m === 'fast' ? t('Fast (2 min)') : m === 'demo' ? t('Demo') : t('Standard'));
  const mmss = (s) => { s = Math.max(0, Math.round(Number(s) || 0)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

  function levelGraph() {
    if (G.levels.length < 2) return `<div class="g-graph empty">${t('Waiting for vibration data…')}</div>`;
    const max = Math.max(5, ...G.levels);
    const w = 300, h = 60;
    const d = G.levels.map((v, i) => `${i ? 'L' : 'M'}${(i / (G.levels.length - 1)) * w} ${h - 4 - (v / max) * (h - 8)}`).join(' ');
    return `<svg class="g-graph" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" dir="ltr" role="img" aria-label="${t('Live vibration level')}"><path d="${d}" fill="none" stroke="#C0392B" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
  }

  function resultCard(r, compact) {
    const v = outcomeView(r.outcome, r.reason);
    return `<div class="card g-result g-${v.lvl}">
      <div class="card-head"><h3>${ic('shield', 18)} ${v.title}</h3>${NL.pill('sim', t('Experimental'))}</div>
      <p class="lead">${v.text}</p>
      <p class="muted small">${reasonText(r.reason)}</p>
      ${compact ? '' : `<div class="kv">
        <div><span>${t('Tree')}</span><b>${esc(r.tree_id)}</b></div>
        <div><span>${t('Mode')}</span><b>${modeName(r.mode)}</b></div>
        <div><span>${t('Usable recording')}</span><b dir="ltr">${num(r.usable_recording_s)} / ${num(r.duration_s)} s</b></div>
        <div><span>${t('Candidate bursts')}</span><b dir="ltr">${num(r.candidate_bursts)} (${num(r.bursts_per_usable_min, 2)}/min)</b></div>
        ${r.rate_lower_bound_per_min !== undefined ? `<div><span>${t('Rate, 80% lower bound')}</span><b dir="ltr">${num(r.rate_lower_bound_per_min, 2)} / ${num(r.threshold_per_min, 1)} /min</b></div>
        <div><span>${t('Active 30 s periods')}</span><b dir="ltr">${num(r.active_periods)} / ${num(r.usable_periods)}</b></div>` : ''}
        <div><span>${t('Rejected seconds')}</span><b dir="ltr">${t('noise {a} · clipped {b} · gaps {c}', { a: num(r.noisy_s), b: num(r.clipped_s), c: num(r.missing_s) })}</b></div>
        <div><span>${t('Sample rate')}</span><b dir="ltr">${num(r.actual_sample_rate_hz)} Hz</b></div>
      </div>`}
      ${r.outcome === 'suspicious_activity' ? `<p class="muted small">${t('GUARD is at least 80% statistically confident this activity is real and not chance. That is not the same as 80% certainty of infestation, which needs testing on inspected palms.')}</p>` : ''}
      <p class="muted small">${t('Experimental screening only. This is not a diagnosis: confirm with an inspection by a specialist or ADAFSA.')}</p>
    </div>`;
  }

  /* ---------- page ---------- */
  NL.routes.guard = {
    tab: 'farm', back: '#/module/guard', title: 'GUARD scanner',
    render() {
      const st = G.status, pr = G.progress;
      const scanning = st && st.state === 'scanning';
      const stale = G.connected && G.lastMsg && Date.now() - G.lastMsg > 6000;
      const tree = `${NL.ui.guardBlock}-${NL.ui.guardPalm}`;
      const hist = history();
      const treeHist = hist.filter((h) => h.tree_id === tree);
      const level = st ? Number(pr ? pr.live_level : st.level) || 0 : 0;
      const levelPct = Math.min(100, (Math.log10(1 + level) / Math.log10(401)) * 100);
      const noSignal = st && Number(st.raw_sd) < 0.5;

      let body = '';
      if (!G.supported) {
        body = `<div class="card g-warn">${ic('info', 20)}<div><b>${t('USB connection is not available here')}</b>
          <p>${t('Open the app on a laptop in Chrome or Edge, from the app folder (app/index.html), then connect GUARD with its USB cable.')}</p></div></div>`;
      } else if (!G.connected) {
        body = `<div class="card g-connect">
          <div class="g-plug">${ic('cpu', 34)}</div>
          <h3>${t('Connect GUARD')}</h3>
          <p class="muted">${t('Plug GUARD into this computer with its USB cable, then press Connect and choose the device.')}</p>
          <button class="btn btn-primary block" data-act="guardConnect" ${G.connecting ? 'disabled' : ''}>${ic('cpu', 18)} ${G.connecting ? t('Connecting…') : t('Connect GUARD (USB)')}</button>
          ${G.error ? `<p class="g-err">${esc(G.error)}</p>` : ''}
        </div>`;
      } else {
        body = `<div class="card g-dev">
          <div class="g-dev-head"><span class="g-dot ${stale ? 'stale' : 'on'}"></span>
            <b>${esc(st ? st.device_id : 'GUARD')}</b><span class="muted small">${st ? 'fw ' + esc(st.fw) + ' · ' + num(st.actual_sample_rate_hz) + ' Hz' : t('Waiting for GUARD…')}</span>
            <button class="btn btn-sm btn-ghost" data-act="guardDisconnect">${t('Disconnect')}</button></div>
          ${stale ? `<p class="g-err">${t('No data from GUARD for a few seconds. Check the cable.')}</p>` : ''}
          ${st && st.acq_error ? `<p class="g-err">${t('Sensor error: {msg}', { msg: esc(st.acq_error) })}</p>` : ''}
          <div class="g-level"><span>${t('Live vibration')}</span><div class="bar big"><i style="width:${levelPct}%;background:#C0392B"></i></div><b dir="ltr">${num(level, 1)}</b></div>
          ${levelGraph()}
          ${noSignal ? `<p class="g-err">${t('The sensor signal is flat. Check the contact and wiring before scanning.')}</p>` : ''}
        </div>`;

        if (scanning) {
          const dur = pr ? pr.duration_s : 0, el = pr ? pr.elapsed_s : 0;
          body += `<div class="card g-scan">
            <div class="card-head"><h3>${ic('activity', 18)} ${t('Investigation running')}</h3>${NL.pill(pr && pr.mode === 'fast' ? 'warning' : 'info', modeName(pr && pr.mode))}</div>
            <div class="g-count" dir="ltr">${pr ? mmss(dur - el) : '--:--'}</div>
            <div class="muted center small">${t('Tree {tree} · time left', { tree: esc(st.tree_id) })}</div>
            <div class="bar big"><i style="width:${pr ? num(pr.progress_percent) : 0}%"></i></div>
            <div class="tiles">
              <div class="tile"><span>${t('Usable recording')}</span><b>${pr ? num(pr.usable_recording_s) : '—'}<small>s</small></b></div>
              <div class="tile"><span>${t('Candidate bursts')}</span><b>${pr ? num(pr.candidate_bursts) : '—'}</b></div>
              <div class="tile ${pr && pr.noisy_s > 0 ? 'lvl-warning' : ''}"><span>${t('Noisy seconds')}</span><b>${pr ? num(pr.noisy_s) : '—'}</b></div>
            </div>
            <p class="muted small">${t('The timer runs on GUARD itself: the scan continues even if this page is closed. Keep the device still and the strap tight.')}</p>
            <button class="btn btn-ghost block danger" data-act="guardCancel">${ic('x', 18)} ${t('Cancel scan')}</button>
          </div>`;
        } else {
          if (G.result && G.result.tree_id) body += `<div class="section-title"><h2>${t('Latest result')}</h2></div>${resultCard(G.result)}`;
          body += `<div class="card">
            <h3 class="card-h">${ic('palm', 18)} ${t('Start an investigation')}</h3>
            <div class="form"><div class="form-2">
              <label>${t('Block')}<select id="g-block">${NL.config.farm.blocks.map((b) => `<option value="${b}" ${NL.ui.guardBlock === b ? 'selected' : ''}>${t('Block {b}', { b })}</option>`).join('')}</select></label>
              <label>${t('Palm number')}<input id="g-palm" type="number" min="1" max="${NL.config.farm.palmsPerBlock}" value="${NL.ui.guardPalm}"></label></div>
              <div class="segment"><button class="${NL.ui.guardMode === 'fast' ? 'on' : ''}" data-act="guardMode" data-arg="fast">${t('Fast (2 min)')}</button><button class="${NL.ui.guardMode === 'thorough' ? 'on' : ''}" data-act="guardMode" data-arg="thorough">${t('Thorough (15 min)')}</button></div>
              <p class="muted small">${NL.ui.guardMode === 'fast' ? t('Fast: a quick check. Weak activity often comes back inconclusive; then run a Thorough scan.') : t('Thorough: more listening time, so GUARD can reach 80% confidence on weaker activity.')}</p>
              <button class="btn btn-primary block" data-act="guardStart" ${stale || !st ? 'disabled' : ''}>${ic('play', 16, 'flip')} ${t('Start investigation on tree {tree}', { tree })}</button>
            </div>
            <p class="muted small">${t('Strap GUARD firmly against the trunk, with the contact pad touching the bark. Never drill or screw into the palm.')}</p>
          </div>`;
        }
      }

      return `<div class="service-hero guard-hero"><span class="sh-icon">${ic('shield', 26)}</span><div><h1>${t('GUARD scanner')}</h1><p>${t('Acoustic screening for red palm weevil activity · experimental')}</p></div></div>
        ${body}
        <div class="section-title"><h2>${t('Scan history')}</h2><span class="muted small">${t('{n} scans', { n: hist.length })}</span></div>
        <div class="chips"><span class="chip on">${t('Tree {tree}', { tree })}: ${treeHist.length}</span></div>
        <div class="list">${(hist.length ? hist.slice(0, 20) : []).map((h) => { const v = outcomeView(h.outcome, h.reason); return `<div class="g-hist">
          <span class="g-hdot g-${v.lvl}"></span><span class="or-main"><b>${esc(h.tree_id)} · ${v.title}</b><span class="muted">${new Date(h.saved_at).toLocaleString(NL.locale(), { dateStyle: 'medium', timeStyle: 'short' })} · ${modeName(h.mode)} · ${num(h.usable_recording_s)} s</span></span>
          ${NL.pill('sim', t('Experimental'))}</div>`; }).join('') || NL.empty('shield', t('No scans yet'), t('Results are saved here, on this computer only.'))}</div>
        ${hist.length ? `<button class="btn btn-ghost block" data-act="guardExport">${ic('upload', 16)} ${t('Copy history as CSV')}</button>` : ''}
        <div class="sim-note">${ic('shield', 16)}<span>${t('Private by design: GUARD connects only by USB cable. No Wi-Fi, Bluetooth, internet or account is used, and scan history stays in this browser.')}</span></div>`;
    },
    mount(view) {
      const b = view.querySelector('#g-block'), p = view.querySelector('#g-palm');
      if (b) b.addEventListener('change', () => { NL.ui.guardBlock = b.value; NL.render(); });
      if (p) p.addEventListener('change', () => {
        const v = Math.max(1, Math.min(NL.config.farm.palmsPerBlock, parseInt(p.value, 10) || 1));
        NL.ui.guardPalm = v; p.value = v; NL.render();
      });
    },
  };

  NL.actions.guardConnect = () => G.connect();
  NL.actions.guardDisconnect = () => G.disconnect();
  NL.actions.guardMode = (m) => { NL.ui.guardMode = m === 'thorough' ? 'thorough' : 'fast'; NL.render(); };
  NL.actions.guardStart = () => {
    const tree = `${NL.ui.guardBlock}-${NL.ui.guardPalm}`;
    const scanId = 'S' + Date.now().toString(36).toUpperCase();
    G.result = null;
    send({ cmd: 'start', scan_id: scanId, tree_id: tree, duration_s: NL.ui.guardMode === 'thorough' ? 900 : 120 });
  };
  NL.actions.guardCancel = () => { if (G.status) send({ cmd: 'cancel', scan_id: G.status.scan_id }); };
  NL.actions.guardExport = async () => {
    const cols = ['saved_at', 'tree_id', 'scan_id', 'device_id', 'mode', 'outcome', 'reason', 'duration_s', 'usable_recording_s', 'candidate_bursts', 'bursts_per_usable_min', 'rate_lower_bound_per_min', 'active_periods', 'usable_periods', 'noisy_s', 'clipped_s', 'missing_s', 'actual_sample_rate_hz', 'dropped_samples', 'fw'];
    const rows = history().map((h) => cols.map((c) => (c === 'saved_at' ? new Date(h[c]).toISOString() : String(h[c] == null ? '' : h[c]).replace(/[",\n]/g, ' '))).join(','));
    const csv = [cols.join(',')].concat(rows).join('\n');
    try { await navigator.clipboard.writeText(csv); NL.toast(`${ic('check', 16)} ${t('History copied. Paste it into a spreadsheet.')}`); }
    catch (e) { NL.toast(t('Could not copy to the clipboard.'), 'warning'); }
  };
})();
