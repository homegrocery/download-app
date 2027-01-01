/* Home Grocery iOS PWA Service Worker (hg-ios-pwa-R4-3104b) */
const CACHE_NAME = "hg-ios-pwa-R4-3104b";
const SHELL_ASSETS = [
  "./",
  "./brand/apple-touch-icon.png",
  "./brand/home-grocery-logo-192.png",
  "./brand/home-grocery-logo.png",
  "./brand/home-grocery-og.png",
  "./grocery-icon.svg",
  "./index.html",
  "./manifest.webmanifest",
  "./version.json",
  "./assets/__vite-browser-external-BIHI7g3E.js",
  "./assets/html2canvas.esm-BfxBtG_O.js",
  "./assets/index.es-BHAfaV0u.js",
  "./assets/index-CsrZzBxq.css",
  "./assets/index-DFT8gTmP.js",
  "./assets/jspdf.es.min-4A3RSHxk.js",
  "./assets/purify.es-BwoZCkIS.js",
  "./assets/vendor_firebase-p0jBbKf6.js",
  "./assets/vendor_react-DnQQq7lD.js",
  "./assets/web-9KKke_uZ.js",
  "./assets/web-BwJrueR7.js",
  "./assets/web-DK0lpT6M.js",
  "./assets/web-DXdD0j7J.js",
  "./assets/web-s5BvUJzB.js"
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
  if (url.pathname.endsWith('version.json') || url.pathname.endsWith('update-ios-pwa.json') || req.mode === 'navigate') {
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