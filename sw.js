// Offline support: the app's own files are fetched fresh when online and served
// from the cache when offline; libraries, fonts and coastlines (fixed versions
// on CDNs) are cached on first use.
const V = 'trip-maps-v2';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
const LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/d3/7.9.0/d3.min.js',
  'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json/+esm',
  'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V)
    .then(c => c.addAll(SHELL).then(() => Promise.allSettled(LIBS.map(u => c.add(u)))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const own = new URL(r.url).origin === location.origin;
  e.respondWith(caches.open(V).then(async c => {
    if (own) {
      try {
        const res = await fetch(r);
        if (res.ok) c.put(r, res.clone());
        return res;
      } catch {
        return (await c.match(r, { ignoreSearch: true })) || c.match('index.html');
      }
    }
    const hit = await c.match(r);
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok || res.type === 'opaque') c.put(r, res.clone());
    return res;
  }));
});
