// KidPlay service worker: keeps characters, code and fonts on the device so the app opens
// instantly and plays offline. Bump VERSION to drop old caches.
const VERSION = 'kp-v1';
const STATIC = VERSION + '-static';
const PAGES = VERSION + '-pages';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Files whose name never changes: cache first.
  if (url.pathname.startsWith('/kidplay/') || url.pathname.startsWith('/_next/static/') || /\.(woff2?|ttf|png|svg)$/.test(url.pathname)) {
    e.respondWith(caches.open(STATIC).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }
  // The child's pages and today's bundle: network first, cached copy when offline.
  if (req.mode === 'navigate' || /^\/api\/ages(\/\d+\/bundle)?$/.test(url.pathname)) {
    if (url.pathname.startsWith('/parent')) return;
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) caches.open(PAGES).then((c) => c.put(req, res.clone()));
      return res;
    }).catch(() => caches.match(req).then((r) => r || Response.error())));
  }
});
