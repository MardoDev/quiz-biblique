/* ---------- Musique de fond ----------
   Trois instrumentaux composés pour l'application, et ceux que chacun ajoute.
   Les morceaux ajoutés restent sur le téléphone, dans IndexedDB : rien n'est envoyé. */
var AIRS = [['matin', 'Au matin', 'Piano calme'], ['sentier', 'Sur le sentier', 'Guitare et clochettes, plus vif'], ['veillee', 'Veillée', 'Nappes lentes, pour prier']], VOLM = [0, .22, .45, .8];
var lecteurM = null, airM = '', urlM = '', miensM = null, demandeM = 0, bdM = null, pretM = false, essaisM = 0, reposM = 0;
function musicale() { return !window.APERCU; }
function baseM() {
  return bdM = bdM || new Promise(function (ok, non) {
    var r = indexedDB.open('quiz-biblique-musique', 1);
    r.onupgradeneeded = function () { r.result.createObjectStore('morceaux', { keyPath: 'id' }); };
    r.onsuccess = function () { ok(r.result); }; r.onerror = r.onblocked = function () { bdM = null; non(r.error); };
  });
}
function rangeM(mode, f) { return baseM().then(function (b) { return new Promise(function (ok, non) { var t = b.transaction('morceaux', mode), q = f(t.objectStore('morceaux')); t.oncomplete = function () { ok(q.result); }; t.onerror = t.onabort = function () { non(t.error || q.error); }; }); }); }
/* La liste garde les noms seulement ; le son est lu au moment de jouer. */
function listeM() { return miensM ? Promise.resolve(miensM) : rangeM('readonly', function (s) { return s.getAll(); }).then(function (l) { return miensM = l.sort(function (a, b) { return a.d - b.d; }).map(function (x) { return { id: x.id, nom: x.nom, o: x.son.size }; }); }, function () { return miensM = []; }); }
function ordreM() {
  var c = S.regl.air, m = (miensM || []).map(function (x) { return x.id; }), a = AIRS.map(function (x) { return x[0]; });
  if (c === 'miens') return m.length ? m : a;
  return c === 'tous' || (a.indexOf(c) < 0 && m.indexOf(c) < 0) ? a : [c];
}
function sonM(id) {
  if (AIRS.some(function (a) { return a[0] === id; })) return fetch('musique/' + id + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.blob(); });
  return rangeM('readonly', function (s) { return s.get(id); }).then(function (x) { if (!x) throw 0; return x.son; });
}
/* Silence quand l'application n'est plus à l'écran, et avant le premier toucher. */
function permisM() { return musicale() && S.regl.mus && !calme() && pretM && !document.hidden; }
function joueM(id) {
  var n = ++demandeM; airM = id;
  sonM(id).then(function (b) {
    if (n !== demandeM) return;
    if (!lecteurM) {
      lecteurM = new Audio(); lecteurM.id = 'musique';
      lecteurM.addEventListener('ended', function () { essaisM = 0; suivantM(); });
      lecteurM.addEventListener('error', function () { if (lecteurM.getAttribute('src')) echecM(); });
    }
    if (urlM) URL.revokeObjectURL(urlM);
    lecteurM.src = urlM = URL.createObjectURL(b); lecteurM.volume = VOLM[S.regl.volm] || VOLM[2];
    if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: nomM(id), artist: 'Quiz biblique' });
    lanceM();
  }).catch(function () { if (n === demandeM) echecM(); });
}
function nomM(id) { var a = AIRS.concat((miensM || []).map(function (x) { return [x.id, x.nom]; })).filter(function (x) { return x[0] === id; })[0]; return a ? a[1] : 'Musique'; }
/* Un morceau illisible ou pas encore téléchargé : on passe au suivant, sans tourner en rond. */
function echecM() { airM = ''; if (++essaisM < 4) suivantM(); else reposM = Date.now() + 60000; }
function lanceM() { if (!permisM()) return; var p = lecteurM.play(); if (p) p.catch(function () { /* le prochain toucher relance */ }); }
function suivantM(depart) { var l = ordreM(), i = l.indexOf(depart || airM); if (permisM()) joueM(depart ? l[Math.max(0, i)] : l[(i + 1) % l.length]); }
function musique() {
  if (!permisM()) { if (lecteurM) lecteurM.pause(); return; }
  if (lecteurM && airM && ordreM().indexOf(airM) >= 0) { if (lecteurM.paused && lecteurM.getAttribute('src')) lanceM(); return; }
  if ((airM && ordreM().indexOf(airM) >= 0) || Date.now() < reposM) return;
  listeM().then(function () { if (permisM() && ordreM().indexOf(airM) < 0) { essaisM = 0; var l = ordreM(); joueM(l[l.length > 1 && S.regl.air === 'tous' ? auj() % l.length : 0]); } });
}
/* Dans la prière et la méditation, l'air le plus calme prend la place, sauf si la personne a choisi le sien. */
function ambianceM() { if (S.regl.air === 'tous' && airM && airM !== 'veillee' && /^#\/(recueil|priere|rendezvous)/.test(location.hash) && permisM()) joueM('veillee'); }
function regleM(k, v) { S.regl[k] = v; garde(); }
function basculeM() { regleM('mus', !S.regl.mus); pretM = true; reposM = 0; musique(); }
/* On n'annonce la musique que lorsqu'on l'entend. */
function confirmeM() {
  var t0 = Date.now(), b = setInterval(function () {
    var on = lecteurM && !lecteurM.paused && lecteurM.currentTime > 0; if (!S.regl.mus) { clearInterval(b); return; }
    if (on || Date.now() - t0 > 5000) { clearInterval(b); toast(on ? 'Musique activée.' : 'La musique n’a pas pu démarrer. Vérifiez Internet, puis réessayez.'); }
  }, 150);
}
function boutonM() {
  if (!musicale()) return null;
  function dit() { b.setAttribute('aria-pressed', String(!!S.regl.mus)); b.replaceChildren(ic(S.regl.mus ? 'note' : 'muet')); }
  var b = h('button', { cl: 'rond', type: 'button', 'aria-label': 'Musique de fond', clic: function () { basculeM(); dit(); if (S.regl.mus) confirmeM(); else toast('Musique coupée.'); } }); dit(); return b;
}
function ajouteM(fs) {
  var l = [].slice.call(fs), bons = 0, faux = [], pleine = false;
  function un() {
    var f = l.shift(); if (!f) return;
    return (!f.size ? Promise.reject('est vide') : f.size > 40e6 ? Promise.reject('dépasse 40 Mo') : miensM.length >= 30 ? Promise.reject('dépasse la limite de 30 morceaux') : lisible(f)).then(function () {
      var x = { id: 'm' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), nom: f.name.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Sans titre', d: Date.now() + bons, son: new Blob([f], { type: f.type || 'audio/mpeg' }) };
      return rangeM('readwrite', function (s) { return s.put(x); }).then(function () { miensM.push({ id: x.id, nom: x.nom, o: f.size }); bons++; }, function () { pleine = true; throw 'n’a pas pu être gardé, faute de place'; });
    }).catch(function (e) { faux.push(typo('« ' + f.name.slice(0, 60) + ' » ' + (typeof e === 'string' ? e : 'n’a pas pu être ajouté') + '.')); }).then(function () { if (!pleine) return un(); });
  }
  return listeM().then(un).then(function () {
    if (bons) { regleM('mus', true); regleM('air', 'miens'); pretM = true; airM = ''; reposM = 0; musique(); }
    if (location.hash === '#/musique') rend(true);
    if (faux.length) feuille(bons ? 'Certains fichiers n’ont pas été ajoutés' : 'Aucun morceau ajouté', faux.slice(0, 8).map(function (t) { return h('p', {}, t); }), [B('Compris', ferme)]); else if (bons) toast(pl(bons, 'morceau ajouté', 'morceaux ajoutés') + ', disponible' + (bons > 1 ? 's' : '') + ' sans Internet.');
  });
}
function lisible(f) { return f.arrayBuffer().then(function () { return new Promise(function (ok, non) { var a = new Audio(), u = URL.createObjectURL(f), t = setTimeout(function () { fin(non, 'met trop de temps à s’ouvrir'); }, 15000); function fin(g, v) { clearTimeout(t); a.onerror = a.onloadedmetadata = null; a.removeAttribute('src'); URL.revokeObjectURL(u); g(v); } a.preload = 'metadata'; a.onloadedmetadata = function () { fin(ok); }; a.onerror = function () { fin(non, 'ne peut pas être lu comme un son'); }; a.src = u; }); }); }
function retireM(x) {
  feuille('Retirer ce morceau ?', [h('p', {}, typo('« ' + x.nom + ' » sera retiré de l’application. Votre fichier d’origine reste sur le téléphone.'))], [B('Retirer', function () {
    rangeM('readwrite', function (s) { return s.delete(x.id); }).then(function () { miensM = miensM.filter(function (y) { return y.id !== x.id; }); if (S.regl.air === x.id || (S.regl.air === 'miens' && !miensM.length)) regleM('air', 'tous'); if (airM === x.id) { demandeM++; airM = ''; if (lecteurM) lecteurM.pause(); musique(); } rend(true); }, function () { ferme(); toast('Ce morceau n’a pas pu être retiré.'); });
  }), B('Annuler', ferme, 'second')]);
}
function ecranMusique() {
  if (!musicale()) return [retour('#/reglages', 'Musique de fond'), h('p', {}, 'Disponible dans l’application en ligne.')];
  if (!miensM) { listeM().then(function () { if (location.hash === '#/musique') rend(true); }); return [retour('#/reglages', 'Musique de fond'), h('p', { cl: 'doux' }, 'Ouverture…')]; }
  var fich = h('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.aac,.ogg,.wav,.flac', multiple: true, hidden: true, onchange: function () { if (fich.files.length) { aj.disabled = true; ajouteM(fich.files).then(function () { aj.disabled = false; fich.value = ''; }); } } }), aj = B([ic('plus'), 'Ajouter mes instrumentaux'], function () { fich.click(); });
  function choix(id, nom, sous) { var on = S.regl.air === id; return h('button', { cl: 'air', type: 'button', role: 'radio', 'aria-checked': String(on), clic: function () { regleM('air', id); regleM('mus', true); pretM = true; reposM = 0; if (ordreM().indexOf(airM) < 0 || ordreM().length === 1) airM = ''; musique(); rend(true); } }, ic(on ? 'coche' : 'note'), h('span', {}, h('b', {}, typo(nom)), h('small', {}, typo(sous)))); }
  var marche = h('button', { cl: 'inter', type: 'button', role: 'switch', 'aria-checked': String(!!S.regl.mus), clic: function () { basculeM(); marche.setAttribute('aria-checked', String(!!S.regl.mus)); } }, 'Musique de fond', h('i'));
  return [retour('#/reglages', 'Musique de fond'), h('div', { cl: 'pile', style: 'gap:24px' }, marche,
    ios() ? h('p', { cl: 'doux' }, 'Sur iPhone et iPad, réglez le volume avec les boutons de l’appareil.') : seg('Volume', [[1, 'Doux'], [2, 'Moyen'], [3, 'Fort']], S.regl.volm, function (v) { S.regl.volm = v; if (lecteurM) lecteurM.volume = VOLM[v]; }),
    h('div', { role: 'radiogroup', 'aria-label': 'Musiques de l’application' }, h('h2', {}, 'Musiques de l’application'), choix('tous', 'Toutes, à la suite', 'Et la plus calme pendant la prière'), AIRS.map(function (a) { return choix(a[0], a[1], a[2]); })),
    h('div', { cl: 'pile', style: 'gap:12px' }, h('h2', {}, 'Mes instrumentaux'), miensM.length ? h('div', { role: 'radiogroup', 'aria-label': 'Mes instrumentaux' }, miensM.length > 1 ? choix('miens', 'Tous mes morceaux, à la suite', pl(miensM.length, 'morceau', 'morceaux')) : null, miensM.map(function (x) { return h('div', { cl: 'airL' }, choix(x.id, x.nom, (x.o / 1e6).toFixed(1).replace('.', ',') + ' Mo'), h('button', { cl: 'rond', type: 'button', 'aria-label': 'Retirer ' + x.nom, clic: function () { retireM(x); } }, ic('croix'))); })) : null,
      aj, fich, h('p', { cl: 'doux petit' }, selon('Choisissez des fichiers audio de ce téléphone. Ils restent dans l’application, sans être envoyés ni partagés, et se jouent sans Internet.'))))];
}
if (musicale()) {
  // Les navigateurs n'autorisent le son qu'après un premier geste.
  ['pointerup', 'keyup'].forEach(function (e) { document.addEventListener(e, function () { pretM = true; setTimeout(musique, 0); }, true); });
  document.addEventListener('visibilitychange', musique); addEventListener('pagehide', function () { if (lecteurM) lecteurM.pause(); }); addEventListener('hashchange', ambianceM);
}
