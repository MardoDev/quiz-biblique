/* Pont entre l'application web et le programme : la même forme que Capacitor sur téléphone.
   Le programme répond sous __app/ ; il vérifie la signature et les empreintes, la page ne fait que télécharger. */
(function () {
  if (window.top !== window) return;
  var SITE = 'https://mardodev.github.io/quiz-biblique/', enCours = null;
  function app(c, corps) {
    return fetch('/__app/' + c, { method: 'POST', headers: { 'x-quiz': '1' }, body: corps || '' }).then(function (r) {
      return r.json().then(function (o) { if (!r.ok) throw Error(o.erreur || 'refus'); return o; });
    });
  }
  function prend(u, type) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 60000);
    return fetch(u, { cache: 'no-store', signal: c.signal }).then(function (r) { if (!r.ok) throw Error('reponse ' + r.status); return r[type](); }).finally(function () { clearTimeout(t); });
  }
  function cherche(o) {
    var site = o && o.site || SITE;
    if (enCours) return enCours;
    return enCours = prend(site + 'maj.json?t=' + Date.now(), 'text').then(function (t) { return app('maj/liste', t); }).then(function (r) {
      if (r.etat !== 'manque') return r;
      var l = r.l.slice();
      function suite() { var x = l.shift(); return x ? prend(site + x[0] + '?h=' + x[1].slice(0, 16), 'arrayBuffer').then(function (b) { return app('maj/fichier?c=' + encodeURIComponent(x[0]), b); }).then(suite) : null; }
      return Promise.all([suite(), suite(), suite(), suite()]).then(function () { return app('maj/fin'); });
    }).finally(function () { enCours = null; });
  }
  function octets(b64) { var s = atob(b64), t = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) t[i] = s.charCodeAt(i); return t; }
  window.Capacitor = {
    ordinateur: '__SYSTEME__',
    isNativePlatform: function () { return true; },
    Plugins: {
      Maj: { cherche: cherche, applique: function () { return app('maj/applique').then(function () { location.replace('/'); }); }, demarree: function () { return app('maj/demarree'); } },
      Filesystem: { writeFile: function (o) { return app('enregistre?c=' + encodeURIComponent(o.path), octets(o.data)); } },
      Fenetre: { plein: function () { return app('plein'); } }
    }
  };
  addEventListener('keydown', function (e) { if (e.key === 'F11' && !e.repeat) { e.preventDefault(); app('plein'); } });
})();
