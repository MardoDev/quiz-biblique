/* Tout est gardé sur le téléphone : l'application s'ouvre sans Internet. */
var CACHE = 'quiz-biblique-2.0.f4109d', FICHIERS = ["./", "app.css", "app.js", "confidentialite.html", "donnees.js", "icones/apple-180.png", "icones/icone-192.png", "icones/icone-512.png", "icones/masque-512.png", "icones/wm.png", "manifest.webmanifest", "polices/b400.woff2", "polices/b600.woff2", "polices/bc600.woff2", "polices/bc700.woff2"], BIBLE = 'bible-e6d82387', MUSIQUE = 'musique-83061b53';
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FICHIERS.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(avertit)); });
/* Une nouvelle version est arrivée alors que personne ne regarde : un avis, si la personne l'a permis. */
function avertit() { if (!self.registration.active || !self.Notification || Notification.permission !== 'granted') return; return self.clients.matchAll({ type: 'window' }).then(function (l) { if (l.some(function (c) { return c.visibilityState === 'visible'; })) return; return self.registration.showNotification('Quiz biblique', { body: 'Une nouvelle version est disponible. Touchez pour la découvrir.', icon: 'icones/icone-192.png', tag: 'maj', lang: 'fr' }); }).catch(function () {}); }
self.addEventListener('periodicsync', function (e) { if (e.tag === 'maj') e.waitUntil(self.registration.update()); });
self.addEventListener('notificationclick', function (e) { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (l) { return l.length ? l[0].focus() : self.clients.openWindow('./'); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (l) { return Promise.all(l.filter(function (k) { return (k.indexOf('quiz-biblique-') === 0 || k.indexOf('bible-') === 0 || k.indexOf('musique-') === 0) && k !== CACHE && k !== BIBLE && k !== MUSIQUE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('message', function (e) { if (e.data === 'maintenant') self.skipWaiting(); if (e.data === 'bible') e.waitUntil(toute()); });
/* Un livre après l'autre, sans gêner la partie en cours. */
function toute() { return caches.open(BIBLE).then(function (c) { var l = 0; function suite() { if (++l > 66) return airs(); var u = 'bible/' + l + '.json'; return c.match(u).then(function (r) { return r || c.add(u); }).then(suite); } return suite(); }).catch(function () {}); }
function airs() { return caches.open(MUSIQUE).then(function (c) { return Promise.all(["musique/matin.mp3", "musique/sentier.mp3", "musique/veillee.mp3"].map(function (u) { return c.match(u).then(function (r) { return r || c.add(u); }); })); }); }
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  var ou = new URL(e.request.url).pathname, garde = /\/bible\/\d+\.json$/.test(ou) ? BIBLE : /\/musique\/\w+\.mp3$/.test(ou) ? MUSIQUE : '';
  if (/\.apk$|\/(actualites|nouveautes|maj)\.json$/.test(ou)) return;
  if (garde) { e.respondWith(caches.open(garde).then(function (c) { return c.match(e.request, { ignoreSearch: true }).then(function (r) { return r || fetch(e.request).then(function (n) { if (n.ok) c.put(e.request, n.clone()); return n; }); }); })); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || fetch(e.request).catch(function () { if (e.request.mode === 'navigate') return caches.match('./'); throw new Error('hors ligne'); }); }));
});
