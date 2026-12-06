const CACHE_NAME = 'shithead-cache-v14';
const URLS_TO_CACHE = [
  '/shithead/',
  '/shithead/index.html',
  '/shithead/play',
  '/shithead/play.html',
  '/shithead/favicon.png',
  '/shithead/apple-touch-icon.png',
  '/shithead/lobby_hero.png',
  '/shithead/lobby_guatemala.jpg',
  '/shithead/lobby_guatemala_gen.jpg',
  '/shithead/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(
        URLS_TO_CACHE.map((url) => {
          return fetch(new Request(url, { cache: 'reload' }))
            .then((res) => {
              if (res.ok) return cache.put(url, res);
            })
            .catch(() => {});
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.url.includes('/socket.io/')) return;
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});
