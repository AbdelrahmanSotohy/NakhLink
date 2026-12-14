/* NakhLink service worker: caches the app so it works offline on remote farms.
 * Bump CACHE when files change so phones pick up the new version. */
const CACHE = 'nakhlink-v0.3.3';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/styles.css', './assets/icon.svg',
  './js/i18n.js', './js/lang-ar.js', './js/config.js', './js/sim.js', './js/data.js', './js/backend.js',
  './js/notify.js', './js/ui.js', './js/screens-farm.js', './js/screens-services.js', './js/guard.js', './js/app.js',
  './assets/market/khalas.jpg', './assets/market/barhi.jpg', './assets/market/lulu.jpg', './assets/market/dabbas.jpg', './assets/market/khenaizi.jpg', './assets/market/fard.jpg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Network first for the app files (fresh when online), cache when offline
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});

// Tapping a notification opens the app on the alerts screen
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((list) => {
    for (const c of list) { if ('focus' in c) { c.navigate('./index.html#/alerts'); return c.focus(); } }
    return self.clients.openWindow('./index.html#/alerts');
  }));
});
