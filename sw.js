const ONBELLEK_ADI = "turk-gundizimi-gocebe-v1";
const TEMEL_DOSYALAR = [
  "./index.html",
  "./manifest.json",
  "./css/ortak.css",
  "./css/medya.css",
  "./css/gocebe.css",
  "./js/kopru.js",
  "./js/depolama.js",
  "./js/teker_zamanlayici.js",
  "./js/medya.js",
  "./js/egim_ve_arac.js",
  "./js/cevrimdisi_harita.js",
  "./js/ucboyut_ve_video.js",
  "./js/disa_aktar.js",
  "./js/gocebe.js"
];

self.addEventListener("install", (olay) => {
  olay.waitUntil(
    caches.open(ONBELLEK_ADI).then((depo) => depo.addAll(TEMEL_DOSYALAR)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (olay) => {
  olay.waitUntil(
    caches.keys().then((adlar) =>
      Promise.all(adlar.filter((ad) => ad !== ONBELLEK_ADI).map((ad) => caches.delete(ad)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (olay) => {
  if (olay.request.method !== "GET") return;
  olay.respondWith(
    caches.match(olay.request).then((yanit) => yanit || fetch(olay.request).catch(() => yanit))
  );
});
