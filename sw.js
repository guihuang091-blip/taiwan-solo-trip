const CACHE_NAME = 'taiwan-solo-trip-v10';
const CORE_ASSETS = [
  './',
  './index.html',
  './data.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Only cache same-origin files (index.html, data.json) and Leaflet CDN
  const isSameOrigin = url.origin === self.location.origin;
  const isLeaflet = /leaflet/i.test(url.href);
  if (!isSameOrigin && !isLeaflet) return;

  // Network-first: always get latest itinerary when online, instant cache fallback when offline/flaky
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(cached => cached || caches.match('./index.html')))
  );
});
