// Türk Gündizimi — Yama 27.22 Çevrimdışı PWA & Paylaşım Hizmet Çalışanı (Service Worker)
const CACHE_NAME = 'turk-gundizimi-v27.22';
const CORE_ASSETS = [
  './',
  './index.html',
  './tanitim-45-dil.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((u) => cache.add(u))))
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

  // Canlı API, radyo/TV akışı ve dış servisleri önbelleğe alma
  if (url.origin !== self.location.origin) {
    // Yalnızca Göktürk yazı tipi (Google Fonts) çevrimdışı için önbelleğe alınır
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

  // index.html ve yerel dosyalar: Önce güncel ağı dene (yeni sürüm anında gelsin), internet yoksa önbellekten aç!
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
