/* Keeps a copy of the page on the phone so it opens at a market with no signal.
   The network is always tried first, so a new version shows up as soon as there is one. */
const CACHE = 'haatat-kiti-3';
const FILES = ['./', 'css/style.css?v=3', 'js/calc.js?v=3', 'js/app.js?v=3', 'icons/icon.svg', 'icons/icon-192.png', 'manifest.webmanifest', 'data/onion.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  /* only this page's own old copies: other pages on the same github.io address are left alone */
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('haatat-kiti-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })
      .then((hit) => hit || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())))
  );
});
