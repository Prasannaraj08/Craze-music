// Service Worker for Craze Music (cache-first for static, network-first for audio)
const CACHE_NAME = 'craze-music-v1';
const STATIC_ASSETS = ['/', '/index.html', '/vite.svg'];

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
  if (e.request.method !== 'GET' || e.request.url.includes('.mp4') || e.request.url.includes('.m4a')) {
    return;
  }
  e.respondWith(
    caches.match(e.request).then((res) => res || fetch(e.request))
  );
});
