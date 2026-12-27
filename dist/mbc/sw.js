const CACHE_NAME = 'mbc-portal-v32';
const CORE_ASSETS = [
  './',
  './index.html',
  './mbc-design-system.css',
  './styles.css',
  './app.js',
  './home-video.js',
  './dados_portal.js',
  './mbc-shell.css',
  './mbc-shell.js',
  './mbc-nav-manifest.js',
  './manifest.webmanifest',
  './assets/icon.svg',
  './congresso/index.html',
  './artigos/index.html',
  './artigos/artigos.js',
  './boletins/index.html',
  './boletins/boletins.js',
  './quem-somos/index.html',
  './sobre/index.html',
  './api/v1/catalog.json',
  './api/v1/resumo.json',
  './api/v1/congresso.json',
  './api/v1/boletins.json',
  './api/v1/artigos.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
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
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((resp) => {
          if (resp && resp.status === 200) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
          }
          return resp;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
