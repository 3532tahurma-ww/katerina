// Network first, cache as fallback: pushes to GitHub show up at once, and the app still opens offline.
const PREFIX = 'edina-flags-';
const CACHE = PREFIX + 'v2';
const FILES = ['./', 'index.html', 'style.css', 'emblem.js', 'shapes.js', 'styles.js', 'app.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Other projects on the same github.io origin share this storage, so only remove our own caches.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(request.url, { cache: 'no-cache' });
      if (res.ok) e.waitUntil(cache.put(request.url, res.clone()));
      return res;
    } catch (err) {
      const hit = await cache.match(request.url, { ignoreSearch: true })
        || (request.mode === 'navigate' && await cache.match('index.html'));
      if (hit) return hit;
      throw err;
    }
  })());
});
