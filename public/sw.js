// Keeps the site and the tools working in the gym basement with no signal.
const CACHE = 'brutal-__BUILD__';
const FILES = ['__FILES__'];   // filled in by the build: code, fonts and the 3D logo

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(['/', ...FILES].map((f) => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('brutal-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  // the page itself: newest first, saved copy when offline
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).then((r) => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put('/', copy))); }
      return r;
    }).catch(() => caches.match('/')));
    return;
  }
  // everything else: saved copy first
  if (/^\/(assets|fonts|img|3d)\//.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(request, { ignoreVary: true });
      if (hit) return hit;
      const r = await fetch(request);
      if (r.ok && r.status === 200) e.waitUntil(c.put(request, r.clone()));
      return r;
    }));
  }
});
