const CACHE_NAME = 'home-grocery-pwa-v1';
const OFFLINE_URL = '/ios/app';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll([
        '/ios/app/',
        '/ios/app/index.html',
        '/ios/app/manifest.json',
        '/ios/app/service-worker.js',
        '/ios/app/assets/GoogleMarathiInputOnly.js',
        '/ios/app/assets/GoogleMarathiInputOnly.css',
        '/ios/app/assets/GoogleMarathiInputOnly.png',
        '/ios/app/assets/GoogleMarathiInputOnly.woff2',
        '/ios/app/assets/GoogleMarathiInputOnly.woff',
        '/ios/app/assets/GoogleMarathiInputOnly.ttf',
        '/ios/app/assets/GoogleMarathiInputOnly.otf',
      ]))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter((name) => name !== CACHE_NAME)
          .map((name) => cache.delete(name))
      );
    })
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/ios/app/') || 
      event.request.url.includes('/ios/app')) {
    
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        return cachedResponse || fetch(event.request);
      })
    );
  }
});