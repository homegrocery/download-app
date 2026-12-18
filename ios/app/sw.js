/* Home Grocery iOS PWA Service Worker (hg-ios-pwa-v1.0.3-b8) */
const CACHE_NAME = "hg-ios-pwa-v1.0.3-b8";
const SHELL_ASSETS = [
  "./",
  "./175fed07c749484a8e3c341a2fa1de1e.txt",
  "./assets/__vite-browser-external-BIHI7g3E.js",
  "./assets/html2canvas.esm-BfxBtG_O.js",
  "./assets/index-CCjz2Kyu.css",
  "./assets/index-quYnBn8L.js",
  "./assets/index.es-BHfDVhnB.js",
  "./assets/jspdf.es.min-DGluJs2Z.js",
  "./assets/purify.es-BwoZCkIS.js",
  "./assets/vendor_firebase-p0jBbKf6.js",
  "./assets/vendor_react-DnQQq7lD.js",
  "./assets/web-BazFyQ43.js",
  "./assets/web-CgYDdZ0l.js",
  "./assets/web-CwDDndTC.js",
  "./assets/web-JrOksbBK.js",
  "./assets/web-ez0i3SD5.js",
  "./brand/apple-touch-icon.png",
  "./brand/home-grocery-logo-192.png",
  "./brand/home-grocery-logo.png",
  "./brand/home-grocery-og.png",
  "./grocery-icon.svg",
  "./index.html",
  "./llms.txt",
  "./manifest.webmanifest",
  "./robots.txt",
  "./sitemap.xml",
  "./update.json",
  "./version.json"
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
  if (url.origin !== self.location.origin) {
    return;
  }

  // Always prefer fresh version.json & navigation documents when online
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

  // Cache-first for immutable bundle assets & brand icons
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
