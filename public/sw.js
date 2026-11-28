// Service Worker for Craze Music (Network-First for HTML/Navigation, Cache-First for static assets)
const CACHE_NAME = 'craze-music-v4-voice';
const STATIC_ASSETS = ['/vite.svg', '/manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  // Only handle GET requests and skip audio streams to avoid quota issues
  if (e.request.method !== 'GET' || e.request.url.includes('.mp4') || e.request.url.includes('.m4a') || e.request.url.includes('audio-preview')) {
    return;
  }

  // Network-First for page navigation (HTML) so users always get the latest build
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
          return response;
        })
        .catch(() => caches.match(e.request).then((res) => res || caches.match('/index.html')))
    );
    return;
  }

  // Cache-first for other static assets
  e.respondWith(
    caches.match(e.request).then((res) => res || fetch(e.request))
  );
});
