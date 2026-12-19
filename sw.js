// Türk Gündizimi Çalışması — Yama 31.6 Hizmet Çalışanı (Yalnızca Web Tarayıcıları — APK'ya Dahil Edilmez)
const CACHE_NAME = 'turk-gundizimi-v31.6';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => caches.open(CACHE_NAME))
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((u) => fetch(new Request(u, { cache: 'reload' })).then((r) => r.ok ? cache.put(u, r) : null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (/version\.json/i.test(req.url)) return;
  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(url.hostname)) {
      event.respondWith(
        caches.match(req).then((cached) => cached || fetch(req).then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          return res;
        }).catch(() => cached))
      );
    }
    return;
  }

  const isNav = req.mode === 'navigate' || /index\.html$/i.test(url.pathname) || url.pathname.endsWith('/');
  if (isNav) {
    event.respondWith(
      fetch(new Request(req, { cache: 'no-cache' })).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      if (res && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
      }
      return res;
    }))
  );
});
