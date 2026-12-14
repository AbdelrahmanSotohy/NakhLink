/* NakhLink — phone notifications and offline support
 *
 * When the app is served from a normal website (for example GitHub Pages):
 *   • a service worker (sw.js) caches the app so it opens with no internet,
 *   • alerts can be shown as phone notifications while the app is open or in
 *     the background (installed with "Add to Home Screen").
 * True push notifications to a closed app need a push server; see
 * backend/README.md. Inside the Claude artifact viewer these features are not
 * available, so the app shows alerts inside the page instead.
 */
(function () {
  const NL = window.NL;
  let inFrame = true;
  try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  let reg = null;

  NL.notify = {
    supported: () => !inFrame && secure && 'Notification' in window,
    permission: () => ('Notification' in window ? Notification.permission : 'denied'),
    offlineReady: () => !!reg,
    async enable() {
      if (!NL.notify.supported()) return false;
      try { return (await Notification.requestPermission()) === 'granted'; } catch (e) { return false; }
    },
    show(title, body, tag) {
      const n = NL.store.get('notify', {});
      if (!n.phone || !NL.notify.supported() || Notification.permission !== 'granted') return;
      const opts = { body, tag, icon: 'assets/icon.svg', badge: 'assets/icon.svg' };
      try { if (reg && reg.showNotification) reg.showNotification(title, opts); else new Notification(title, opts); } catch (e) {}
    },
    online: () => navigator.onLine !== false,
  };

  if (!inFrame && secure && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then((r) => { reg = r; }).catch(() => {});
    });
  }
  const onNet = () => { if (NL.render) NL.render(); };
  window.addEventListener('online', onNet);
  window.addEventListener('offline', onNet);
})();
