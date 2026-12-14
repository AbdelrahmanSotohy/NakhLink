/* NakhLink — UI helpers: icons, charts, formatting, sheets and toasts */
(function () {
  const NL = window.NL;

  /* ---------- icons (24×24 stroke icons) ---------- */
  const P = {
    home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    farm: 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
    scan: 'M3 7V5a2 2 0 0 1 2-2h2 M17 3h2a2 2 0 0 1 2 2v2 M21 17v2a2 2 0 0 1-2 2h-2 M7 21H5a2 2 0 0 1-2-2v-2 M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7z',
    book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
    store: 'M3 9l1.5-5h15L21 9 M3 9h18 M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0 M5 12v9h14v-9 M10 21v-5h4v5',
    bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9 M10.3 21a1.94 1.94 0 0 0 3.4 0',
    sliders: 'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6',
    droplet: 'M12 2.7s-6 6.6-6 11.3a6 6 0 0 0 12 0c0-4.7-6-11.3-6-11.3z',
    layers: 'M12 2 2 7l10 5 10-5z M2 17l10 5 10-5 M2 12l10 5 10-5',
    shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    wifi: 'M5 12.5a10 10 0 0 1 14 0 M8.5 16a5 5 0 0 1 7 0 M12 19.5h.01 M2 9a15 15 0 0 1 20 0',
    battery: 'M2 8a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z M22 11v2',
    chevR: 'M9 18l6-6-6-6', chevL: 'M15 18l-6-6 6-6',
    alert: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z M12 9v4 M12 17h.01',
    check: 'M20 6 9 17l-5-5', x: 'M18 6 6 18 M6 6l12 12', plus: 'M12 5v14 M5 12h14',
    upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M17 8l-5-5-5 5 M12 3v12',
    camera: 'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z M12 9a4 4 0 1 0 0 8 4 4 0 1 0 0-8z',
    thermo: 'M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z',
    sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
    activity: 'M22 12h-4l-3 9L9 3l-3 9H2',
    gauge: 'M12 14l4-4 M3.34 19a10 10 0 1 1 17.32 0',
    user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8z',
    play: 'M6 3l14 9-14 9z',
    refresh: 'M21 12a9 9 0 1 1-3-6.7L21 8 M21 3v5h-5',
    cpu: 'M5 5h14v14H5z M9 9h6v6H9z M9 2v3 M15 2v3 M9 19v3 M15 19v3 M2 9h3 M2 15h3 M19 9h3 M19 15h3',
    pin: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z M12 7a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',
    info: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z M12 16v-4 M12 8h.01',
    sparkles: 'M12 3l1.9 5.8L20 10.7l-6.1 1.9L12 18.5l-1.9-5.9L4 10.7l6.1-1.9z M19 17v4 M17 19h4',
    clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z M12 6v6l4 2',
    trash: 'M3 6h18 M8 6V4h8v2 M19 6l-1 14H6L5 6',
    list: 'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01',
    cart: 'M9 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2z M20 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2z M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6',
    palm: 'M12 22c.6-4 .6-8-.4-12 M11.6 10C9.5 7 5.5 6.6 3 8.6 M11.6 10c2-3 6-3.4 9.2-1.4 M11.6 10C10.3 6 7.3 3.8 4 4.4 M11.6 10c1-4 4-6.2 7.6-5.8',
    search: 'M11 4a7 7 0 1 0 0 14 7 7 0 1 0 0-14z M21 21l-4.3-4.3',
    zap: 'M13 2 3 14h9l-1 8 10-12h-9z',
    globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z M2 12h20 M12 2a15 15 0 0 1 0 20 M12 2a15 15 0 0 0 0 20',
  };
  NL.icon = (name, size = 20, cls = '') =>
    `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[name] || P.info}"/></svg>`;

  /* ---------- formatting ---------- */
  NL.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  NL.fmt = (v, m) => {
    if (v === undefined || v === null || isNaN(v)) return '—';
    const d = NL.config.metrics[m];
    return Number(v).toLocaleString('en-US', { minimumFractionDigits: d ? d.dp : 0, maximumFractionDigits: d ? d.dp : 0 });
  };
  NL.unit = (m) => { const u = NL.config.metrics[m].unit; return u === '/100' ? '' : u; };
  NL.ago = (t) => {
    const s = Math.round((Date.now() - t) / 1000);
    if (s < 10) return NL.t('just now');
    if (s < 60) return NL.t('{n} s ago', { n: s });
    const m = Math.round(s / 60); if (m < 60) return NL.t('{n} min ago', { n: m });
    const h = Math.round(m / 60); if (h < 24) return NL.t('{n} h ago', { n: h });
    return NL.t('{n} d ago', { n: Math.round(h / 24) });
  };
  NL.time = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  NL.levelOf = (m, v) => { const r = NL.sim.thresholdCheck(m, v); return r ? r[0] : 'ok'; };
  NL.sevLabel = { critical: 'Critical', warning: 'Warning', info: 'Info', ok: 'Normal' };

  /* ---------- charts (plain SVG) ---------- */
  const W = 340;
  NL.chart = {
    line(points, opt = {}) {
      const H = opt.height || 150, padL = 34, padR = 8, padT = 10, padB = 22;
      const vals = points.map((p) => p.v);
      const thr = (opt.thresholds || []).map((t) => t.value);
      let min = opt.min !== undefined ? opt.min : Math.min(...vals, ...thr);
      let max = opt.max !== undefined ? opt.max : Math.max(...vals, ...thr);
      if (max - min < 1e-6) { max += 1; min -= 1; }
      const span = max - min; const nonNeg = Math.min(...vals) >= 0; if (opt.min === undefined) min -= span * 0.1; if (opt.max === undefined) max += span * 0.1; if (nonNeg && min < 0) min = 0;
      const x = (i) => padL + (i / (points.length - 1)) * (W - padL - padR);
      const y = (v) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);
      const col = opt.color || 'var(--g600)';
      const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
      const area = `${d} L${x(points.length - 1)} ${H - padB} L${padL} ${H - padB} Z`;
      const gid = 'g' + Math.random().toString(36).slice(2, 7);
      const ticks = [min, (min + max) / 2, max];
      const dp = max - min < 5 ? 1 : 0;
      let s = `<svg class="chart" dir="ltr" viewBox="0 0 ${W} ${H}" role="img" aria-label="${NL.esc(opt.label || 'chart')}">
        <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".22"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>`;
      ticks.forEach((t) => { s += `<line x1="${padL}" x2="${W - padR}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${padL - 6}" y="${y(t) + 3.5}" text-anchor="end" class="axis">${t.toFixed(dp)}</text>`; });
      (opt.thresholds || []).forEach((t) => {
        if (t.value < min || t.value > max) return;
        s += `<line x1="${padL}" x2="${W - padR}" y1="${y(t.value)}" y2="${y(t.value)}" stroke="${t.color}" stroke-dasharray="4 4" stroke-width="1.2"/>`;
      });
      [0, 12, 24, 36, points.length - 1].forEach((i) => {
        if (!points[i]) return;
        const lbl = i === points.length - 1 ? NL.t('Now') : NL.time(points[i].t);
        s += `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}" class="axis">${lbl}</text>`;
      });
      const last = points[points.length - 1];
      s += `<path d="${area}" fill="url(#${gid})"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="${x(points.length - 1)}" cy="${y(last.v)}" r="4" fill="${col}" stroke="#fff" stroke-width="2"/></svg>`;
      return s;
    },
    bars(items, opt = {}) {
      const H = opt.height || 150, padL = 30, padR = 6, padT = 16, padB = 22;
      const max = Math.max(...items.map((i) => i.v), opt.target || 0) * 1.15 || 1;
      const bw = (W - padL - padR) / items.length;
      const y = (v) => padT + (1 - v / max) * (H - padT - padB);
      let s = `<svg class="chart" dir="ltr" viewBox="0 0 ${W} ${H}" role="img" aria-label="${NL.esc(opt.label || 'bar chart')}">`;
      [0, max / 2, max].forEach((t) => { s += `<line x1="${padL}" x2="${W - padR}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${padL - 5}" y="${y(t) + 3.5}" text-anchor="end" class="axis">${t.toFixed(t < 10 && t > 0 ? 1 : 0)}</text>`; });
      items.forEach((it, i) => {
        const bx = padL + i * bw + bw * 0.18, w = bw * 0.64, by = y(it.v);
        const c = it.color || (it.hi ? 'var(--g600)' : 'var(--g200)');
        s += `<rect x="${bx}" y="${by}" width="${w}" height="${Math.max(0, H - padB - by)}" rx="5" fill="${c}"/>`;
        if (opt.values) s += `<text x="${bx + w / 2}" y="${by - 4}" text-anchor="middle" class="axis strong">${it.v.toFixed(opt.dp || 0)}</text>`;
        s += `<text x="${bx + w / 2}" y="${H - 6}" text-anchor="middle" class="axis">${NL.esc(it.label)}</text>`;
      });
      if (opt.target) s += `<line x1="${padL}" x2="${W - padR}" y1="${y(opt.target)}" y2="${y(opt.target)}" stroke="var(--sand)" stroke-dasharray="5 4" stroke-width="1.5"/>`;
      return s + '</svg>';
    },
    ring(value, opt = {}) {
      const size = opt.size || 96, sw = opt.stroke || 9, r = (size - sw) / 2, c = 2 * Math.PI * r;
      const pct = Math.max(0, Math.min(1, value / (opt.max || 100)));
      return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="ring">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${opt.track || 'var(--g100)'}" stroke-width="${sw}"/>
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${opt.color || 'var(--g600)'}" stroke-width="${sw}" stroke-linecap="round"
          stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
        <text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" class="ring-val" fill="${opt.text || 'var(--text)'}">${opt.label !== undefined ? opt.label : Math.round(value)}</text></svg>`;
    },
    spark(values, color) {
      const w = 90, h = 28, min = Math.min(...values), max = Math.max(...values), sp = max - min || 1;
      const d = values.map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * w).toFixed(1)} ${(h - 3 - ((v - min) / sp) * (h - 6)).toFixed(1)}`).join(' ');
      return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="${color || 'var(--g600)'}" stroke-width="2" stroke-linejoin="round"/></svg>`;
    },
  };

  /* ---------- small components ---------- */
  NL.pill = (level, text) => `<span class="pill pill-${level}">${NL.esc(text || NL.t(NL.sevLabel[level] || level))}</span>`;
  NL.typeBadge = (type) => { const t = NL.config.deviceTypes[type]; return `<span class="type-badge" style="--c:${t.color}">${NL.icon(t.icon, 14)}${t.short}</span>`; };
  NL.empty = (icon, title, text) => `<div class="empty">${NL.icon(icon, 34)}<b>${NL.esc(title)}</b><p>${NL.esc(text)}</p></div>`;
  NL.simNote = (text) => `<div class="sim-note">${NL.icon('cpu', 16)}<span>${NL.esc(text)}</span></div>`;

  /* ---------- bottom sheet ---------- */
  NL.sheet = {
    open(html, onMount) {
      const root = document.getElementById('sheet');
      root.innerHTML = `<div class="sheet-backdrop" data-close></div><div class="sheet-panel" role="dialog" aria-modal="true"><div class="sheet-handle"></div><button class="icon-btn sheet-x" data-close aria-label="Close">${NL.icon('x')}</button><div class="sheet-body">${html}</div></div>`;
      root.classList.add('open');
      root.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', NL.sheet.close));
      if (onMount) onMount(root.querySelector('.sheet-body'));
    },
    close() { const root = document.getElementById('sheet'); root.classList.remove('open'); root.innerHTML = ''; },
    isOpen: () => document.getElementById('sheet').classList.contains('open'),
  };

  /* ---------- toast ---------- */
  NL.toast = (html, level = 'ok', onClick) => {
    const box = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = 'toast toast-' + level;
    el.innerHTML = html;
    if (onClick) { el.style.cursor = 'pointer'; el.addEventListener('click', () => { onClick(); el.remove(); }); }
    box.appendChild(el);
    setTimeout(() => el.classList.add('out'), 4200);
    setTimeout(() => el.remove(), 4700);
  };
})();
