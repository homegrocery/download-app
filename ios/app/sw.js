/* Home Grocery iOS PWA Service Worker (hg-ios-pwa-v1.0.4-b1) */
const CACHE_NAME = "hg-ios-pwa-v1.0.4-b1";
const SHELL_ASSETS = [
  "./",
  "./brand/apple-touch-icon.png",
  "./brand/home-grocery-logo-192.png",
  "./brand/home-grocery-logo.png",
  "./brand/home-grocery-og.png",
  "./grocery-icon.svg",
  "./index.html",
  "./manifest.webmanifest",
  "./update.json",
  "./version.json",
  "./assets/__vite-browser-external-BIHI7g3E.js",
  "./assets/html2canvas.esm-BfxBtG_O.js",
  "./assets/index.es-COxtB_h-.js",
  "./assets/index-C2QbsBpz.css",
  "./assets/index-DCqnHHln.js",
  "./assets/jspdf.es.min-CN9_X3bo.js",
  "./assets/purify.es-BwoZCkIS.js",
  "./assets/vendor_firebase-p0jBbKf6.js",
  "./assets/vendor_react-DnQQq7lD.js",
  "./assets/web-BFGqaOvP.js",
  "./assets/web-CP3d4Koy.js",
  "./assets/web-Cuv1PIeZ.js",
  "./assets/web-Dpr_3pFg.js",
  "./assets/web-l8enIx24.js"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('version.json') || req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});