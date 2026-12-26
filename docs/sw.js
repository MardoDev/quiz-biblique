/* Tout est gardé sur le téléphone : l'application s'ouvre sans Internet. */
var CACHE = 'quiz-biblique-2.0.f3ea8d', FICHIERS = ["./", "app.css", "app.js", "confidentialite.html", "donnees.js", "icones/apple-180.png", "icones/icone-192.png", "icones/icone-512.png", "icones/masque-512.png", "manifest.webmanifest", "polices/b400.woff2", "polices/b600.woff2", "polices/bc600.woff2", "polices/bc700.woff2"], BIBLE = 'bible-e6d82387';
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FICHIERS.map(function (f) { return new Request(f, { cache: 'reload' }); })); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (l) { return Promise.all(l.filter(function (k) { return (k.indexOf('quiz-biblique-') === 0 || k.indexOf('bible-') === 0) && k !== CACHE && k !== BIBLE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('message', function (e) { if (e.data === 'maintenant') self.skipWaiting(); if (e.data === 'bible') e.waitUntil(toute()); });
/* Un livre après l'autre, sans gêner la partie en cours. */
function toute() { return caches.open(BIBLE).then(function (c) { var l = 0; function suite() { if (++l > 66) return; var u = 'bible/' + l + '.json'; return c.match(u).then(function (r) { return r || c.add(u); }).then(suite); } return suite(); }).catch(function () {}); }
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/\/bible\/\d+\.json$/.test(new URL(e.request.url).pathname)) { e.respondWith(caches.open(BIBLE).then(function (c) { return c.match(e.request, { ignoreSearch: true }).then(function (r) { return r || fetch(e.request).then(function (n) { if (n.ok) c.put(e.request, n.clone()); return n; }); }); })); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || fetch(e.request).catch(function () { if (e.request.mode === 'navigate') return caches.match('./'); throw new Error('hors ligne'); }); }));
});
