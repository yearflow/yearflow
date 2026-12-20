const CACHE = 'yearprogress-v16';
// Versioned asset filenames bypass older workers that match cached files without query strings.
const FILES = [
  './',
  './index.html',
  './styles-v16.css',
  './app-v16.js',
  './js-v16/astronomy.js',
  './js-v16/location.js',
  './js-v16/core.js',
  './js-v16/storage.js',
  './js-v16/settings.js',
  './js-v16/themes.js',
  './js-v16/immersive.js',
  './js-v16/rendering.js',
  './js-v16/app-controller.js',
  './data/cities-v16.json',
  './data/aliases.json',
  './manifest.webmanifest',
  './lib/astronomy.browser.min.js',
  './assets/favicon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png'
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
        keys.filter(key => key.startsWith('yearprogress-') && key !== CACHE)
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
