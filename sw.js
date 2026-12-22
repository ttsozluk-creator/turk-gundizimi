// ARI Sözlük — Çevrimdışı PWA Hizmet Çalışanı (sw.js)
const CACHE_NAME = 'ari-sozluk-shell-v10';
const SHELL_FILES = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Yalnızca aynı alan adındaki uygulama dosyalarını önbellekle (harici çeviri API'lerine dokunma)
  if (url.origin !== self.location.origin) return;

  // Büyük .jsonl.gz sözlük parçaları zaten IndexedDB'ye yazıldığı için CacheStorage'ı şişirme
  if (url.pathname.endsWith('.jsonl.gz')) return;

  // Sayfa gezintisi (index.html): internet varsa günceli al + önbelleği tazele; internet yoksa anında önbellekten aç!
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // Küçük JSON / İşaret dili GIF'leri: internet varsa tazele, yoksa önbellekten ver
  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return resp;
      })
      .catch(() => caches.match(req))
  );
});
