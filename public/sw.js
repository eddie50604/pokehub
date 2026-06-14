// Minimal offline-capable service worker for PokeHub (no build step).
// - Precaches the app shell on install.
// - Hashed build assets (/assets/*) are immutable → cache-first.
// - Navigations → network-first with cached shell fallback (works offline).
const CACHE = 'pokehub-v1';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return; // let cross-origin (sprites) hit network

  // App-shell navigations: network-first, fall back to cached shell offline.
  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request)
        .then((res) => { caches.open(CACHE).then((c) => c.put('/index.html', res.clone())); return res; })
        .catch(() => caches.match('/index.html').then((r) => r || caches.match('/')))
    );
    return;
  }

  // Immutable hashed assets: cache-first.
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(
      caches.match(request).then((hit) =>
        hit || fetch(request).then((res) => { caches.open(CACHE).then((c) => c.put(request, res.clone())); return res; })
      )
    );
    return;
  }

  // Everything else same-origin: stale-while-revalidate.
  e.respondWith(
    caches.match(request).then((hit) => {
      const net = fetch(request).then((res) => { caches.open(CACHE).then((c) => c.put(request, res.clone())); return res; }).catch(() => hit);
      return hit || net;
    })
  );
});
