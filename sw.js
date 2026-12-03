// Woordjes op Niveau · werkt ook zonder internet (oefenen), nieuwe versie bij de volgende keer openen
// © 2026 Op Niveau. Alle rechten voorbehouden.
const CACHE = 'won-2026-12-03a';
const BESTANDEN = ['./', 'index.html', 'stijl.css', 'js/app.js', 'js/kern.js', 'js/sociaal.js', 'js/hulp.js', 'huisstijl/op-niveau.css',
  'huisstijl/fonts/lexend-latin.woff2', 'huisstijl/fonts/montserrat-latin.woff2', 'huisstijl/logo/woordmerk-woordjes-licht.svg',
  'huisstijl/logo/woordmerk-algemeen-licht.svg', 'huisstijl/logo/golfpijl.svg', 'huisstijl/logo/draad.svg', 'huisstijl/logo/icoon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BESTANDEN)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('won-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;     // server en tekstherkenning: altijd via internet
  // eerst het netwerk (altijd de nieuwste versie), zonder internet uit de cache
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
