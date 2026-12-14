/* NakhLink — app shell: router, top bar, tab bar, live updates */
(function () {
  const NL = window.NL;
  const t = (k, v) => NL.t(k, v);
  const ic = (n, s, c) => NL.icon(n, s, c);
  const $ = (s) => document.querySelector(s);
  let ready = false;

  const TABS = [
    ['home', 'Home', 'home', '#/'],
    ['farm', 'Farm', 'farm', '#/farm'],
    ['vision', 'Vision', 'scan', '#/vision'],
    ['academy', 'Academy', 'book', '#/academy'],
    ['market', 'Market', 'store', '#/market'],
  ];

  function parse() {
    const parts = (location.hash.replace(/^#\/?/, '') || 'home').split('/').filter(Boolean).map(decodeURIComponent);
    return { name: parts[0] || 'home', params: parts.slice(1) };
  }
  const val = (x, params) => (typeof x === 'function' ? x(...params) : x);

  function renderChrome(route, params) {
    const open = NL.sim.activeAlerts().length;
    const crit = NL.sim.activeAlerts().some((a) => a.severity === 'critical');
    const back = val(route.back, params);
    const B = NL.backend;
    const left = back
      ? `<a class="icon-btn" href="${back}" aria-label="${t('Back')}">${ic('chevL', 22, 'flip')}</a><span class="tb-title">${NL.esc(t(val(route.title, params) || ''))}</span>`
      : `<a class="logo" href="#/" aria-label="NakhLink"><span class="logo-mark">${ic('palm', 20)}</span><span class="logo-word" dir="ltr">Nakh<em>Link</em></span></a>`;
    const sync = B.mode === 'cloud' ? `<span class="sync on" title="${t('Signed in · shared data connected')}">${ic('user', 15)}</span>`
      : B.status === 'connecting' ? `<span class="sync wait" title="${t('Connecting…')}">${ic('refresh', 15)}</span>` : '';
    $('#topbar').innerHTML = `<div class="tb-left">${left}</div>
      <div class="tb-right">${sync}
      <button class="lang-btn" data-act="lang" data-arg="${NL.lang() === 'ar' ? 'en' : 'ar'}" aria-label="${t('Change language')}" ${NL.lang() === 'ar' ? '' : 'lang="ar"'}>${NL.lang() === 'ar' ? 'EN' : 'ع'}</button>
      <a class="icon-btn bell ${crit ? 'crit' : ''}" href="#/alerts" aria-label="${t('Alerts')}">${ic('bell', 21)}${open ? `<span class="badge">${open}</span>` : ''}</a>
      <a class="icon-btn" href="#/settings" aria-label="${t('Settings')}">${ic('sliders', 20)}</a></div>`;
    $('#tabbar').innerHTML = TABS.map(([k, l, i, h]) => `<a href="${h}" class="${route.tab === k ? 'on' : ''}">${ic(i, 22)}<span>${t(l)}</span></a>`).join('');
    const off = !NL.notify.online();
    const banner = $('#netbar');
    banner.hidden = !off;
    banner.textContent = off ? t('You are offline. Showing the last saved data.') : '';
  }

  NL.render = function (opts) {
    const keep = !opts || opts.keepScroll !== false;
    const { name, params } = parse();
    const route = NL.routes[name] || NL.routes.home;
    const view = $('#view');
    const top = view.scrollTop;
    // Don't wipe a form the person is typing in
    const focused = document.activeElement;
    if (keep && focused && view.contains(focused) && /INPUT|SELECT|TEXTAREA/.test(focused.tagName) && focused.id !== 'mk-q') { renderChrome(route, params); return; }
    view.innerHTML = route.render(...params);
    if (route.mount) route.mount(view, ...params);
    renderChrome(route, params);
    view.scrollTop = keep ? top : 0;
  };

  // Global click handling for data-act / data-alert / data-go
  document.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]');
    if (act && NL.actions[act.dataset.act]) { if (act.tagName !== 'A') e.preventDefault(); NL.actions[act.dataset.act](act.dataset.arg, act); return; }
    const al = e.target.closest('[data-alert]');
    if (al && !al.closest('#sheet')) { e.preventDefault(); NL.openAlert(al.dataset.alert); return; }
    const go = e.target.closest('[data-go]');
    if (go) location.hash = go.dataset.go;
  });

  window.addEventListener('hashchange', () => { NL.sheet.close(); NL.render({ keepScroll: false }); });

  // Live updates from the simulator
  NL.sim.on('tick', () => {
    const { name, params } = parse();
    const route = NL.routes[name] || NL.routes.home;
    if (route.live) NL.render(); else renderChrome(route, params);
  });
  NL.sim.on('alert', (a) => {
    if (!ready) return;
    const n = NL.store.get('notify', { critical: true, warning: true });
    if ((a.severity === 'critical' && n.critical === false) || (a.severity === 'warning' && n.warning === false)) return;
    NL.toast(`<span class="t-icon">${ic(a.severity === 'info' ? 'info' : 'alert', 18)}</span><span><b>${NL.esc(NL.tx(a.title))}</b><small>${NL.esc(a.deviceId)} · ${t('tap to view')}</small></span>`,
      a.severity, () => NL.openAlert(a.id));
    if (a.severity !== 'info') NL.notify.show('NakhLink · ' + NL.tx(a.title), NL.tx(a.message), a.key);
  });

  // Start
  NL.sim.setRandomEvents(NL.store.get('randomEvents', false));
  NL.sim.start();
  NL.render({ keepScroll: false });
  ready = true;
  NL.backend.init();
})();
