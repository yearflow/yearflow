const CACHE = 'yearflow-v18';
// Versioned asset filenames bypass older workers that match cached files without query strings.
const FILES = [
  './',
  './index.html',
  './styles-v17.css',
  './app-v17.js',
  './js-v17/astronomy.js',
  './js-v17/location.js',
  './js-v17/core.js',
  './js-v17/storage.js',
  './js-v17/settings.js',
  './js-v17/themes.js',
  './js-v17/immersive.js',
  './js-v17/rendering.js',
  './js-v17/app-controller.js',
  './data/cities-v16.json',
  './data/aliases.json',
  './manifest.webmanifest?v=18',
  './lib/astronomy.browser.min.js',
  './assets/favicon.svg',
  './assets/yearflow-180.png',
  './assets/yearflow-192.png',
  './assets/yearflow-512.png',
  './assets/yearflow-maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => /^yearflow-v\d+$/.test(key) && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    if (request.mode === 'navigate') {
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put('./index.html', response.clone());
        return response;
      } catch {
        return (await cache.match('./index.html')) || (await cache.match('./'));
      }
    }

    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  })());
});
