/* Quiz biblique : application autonome, sans serveur ni suivi. Tout reste sur le téléphone. */
(function () {
'use strict';
var D = window.DONNEES, VERSION = '__VERSION__', COMPTE = 'https://script.google.com/macros/s/AKfycbyLZuM5TCplbz47sKNplRrJ8XrqL1wuAk8aFw41jtM0IASRLiMXtDJBZb9sahY4wbrpeQ/exec';
/* Dans l'application des magasins, le partage et les fichiers passent par le téléphone. */
var NATIF = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()), PL = NATIF ? window.Capacitor.Plugins : {}, SITE = 'https://mardodev.github.io/quiz-biblique/';
/* Programme pour ordinateur (dossier ordinateur/ du dépôt) : même pont que sur téléphone. */
var ORDI = NATIF && !!window.Capacitor.ordinateur;
var app = document.getElementById('app'), annonce = document.getElementById('annonce'), LETTRES = 'ABCD';
var CHAP = ['', 'Premiers pas', 'En chemin', 'Plus loin', 'Les hauteurs'];
var THEMES = { Devinette: 'Qui suis-je ?', Question: 'Culture biblique', Histoire: 'Récits', Parabole: 'Paraboles', 'Âge': 'Âges', Foi: 'Vivre avec Dieu', Verset: 'Versets' };
var INTERVALLES = [1, 3, 7, 16, 35];

/* ---------- Mémoire du téléphone ---------- */
var CLE = 'quiz-biblique', NEUF = { v: 1, cat: '', nom: '', but: 10, pts: 0, etapes: { E: {}, J: {} }, jours: {}, q: {}, revue: {}, rec: {}, defi: {}, fav: [], badges: {}, regl: { son: true, vib: true, theme: 'clair', logo: 1, taille: 1, duree: 30, commun: true, mus: true, air: 'tous', volm: 2 }, cours: null, jeux: {}, lus: {}, dec: {}, rev: {}, part: {}, favt: {}, mot: { d: 0, l: [], fini: 0 }, motg: 0, libre: {}, tro: {}, niv: 0, der: '', carte: { s: 0, f: 'p' }, file: [], lac: {}, lire: {}, plan: {}, rdv: {}, notes: {}, deb: '', inst: { d: 0, vu: 0, ok: 0 }, prie: {}, an: {} };
var S = lis();
function copie(o) { return JSON.parse(JSON.stringify(o)); }
function fusion(o) { var n = copie(NEUF); if (o && typeof o === 'object') Object.keys(n).forEach(function (k) { if (o[k] !== undefined && (n[k] === null || o[k] === null || typeof o[k] === typeof n[k])) n[k] = n[k] && typeof n[k] === 'object' && !Array.isArray(n[k]) ? Object.assign(n[k], o[k]) : o[k]; }); return n; }
/* Le thème clair porte les couleurs du logo et devient le thème de départ. Ceux qui avaient le sombre d'origine y passent une fois ; le bandeau permet d'y revenir. */
var changeT; // posé par lis(), appelé plus haut : ne pas l’initialiser ici
function lis() { try { var o = JSON.parse(localStorage.getItem(CLE)); if (o && o.regl && !o.regl.logo) { if (o.regl.theme === 'sombre') { o.regl.theme = 'clair'; changeT = true; } o.regl.logo = 1; } return fusion(o); } catch (e) { return copie(NEUF); } }
/* Rend faux, et le dit une fois par minute, si le téléphone refuse d'enregistrer. */
var panneG = 0;
function garde() { var ok = true; try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) { ok = false; if (Date.now() - panneG > 6e4) { panneG = Date.now(); setTimeout(function () { toast(selon('Le téléphone n’a pas pu enregistrer. Libérez de la place, puis réessayez.')); }, 50); } } if (typeof bientot === 'function' && suivi) bientot(20000); return ok; }

/* ---------- Outils ---------- */
function h(nom, p) {
  var e = document.createElement(nom); p = p || {};
  Object.keys(p).forEach(function (k) {
    var v = p[k]; if (v === null || v === undefined || v === false) return;
    if (k === 'cl') e.className = v; else if (k === 'clic') e.addEventListener('click', v); else if (k === 'html') e.innerHTML = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v);
  });
  for (var i = 2; i < arguments.length; i++) ajoute(e, arguments[i]);
  return e;
}
function ajoute(e, x) { if (Array.isArray(x)) x.forEach(function (y) { ajoute(e, y); }); else if (x !== null && x !== undefined && x !== false) e.append(x); }
function typo(s) { return String(s).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); }
function pl(n, m, m2) { return n + '\u00a0' + (n > 1 ? m2 || m + 's' : m); }
function jour(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function numero(j) { var p = j.split('-'); return Math.round(Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5); }
function auj() { return numero(jour()); }
function dejour(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
function hasard(graine) { return function () { graine = (graine + 0x6D2B79F5) | 0; var t = Math.imul(graine ^ graine >>> 15, 1 | graine); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function melange(l, r) { l = l.slice(); r = r || Math.random; for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
var DESSINS = { copier: 'M9 9h11v12H9zM5 15H4V3h11v2', droite: 'M9 5l7 7-7 7', monde: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', lettre: 'M3 6h18v12H3zM3 7l9 7 9-7', note: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', muet: 'M9 18V9m0-4l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM3 3l18 18', plus: 'M12 5v14M5 12h14', sentier: 'M4 21h9a4 4 0 0 0 0-8h-3a4 4 0 0 1 0-8h5M19 5h.010', jouer: 'M7 4l13 8-13 8z', livre: 'M12 6c-2-2-5-2-9-2v15c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zm0 0v15', courbe: 'M4 20V10m6 10V4m6 16v-7m5 7H3', roue: 'M4 7h10m4 0h2M4 17h2m4 0h10M16 4.500v5M8 14.500v5', croix: 'M6 6l12 12M18 6L6 18', coche: 'M4 12.500l5.500 5.500L20 7', etoile: 'M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z', temps: 'M12 8v5l3 2M9 2h6M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', calendrier: 'M4 6h16v14H4zM4 11h16M8 3v4m8-4v4', refaire: 'M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5', oeil: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', entrer: 'M13 4h6v16h-6M3 12h11m-4-4l4 4-4 4', voix: 'M5 9v6h4l6 4V5L9 9zM18 9a4 4 0 0 1 0 6', groupe: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zm-7 9c0-4 3-6 7-6s7 2 7 6M16 4.500a3.500 3.500 0 0 1 0 6.500m2 3.500c2.500.7 4 2.500 4 5.500', coeur: 'M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 15 12 20z', partage: 'M12 15V3m0 0L8 7m4-4l4 4M5 12v8h14v-8', gauche: 'M15 5l-7 7 7 7', mots: 'M3 5h8v6H3zM14 5h7v6h-7zM3 14h5v6H3zM11 14h10v6H11z', loupe: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm5-2l5 5', cadenas: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.500 9h.010', hasard: 'M4 4h16v16H4zM8.500 8.500h.010M15.500 8.500h.010M12 12h.010M8.500 15.500h.010M15.500 15.500h.010', ruban: 'M12 14a5.500 5.500 0 1 0 0-11 5.500 5.500 0 0 0 0 11zM8.500 13L7 21l5-2.500L17 21l-1.500-8', cible: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-4.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zm0-4.500h.010', rond: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', paires: 'M3 4h8v7H3zM13 13h8v7h-8zM15 7.500h5M4 16.500h5', balance: 'M3 12.500l3.500 3.500L12 9M14 9l6 7M20 9l-6 7', suite: 'M4 6h16M4 11h9M4 18h6m4 0h6m0 0l-3-3m3 3l-3 3', pile: 'M4 5h4v15H4zM10 5h4v15h-4zM16.500 5.500l3.500-1 3 14-3.500 1z', grille: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', installer: 'M12 3v11m0 0l-4-4m4 4l4-4M5 20h14' };
function ic(n, plein) { var s = h('span', { html: '<svg class="i' + (plein ? ' plein' : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + DESSINS[n] + '"/></svg>' }); return s.firstChild; }
function flamme() { return h('span', { html: '<svg viewBox="0 0 34 46" aria-hidden="true"><path fill="#d3202e" d="M17 0c3 10 14 15 14 29a14 14 0 0 1-28 3c0-9 6-11 8-18 2 3 3 5 3 8 4-6 5-13 3-22z"/><path fill="#f2b705" d="M18 14c1 9 8 11 8 19a9 9 0 0 1-18 0c0-7 8-9 10-19z"/><path fill="#fff6df" d="M17.500 27c.5 4 4 5 4 9a4.500 4.500 0 0 1-9 0c0-4 4-5 5-9z"/></svg>' }).firstChild; }
/* Si l'action prend du temps, le bouton attend sa fin avant de répondre à nouveau. */
function B(t, f, cl, plus) { return h('button', Object.assign({ cl: 'b' + (cl ? ' ' + cl : ''), type: 'button', clic: function (e) { var b = this, r = f && f.call(b, e); if (r && r.then) { b.disabled = true; b.setAttribute('aria-busy', 'true'); var fin = function () { b.disabled = false; b.removeAttribute('aria-busy'); }; r.then(fin, fin); } } }, plus || {}), t); }
function jauge(p, nom) { return h('div', { cl: 'jauge', role: 'progressbar', 'aria-label': nom, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(p * 100) }, h('i', { style: 'transform:scaleX(' + Math.min(1, p) + ')' })); }

/* Sons courts, fabriqués sur place */
var ctx;
function son(notes) {
  if (!S.regl.son) return;
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
    notes.forEach(function (n, i) { var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .1; o.type = 'triangle'; o.frequency.value = n; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .24); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + .26); }); } catch (e) {}
}
function vibre(m) { if (S.regl.vib && navigator.vibrate) try { navigator.vibrate(m); } catch (e) {} }
function apparence() { var r = document.documentElement, c = S.regl.theme === 'clair' || (S.regl.theme === 'auto' && matchMedia('(prefers-color-scheme:light)').matches); r.dataset.theme = c ? 'clair' : 'sombre'; r.style.setProperty('--taille', S.regl.taille); document.querySelector('meta[name=theme-color]').content = c ? '#ffffff' : '#000000'; if (NATIF && PL.SystemBars) PL.SystemBars.setStyle({ style: c ? 'LIGHT' : 'DARK' }).catch(function () {}); }

/* ---------- Série, objectif, révision, badges ---------- */
/* Un jour de repos par semaine ne casse pas la série. */
function serie() {
  var n = 0, d = auj(), repos = -99; if (!S.jours[dejour(d)]) d--;
  for (;; d--) { if (S.jours[dejour(d)]) n++; else if ((repos === -99 || repos - d >= 7) && S.jours[dejour(d - 1)]) repos = d; else return n; }
}
function dujour() { return S.jours[jour()] || 0; }
function dues() { var a = auj(); return Object.keys(S.revue).filter(function (id) { return S.revue[id][1] <= a && (/^[TSFBM]\d+\.\d+\.\d+$/.test(id) || exercice(id)); }); }
function note(id, juste) {
  // Les exercices tirés du texte sont comptés ensemble, pour ne pas remplir la mémoire.
  var g = /^(?:[TSBMLAH]|F\d)/.test(id), c = g ? 'BIBLE' : id, s = S.q[c] = S.q[c] || [0, 0], r = S.revue[id]; s[juste ? 0 : 1]++;
  if (/^[LAH]/.test(id)) { S.jours[jour()] = dujour() + 1; return; }
  if (!juste) S.revue[id] = [0, auj()];
  else if (r && r[1] <= auj()) { if (r[0] >= INTERVALLES.length) delete S.revue[id]; else S.revue[id] = [r[0] + 1, auj() + INTERVALLES[r[0]]]; }
  S.jours[jour()] = dujour() + 1;
}
var BADGES = [
  ['pas', 'Premier pas', 'Terminer une étape', function () { return faites() >= 1; }],
  ['trois', 'Trois étoiles', 'Réussir une étape sans aucune erreur', function () { return ['E', 'J'].some(function (c) { return Object.keys(S.etapes[c]).some(function (k) { return S.etapes[c][k] === 3; }); }); }],
  ['sem', 'Lampe allumée', 'Une série de 7 jours', function () { return serie() >= 7; }],
  ['mois', 'Fidèle', 'Une série de 30 jours', function () { return serie() >= 30; }],
  ['cent', 'Cent bonnes réponses', 'Répondre juste 100 fois', function () { return justes() >= 100; }],
  ['mille', 'Mille bonnes réponses', 'Répondre juste 1 000 fois', function () { return justes() >= 1000; }],
  ['vite', 'Course de Pierre et Jean', '15 bonnes réponses contre la montre', function () { return (S.rec.chrono || 0) >= 15; }],
  ['defi', 'Dix sur dix', 'Un défi du jour parfait', function () { return Object.keys(S.defi).some(function (k) { return S.defi[k].split('1').length === 11; }); }],
  ['chap', 'En chemin', 'Terminer un chapitre du sentier', function () { return [1, 2, 3, 4].some(function (n) { return chapFini(n); }); }],
  ['tout', 'Au sommet', 'Terminer tout le sentier', function () { return faites() >= D.p[S.cat].length; }]
];
function justes() { return Object.keys(S.q).reduce(function (n, k) { return n + S.q[k][0]; }, 0); }
function faites() { return Object.keys(S.etapes[S.cat] || {}).length; }
function chapFini(n) { return D.p[S.cat].every(function (e, i) { return e[0] !== n || S.etapes[S.cat][i]; }); }
function nouveauxBadges() { return BADGES.filter(function (b) { if (!S.badges[b[0]] && b[3]()) { S.badges[b[0]] = jour(); return true; } }); }

/* ---------- Exercices ---------- */
function exercice(id) {
  var q, n, v; if (/^(?:[TSBMLAH]|F\d)/.test(id)) return genere(id);
  if ((q = D.q[id])) return { id: id, k: 'qcm', t: q[2], q: q[3], a: q[4], x: q.slice(5, 8), v: [q[9] || q[8], q[10] || ''], cle: q[11] };
  if ((q = D.i[id])) return { id: id, k: 'ind', t: 'Devinette', q: 'Qui suis-je ?', a: q[1], x: q.slice(2, 5), ind: q.slice(5, 9), v: [q[9], ''] };
  n = +id.slice(1); v = D.v[n]; if (!v) return null;
  if (id[0] === 'O') return { id: id, k: 'ordre', t: 'Verset', v: v, cle: v[2] };
  if (id[0] !== 'R') return null;
  var livre = v[0].replace(/ \d+:\d+$/, ''), g = hasard(n + 7), autres = melange(D.v.map(function (x) { return x[0]; }).filter(function (r) { return r !== v[0] && r.replace(/ \d+:\d+$/, '') !== livre; }), g);
  return { id: id, k: 'qcm', t: 'Verset', consigne: 'Où se trouve ce verset ?', q: '« ' + v[1] + ' »', a: v[0], x: autres.slice(0, 3), v: v, cle: v[2] };
}
function tuiles(t) {
  var m = t.split(' '), n = Math.min(8, Math.max(4, Math.ceil(m.length / 2))), r = [], i = 0;
  if (m.length <= 8) return m;
  for (var k = 0; k < n; k++) { var pas = Math.round((m.length - i) / (n - k)); r.push(m.slice(i, i + pas).join(' ')); i += pas; }
  return r;
}
function questions(f) { return Object.keys(D.q).filter(function (id) { return D.q[id][0] === S.cat && (!f || f(D.q[id])); }); }
/* D'abord ce qui n'a jamais été vu, puis ce qui a été le moins réussi. */
function pioche(ids, n) { return melange(ids).sort(function (a, b) { return poids(a) - poids(b); }).slice(0, n); }
function poids(id) { var s = S.q[id]; return s ? 1 + s[0] - s[1] * .5 : 0; }
function defiDuJour() {
  var g = hasard(auj() * 31 + (S.cat === 'E' ? 1 : 2)), r = [];
  [3, 3, 2, 2].forEach(function (n, i) { r = r.concat(melange(questions(function (q) { return q[1] === i + 1; }).sort(), g).slice(0, n)); });
  return r;
}
function versetDuJour() { var o = melange(D.v.map(function (x, i) { return i; }), hasard(1910)); return D.v[o[auj() % o.length]]; }

/* ---------- Parties ---------- */
var P = null, minuteur = null;
function lance(mode, titre, ids, plus) {
  P = Object.assign({ mode: mode, titre: titre, file: ids, i: 0, vus: ids.length, bons: 0, rates: [], traces: '', pts: 0, date: jour(), cat: S.cat }, plus || {});
  if (!ids.length) return;
  if (ids.length > 1 && ids[0] === S.deb) { ids[0] = ids[1]; ids[1] = S.deb; }
  S.deb = ids[0];
  if (mode === 'chrono') P.fin = Date.now() + 60000;
  sauve(); if (location.hash === '#/partie') rend(); else location.hash = '#/partie';
}
/* Une partie reprise ou rejouée ne présente jamais ses questions dans le même ordre. */
function autreOrdre(l, premier) { var r = melange(l); if (r.length > 1 && r[0] === premier) r.push(r.shift()); return r; }
function reprends() {
  P = copie(S.cours); var i = P.i, n = Math.max(i, P.vus), f = P.file;
  // Les questions manquées, ajoutées à la fin, restent à la fin.
  P.file = f.slice(0, i).concat(autreOrdre(f.slice(i, n), f[i]), autreOrdre(f.slice(n), f[i])); sauve();
}
function sauve() { S.cours = P && P.mode !== 'chrono' && !P.fini ? copie(P) : null; garde(); }
function etape(i) { lance('etape', CHAP[D.p[S.cat][i][0]], melange(D.p[S.cat][i][1]), { n: i }); }
function saut(n) { var ids = questions(function (q) { return q[1] === n - 1; }); lance('saut', 'Test pour « ' + CHAP[n] + ' »', melange(ids).slice(0, 10), { n: n }); }
var JEUX = {
  chrono: function () { lance('chrono', 'Contre la montre', pioche(questions(function (q) { return q[3].length < 130; }), 60)); },
  defi: function () { if (S.defi[jour() + S.cat]) return; lance('defi', 'Défi du jour', defiDuJour()); },
  revue: function () { lance('revue', 'Révision', melange(dues()).slice(0, 12)); },
  indices: function () { lance('indices', 'Devinettes à indices', pioche(Object.keys(D.i).filter(function (k) { return D.i[k][0] === S.cat; }), 5)); },
  ordre: function () { var min = S.cat === 'E' ? 5 : 8, max = S.cat === 'E' ? 16 : 30; lance('ordre', 'Remettre en ordre', pioche(D.v.map(function (v, i) { return 'O' + i; }).filter(function (id) { var n = D.v[+id.slice(1)][1].split(' ').length; return n >= min && n <= max; }), 6)); },
  ref: function () { lance('ref', 'Où est-ce écrit ?', pioche(D.v.map(function (v, i) { return 'R' + i; }), 10)); }
};
/*__MODULES__*/
function theme(t) { lance('theme', THEMES[t], pioche(questions(function (q) { return q[2] === t; }), 10), { t: t }); }
function rejoue() { var p = P; if (p.mode === 'etape') etape(p.n); else if (p.mode === 'theme') theme(p.t); else if (p.mode === 'saut') saut(p.n); else if (p.mode === 'chap') revise(p.l, p.c); else if (p.mode === 'entr') entraine(p.axe); else if (p.mode === 'quest') questionnaire(p.qz); else if (p.mode === 'jour365') quiz365(p.n365); else JEUX[p.mode](); }

var PERTE = 5;
function repondu(ex, juste, pts, expire) {
  var premiere = P.i < P.vus, a = S.pts; note(ex.id, juste); if (premiere) trace(ex, juste);
  if (juste && decouvre(ex.cle)) (P.dec = P.dec || []).push(ex.cle);
  if (expire && premiere) { S.pts = Math.max(0, S.pts - PERTE); P.pts -= a - S.pts; P.perdu = (P.perdu || 0) + a - S.pts; P.expires = (P.expires || 0) + 1; ex.perte = a - S.pts; }
  if (premiere) { P.traces += juste ? '1' : '0'; if (juste) { P.bons++; P.pts += pts; S.pts += pts; } else P.rates.push(ex.id); }
  // Dans une étape, une question manquée revient à la fin.
  if (!juste && (P.mode === 'etape' || P.mode === 'revue' || P.mode === 'entr') && P.file.filter(function (id) { return id === ex.id; }).length < 3) P.file.push(ex.id);
  if (P.mode === 'defi') S.defi[P.date + P.cat] = P.traces;
  P.i++; sauve();
  son(juste ? [660, 880] : [220, 180]); vibre(juste ? 15 : [40, 50, 40]);
}
var suivante = null;
function avis(ex, juste, expire) {
  var neuf = juste && P.dec && P.dec[P.dec.length - 1] === ex.cle, t = expire ? 'Temps écoulé' + (ex.perte ? ', ' + ex.perte + ' points perdus' : '') : juste ? 'Bonne réponse' : ex.k === 'ordre' ? 'Voici le bon ordre' : ex.k === 'paires' ? 'Trop d’erreurs' : 'La réponse : ' + typo(ex.a);
  var suite = B('Continuer', rend, '', { id: 'suite' }), a = h('div', { cl: 'avis ' + (juste ? 'bon' : 'non') }, h('h2', {}, ic(juste ? 'coche' : expire ? 'temps' : 'croix'), t),
    expire && ex.a ? h('p', {}, 'La réponse : ', h('b', {}, typo(ex.a))) : null, ex.sol ? h('p', {}, ex.sol) : null,
    ex.v[1] ? h('blockquote', {}, typo(ex.v[1]), h('cite', {}, ex.v[0])) : ex.v[0] ? h('p', {}, h('cite', {}, 'À lire : ' + ex.v[0])) : null,
    ex.cle ? h('div', { cl: 'outils' }, neuf ? h('span', {}, 'Nouveau verset découvert') : null, h('button', { type: 'button', clic: function () { arrete(); carte(ex.cle, ex.v[0], ex.v[1]); } }, ic('image'), 'Faire une carte')) : null, suite);
  if (ex.v[1] && ex.cle) a.querySelector('.outils').append(h('button', { type: 'button', clic: function () { arrete(); suite.textContent = 'Continuer'; copieV(ex.v[0], ex.v[1]); } }, ic('copier'), 'Copier'));
  annonce.textContent = t + '. ' + (juste ? '' : ex.a || ex.v[1] || ex.sol || '');
  document.querySelector('.partie').append(a); suite.focus({ preventScroll: true }); a.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  // Question expirée : la suivante arrive seule, sauf si l'on touche l'écran pour lire tranquillement.
  if (expire) { var n = 7, p = P; suite.textContent = 'Question suivante dans ' + n + ' s'; suivante = setInterval(function () { if (document.hidden) return; if (P !== p || !a.isConnected) { arrete(); return; } if (--n <= 0) { arrete(); rend(); } else suite.textContent = 'Question suivante dans ' + n + ' s'; }, 1000); a.addEventListener('pointerdown', function () { arrete(); suite.textContent = 'Continuer'; }); }
}
function arrete() { clearInterval(suivante); suivante = null; }
/* Temps laissé pour chaque question, selon ce qu'il faut lire ou placer. */
function duree(ex) { return S.regl.duree * (ex.k === 'paires' ? 3 : ex.k !== 'qcm' ? 2 : ex.serre ? 1.5 : 1); }
function boutons(ex, fin) {
  var ch = ex.fixe ? [ex.a].concat(ex.x).sort() : melange([ex.a].concat(ex.x)), l = ch.map(function (c, i) {
    return h('button', { cl: 'rep', type: 'button', clic: function () {
      var ok = c === ex.a; if (l[0].disabled) return;
      l.forEach(function (b, j) { b.disabled = true; if (ch[j] === ex.a) { b.classList.add('juste'); b.append(ic('coche')); } else if (j === i) { b.classList.add('faux'); b.append(ic('croix')); } else b.classList.add('eteint'); });
      fin(ok);
    } }, h('i', { 'aria-hidden': 'true' }, LETTRES[i]), h('span', {}, typo(c)));
  });
  return h('div', { cl: 'choix' + (ex.serre ? ' serre' : '') }, l);
}
function enonce(t) { var m = typo(t).split('______'), e = h('h1', { cl: 'q' + (t.length > 95 ? ' long' : ''), tabindex: -1 }); m.forEach(function (x, i) { if (i) { var p = (/^[.,;:!?»…]+/.exec(x) || [''])[0]; x = x.slice(p.length); e.append(h('span', { style: 'white-space:nowrap' }, h('span', { cl: 'trou' }, h('span', { cl: 'vh' }, 'mots manquants')), p)); } e.append(x); }); return e; }

function ecranPartie() {
  clearInterval(minuteur); clearTimeout(minuteur); arrete();
  if (!P && S.cours) reprends();
  if (!P) { location.replace('#/'); return h('div'); }
  if (P.i >= P.file.length || (P.fin && Date.now() >= P.fin)) return bilan();
  var m = manque(P.file.slice(P.i, P.i + 1)); if (m.length) { chargeTous(manque(P.file)).then(rend, function () { P.file = P.file.filter(function (id, i) { return i < P.i || !manque([id]).length; }); P.vus = Math.min(P.vus, P.file.length); horsligne(); if (P.file.length > P.i) rend(); else quitte(); }); return h('main', { cl: 'partie' }, h('p', { cl: 'doux' }, 'Ouverture des textes…')); }
  var ex = exercice(P.file[P.i]), chrono = P.mode === 'chrono', corps, t;
  if (!ex) { P.file.splice(P.i, 1); if (P.i < P.vus) P.vus--; return ecranPartie(); }
  if (chrono) { t = h('span', { cl: 'temps num', role: 'timer' }); var bat = function () { var r = Math.max(0, Math.ceil((P.fin - Date.now()) / 1000)); t.textContent = r + ' s'; t.classList.toggle('fin', r <= 10); if (!r) { clearInterval(minuteur); rend(); } }; bat(); minuteur = setInterval(bat, 200); }
  var total = chrono ? 0 : duree(ex), reste = total, ligne = total ? h('div', { cl: 'sablier', 'aria-hidden': 'true' }, h('i')) : null, vue;
  if (total) {
    t = h('span', { cl: 'temps num', role: 'timer', 'aria-label': 'Secondes restantes' }, Math.ceil(total) + ' s'); var av = Date.now();
    minuteur = setInterval(function () {
      var n = Date.now(), e = Math.min(1, (n - av) / 1000); av = n; if (document.hidden || voile || !vue.isConnected) return;
      var avant = Math.ceil(reste); reste -= e; var s = Math.max(0, Math.ceil(reste)); t.textContent = s + ' s'; ligne.firstChild.style.transform = 'scaleX(' + Math.max(0, reste / total) + ')';
      var fin = s <= 5; t.classList.toggle('fin', fin); ligne.classList.toggle('fin', fin); if (fin && s && s !== avant) son([440]);
      if (reste > 0) return;
      clearInterval(minuteur); vue.querySelectorAll('button').forEach(function (b) { if (!b.closest('header')) b.disabled = true; }); vue.querySelectorAll('.rep').forEach(function (b) { if (b.lastChild.textContent === typo(ex.a)) { b.classList.add('juste'); b.append(ic('coche')); } else b.classList.add('eteint'); });
      repondu(ex, false, 0, true); avis(ex, false, true);
    }, 200);
  }
  var tete = h('header', {}, h('button', { cl: 'rond', type: 'button', 'aria-label': 'Quitter la partie', clic: quitte }, ic('croix')), chrono ? h('span', { cl: 'pousse doux' }, pl(P.bons, 'bonne réponse', 'bonnes réponses')) : jauge(P.i / P.file.length, 'Avancement'), t);
  var fini = function (pts) { return function (ok) {
    if (chrono) { clearInterval(minuteur); var p = P; repondu(ex, ok, 10); minuteur = setTimeout(function () { if (P === p && location.hash === '#/partie') rend(); }, ok ? 350 : 1300); return; }
    clearInterval(minuteur); repondu(ex, ok, typeof pts === 'function' ? pts() : pts); avis(ex, ok); }; };
  if (ex.k === 'ind') {
    var n = 1, liste = h('ol', { cl: 'indices', 'aria-live': 'polite' }), plus, montre = function () { liste.append(h('li', {}, h('b', { title: 'Points si vous trouvez maintenant' }, String(5 - n)), typo(ex.ind[n - 1]))); };
    montre(); plus = B('Indice suivant', function () { n++; montre(); if (n === 4) plus.remove(); }, 'second');
    corps = [h('p', { cl: 'consigne' }, 'Moins vous utilisez d’indices, plus vous marquez de points.'), enonce(ex.q), liste, h('div', { style: 'margin-top:18px' }, plus), boutons(ex, function (ok) { plus.remove(); fini(function () { return (5 - n) * 5; })(ok); })];
  } else if (ex.k === 'paires') corps = paires(ex, fini(15));
  else if (ex.k === 'ordre') corps = ordonne(ex, fini(15));
  else corps = [h('p', { cl: 'consigne' }, (ex.consigne || (ex.t === 'Verset' ? 'Complétez le verset, ' + ex.v[0] : typo(THEMES[ex.t]))) + (P.i >= P.vus ? ', à revoir' : '')), enonce(ex.q.replace(/^Complétez ce verset \((.+?)\) : /, function () { return ''; })), boutons(ex, fini(10))];
  return (vue = h('main', { cl: 'partie' }, tete, ligne, corps));
}
function ordonne(ex, fin) {
  var bon = ex.tu || tuiles(ex.v[1]), l = melange(bon.map(function (m, i) { return i; })), pose = [];
  if (l.every(function (x, i) { return x === i; })) l.reverse();
  var haut = h('div', { cl: 'pose tuiles', 'aria-label': 'Votre verset' }), bas = h('div', { cl: 'tuiles', style: 'padding-top:18px' }), ok = B('Vérifier', verifie, '', { disabled: true });
  function dessine() {
    haut.replaceChildren.apply(haut, pose.map(function (i, k) { return h('button', { cl: 'tuile', type: 'button', clic: function () { pose.splice(k, 1); dessine(); } }, bon[i]); }));
    bas.replaceChildren.apply(bas, l.map(function (i) { var mis = pose.indexOf(i) >= 0; return h('button', { cl: 'tuile' + (mis ? ' vide' : ''), type: 'button', disabled: mis, clic: function () { pose.push(i); dessine(); } }, bon[i]); }));
    ok.disabled = pose.length < bon.length;
  }
  function verifie() {
    var juste = pose.map(function (i) { return bon[i]; }).join(' ') === bon.join(' ');
    [].forEach.call(haut.children, function (b, k) { b.disabled = true; b.classList.add(bon[pose[k]] === bon[k] ? 'ok' : 'ko'); });
    bas.remove(); ok.remove(); fin(juste);
  }
  dessine();
  return [h('p', { cl: 'consigne' }, ex.consigne || 'Remettez le verset dans l’ordre'), h('h1', { cl: 'q', tabindex: -1 }, ex.titre || ex.v[0]), haut, bas, h('div', { style: 'margin-top:auto;padding-top:20px' }, ok)];
}
function quitte() { clearInterval(minuteur); clearTimeout(minuteur); arrete(); var k = P ? P.mode : '', o = k === 'chap' ? '#/bible/' + P.l + '/' + P.c : k === 'entr' ? '#/coach' : k === 'jour365' ? '#/defi365' : !k || k === 'etape' || k === 'saut' ? '#/' : '#/jouer'; if (P && (P.fini || k === 'chrono')) P = null; location.hash = o; }

/* ---------- Bilan ---------- */
function bilan() {
  var p = P, n = p.mode === 'chrono' ? p.traces.length : p.vus, err = p.rates.length, titre, haut, txt, avance = false, prem = !p.fini;
  if (prem) {
    p.fini = true;
    if (p.mode === 'etape') { var et = err === 0 ? 3 : err <= 2 ? 2 : 1, av = S.etapes[p.cat][p.n] || 0; avance = !av; S.etapes[p.cat][p.n] = Math.max(av, et); p.et = et; if (avance) allume = p.n; }
    if (p.mode === 'saut') { p.passe = p.bons >= 8; if (p.passe) D.p[p.cat].forEach(function (e, i) { if (e[0] < p.n && !S.etapes[p.cat][i]) S.etapes[p.cat][i] = 1; }); }
    if (p.mode === 'chrono') { p.record = p.bons > (S.rec.chrono || 0); if (p.record) S.rec.chrono = p.bons; }
    if (p.mode === 'chap') { p.et = err === 0 ? 3 : err <= 2 ? 2 : p.bons ? 1 : 0; var kc = p.l + '.' + p.c; if (p.et) S.rev[kc] = Math.max(S.rev[kc] || 0, p.et); }
    if (p.mode === 'quest') S.rec['s:' + p.qz] = Math.max(S.rec['s:' + p.qz] || 0, p.bons);
    if (p.mode === 'jour365' && S.an.d) { S.an.q = S.an.q || {}; if (!S.an.q[p.n365] || +S.an.q[p.n365].split('/')[0] < p.bons) S.an.q[p.n365] = p.bons + '/' + n; }
    p.badges = gains(); S.cours = null; garde(); son([523, 659, 784]);
  }
  if (p.mode === 'etape') { titre = p.et === 3 ? 'Étape parfaite' : 'Étape réussie'; haut = h('div', { cl: 'grandes', role: 'img', 'aria-label': pl(p.et, 'étoile') + ' sur 3' }, [1, 2, 3].map(function (i) { return ic('etoile', i <= p.et); })); txt = p.et === 3 ? 'Aucune erreur : la lumière avance sur le sentier.' : 'Les questions manquées reviendront dans vos révisions.'; }
  else {
    haut = h('p', { cl: 'gros num' }, p.mode === 'chrono' ? String(p.bons) : p.bons + '/' + n);
    titre = p.mode === 'chrono' ? (p.record ? 'Nouveau record' : 'Temps écoulé') : p.mode === 'saut' ? (p.passe ? 'Chapitre ouvert' : 'Pas encore') : p.bons === n ? 'Sans faute' : 'Terminé';
    txt = p.mode === 'chrono' ? 'Bonnes réponses en 60 secondes. Votre record : ' + (S.rec.chrono || 0) + '.' : p.mode === 'saut' ? (p.passe ? 'Vous pouvez commencer « ' + CHAP[p.n] + ' ».' : 'Il faut 8 bonnes réponses sur 10. Le sentier vous y prépare.') : p.mode === 'chap' ? p.titre + ', meilleure révision : ' + (S.rev[p.l + '.' + p.c] || 0) + ' étoiles sur 3.' : p.mode === 'defi' ? 'Un nouveau défi vous attend demain.' : err ? 'Les questions manquées reviendront dans vos révisions.' : '';
  }
  return h('main', { cl: 'partie' }, h('div', { cl: 'bilan' }, haut, h('div', {}, h('h1', { tabindex: -1 }, titre), h('p', { cl: 'doux' }, typo(txt))),
    h('dl', { cl: 'faits' }, [['Points', (p.pts < 0 ? '−' : '+') + Math.abs(p.pts)], ['Bonnes réponses', p.bons + '/' + n], ['Série', pl(serie(), 'jour')]].map(function (x) { return h('div', {}, h('dt', {}, x[0]), h('dd', { cl: 'num' }, x[1])); })),
    p.badges && p.badges.length ? h('p', { cl: 'note' }, typo('Récompense obtenue : ' + p.badges.join(', '))) : null,
    p.expires ? h('p', { cl: 'doux' }, pl(p.expires, 'question expirée', 'questions expirées') + (p.perdu ? ' : ' + p.perdu + ' points perdus' : '') + '. La durée se règle dans les réglages.') : null,
    conseil(p),
    p.dec && p.dec.length ? h('div', {}, h('h2', { style: 'margin-bottom:10px' }, pl(p.dec.length, 'verset découvert', 'versets découverts')), h('div', { cl: 'puces' }, p.dec.slice(0, 8).map(function (k) { return h('a', { href: '#/bible/' + k.replace(/\./g, '/') }, ref(k)); }))) : null,
    err ? h('div', {}, h('h2', { style: 'margin-bottom:10px' }, 'À retenir'), p.rates.slice(0, 12).map(function (id) { var e = exercice(id); return !e || e.k === 'paires' ? null : h('details', {}, h('summary', {}, typo(e.k === 'ordre' ? e.titre || e.v[0] : e.k === 'ind' ? 'Qui suis-je ? ' + e.ind[3] : e.q)), h('div', {}, e.a ? h('b', {}, typo(e.a)) : null, h('p', { cl: 'doux' }, typo(e.v[1] || e.sol || 'À lire : ' + e.v[0])), e.v[1] ? h('cite', { cl: 'petit doux' }, e.v[0]) : null)); })) : null,
    h('div', { cl: 'pile', style: 'gap:10px' }, B('Continuer', quitte, '', { id: 'finir' }), p.mode === 'defi' ? B([ic('partage'), 'Partager mon résultat'], function () { partage('Quiz biblique, défi du ' + new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ' : ' + p.bons + '/' + n + '\n' + p.traces.replace(/1/g, '🟨').replace(/0/g, '⬛')); }, 'second') : B('Rejouer', rejoue, 'second'), p.mode === 'chrono' ? null : B([ic('coeur'), 'Méditer et prier un instant'], function () { recueille(p); }, 'nu'))));
}
/* Fermer la fenêtre de partage n'est pas une panne ; tout autre échec est dit. */
function rateP(e) { if (e && (e.name === 'AbortError' || /cancel/i.test(e.message || ''))) return; toast('Le partage n’a pas abouti.'); }
function partage(t, lien) {
  var u = lien || adresse();
  if (NATIF && !ORDI) { adulte(function () { PL.Share.share({ text: t + '\n' + u, dialogTitle: 'Partager' }).catch(rateP); }); return; }
  if (navigator.share && !ORDI) navigator.share({ text: t, url: u || undefined }).catch(rateP);
  else if (navigator.clipboard) navigator.clipboard.writeText(t + (u ? '\n' + u : '')).then(function () { toast('Copié. Vous pouvez le coller dans un message.'); }, function () { toast('Le partage n’est pas disponible ici.'); });
  else toast('Le partage n’est pas disponible ici.');
}

/* Copier un verset : le texte entre guillemets, puis la référence. L'ancienne méthode sert quand le presse-papiers est refusé. */
function copie2(t) {
  function avant() { var z = h('textarea', { readonly: '', style: 'position:fixed;top:0;left:0;opacity:0' }), f = document.activeElement, ok = false; z.value = t; document.body.append(z); z.select(); try { ok = document.execCommand('copy'); } catch (e) {} z.remove(); if (f && f.focus) f.focus({ preventScroll: true }); if (!ok) throw Error('copie'); }
  return navigator.clipboard ? navigator.clipboard.writeText(t).catch(avant) : new Promise(function (ok) { avant(); ok(); });
}
function copieV(r, t) { return copie2(typo('« ' + t + ' »') + '\n' + r + ', Louis Segond 1910').then(function () { toast('Verset copié. Collez-le où vous voulez.'); }, function () { toast('La copie n’a pas abouti. Sélectionnez le texte du verset.'); }); }
function copieur(r, t) { return h('button', { cl: 'rond', type: 'button', 'aria-label': 'Copier ' + r, clic: function () { copieV(r, t); } }, ic('copier')); }

/* Partager l'application elle-même : le lien, ou le code QR à montrer à quelqu'un près de soi. */
function codeQR() { return h('div', { cl: 'qr', role: 'img', 'aria-label': 'Code QR vers le site', html: '<svg viewBox="0 0 33 33" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h33v33H0z"/><path fill="#000" d="' + QR + '"/></svg>' }); }
function partageAppli() {
  feuille('Partager l’application', [h('p', {}, 'Faites viser ce code avec l’appareil photo d’un autre téléphone, ou envoyez le lien.'), codeQR(), h('p', { cl: 'doux', style: 'text-align:center;overflow-wrap:anywhere' }, SITE.replace('https://', '').replace(/\/$/, ''))], [
    B([ic('partage'), 'Envoyer le lien'], function () { partage('Découvrez la Bible en jouant avec Quiz biblique : questions, lecture des 66 livres et prières. Gratuit, sans publicité, même sans Internet.', SITE); }),
    navigator.clipboard ? B('Copier le lien', function () { navigator.clipboard.writeText(SITE).then(function () { ferme(); toast('Lien copié.'); }, function () { toast(SITE); }); }, 'second') : null, B('Fermer', ferme, 'nu')]);
}

/* ---------- Écrans ---------- */
var allume = -1;
function tete() { var n = serie(), d = dujour(); return h('div', { cl: 'tete' }, h('div', { cl: 'serie num' + (d ? '' : ' froid'), role: 'img', 'aria-label': 'Série de ' + pl(n, 'jour') }, flamme(), String(n)), h('div', { cl: 'but' }, h('span', { cl: 'num' }, h('b', { style: 'font-weight:600' }, d >= S.but ? 'Objectif du jour atteint' : 'Objectif du jour'), Math.min(d, S.but) + '/' + S.but), jauge(d / S.but, 'Objectif du jour')), boutonM(), h('a', { cl: 'rond', href: '#/reglages', 'aria-label': 'Réglages' }, ic('roue'))); }
function ecranSentier() {
  var E = D.p[S.cat], T = S.etapes[S.cat], cur = E.findIndex(function (e, i) { return !T[i]; }), page = [tete(), bandeau(), inviter(), rendezvous(), carte365(), S.cat === 'J' ? h('a', { cl: 'ligneA', href: '#/actus' }, ic('monde'), 'Actualités chrétiennes') : null], PAS = 112;
  if (cur < 0) cur = E.length;
  if (S.cours && S.cours.cat === S.cat && S.cours.i > 0) page.push(h('button', { cl: 'jeu phare', type: 'button', style: 'margin-top:12px', clic: function () { reprends(); location.hash = '#/partie'; } }, ic('jouer', true), h('b', {}, 'Reprendre la partie'), h('small', {}, typo(S.cours.titre) + ', question ' + (S.cours.i + 1) + ' sur ' + S.cours.file.length)));
  [1, 2, 3, 4].forEach(function (n) {
    var l = E.map(function (e, i) { return i; }).filter(function (i) { return E[i][0] === n; }), H = l.length * PAS + 10, ferme = cur < l[0];
    var pt = l.map(function (i, k) { return [190 + Math.sin(k * 1.05) * 96, 56 + k * PAS]; });
    function trace(a, b) { var d = ''; for (var k = a; k <= b; k++) { var p = pt[k], q = pt[k - 1]; d += k === a ? 'M' + p[0] + ' ' + p[1] : 'C' + q[0] + ' ' + (q[1] + PAS / 2) + ' ' + p[0] + ' ' + (p[1] - PAS / 2) + ' ' + p[0] + ' ' + p[1]; } return d; }
    var c = Math.min(cur, l[l.length - 1]) - l[0], neuf = allume >= l[0] && allume === cur - 1 && c > 0 && allume + 1 <= l[l.length - 1];
    var svg = '<svg viewBox="0 0 380 ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path class="nuit" d="' + trace(0, l.length - 1) + '"/>' + (c > 0 ? '<path class="jour" d="' + trace(0, neuf ? c - 1 : c) + '"/>' + (neuf ? '<path class="jour avance" pathLength="1" d="' + trace(c - 1, c) + '"/>' : '') : '') + '</svg>';
    page.push(h('div', { cl: 'chap' }, h('div', {}, h('h2', {}, CHAP[n]), h('p', {}, l.filter(function (i) { return T[i]; }).length + ' étapes sur ' + l.length)), ferme ? h('button', { cl: 'saut pousse', type: 'button', clic: function () { saut(n); } }, 'Passer le test') : null));
    var ol = h('ol', { cl: 'sentier', html: svg, style: 'height:' + H + 'px' });
    l.forEach(function (i, k) {
      var et = T[i], ici = i === cur;
      ol.append(h('li', { style: 'left:' + pt[k][0] / 3.8 + '%;top:' + pt[k][1] + 'px', cl: pt[k][0] > 200 ? 'gauche' : '' }, h('button', { cl: 'pas' + (et ? ' fait' : ici ? ' ici' : ''), id: ici ? 'ici' : null, type: 'button', 'aria-label': 'Étape ' + (i + 1) + (et ? ', ' + pl(et, 'étoile') : ici ? ', à commencer' : ', fermée'), clic: function () { if (et || ici) etape(i); else toast('Terminez d’abord l’étape ' + (cur + 1) + '.'); } }, ici ? flamme() : String(i + 1)),
        et ? h('span', { cl: 'etoiles', 'aria-hidden': 'true' }, [1, 2, 3].map(function (x) { return ic('etoile', x <= et); })) : ici ? h('span', { cl: 'bulle', 'aria-hidden': 'true' }, cur ? 'Continuer' : 'Commencer') : null));
    });
    page.push(ol);
  });
  if (cur === E.length) page.push(h('p', { cl: 'note', style: 'margin-top:20px' }, 'Vous avez parcouru tout le sentier. Refaites les étapes pour obtenir trois étoiles partout.'));
  setTimeout(function () { var e = document.getElementById('ici'); if (e && location.hash.length < 3 && cur > 2) e.scrollIntoView({ block: 'center' }); }, 0);
  proposeUneFois(); allume = -1; return page;
}
function jeu(icone, titre, txt, f, em, off, phare) { var url = typeof f === 'string'; return h(url ? 'a' : 'button', { cl: 'jeu' + (phare ? ' phare' : ''), type: url ? null : 'button', href: url ? f : null, clic: url ? null : f, disabled: off }, ic(icone), h('b', {}, titre), h('small', {}, typo(txt)), em ? h('em', { cl: 'num' }, em) : null); }
function ecranJouer() {
  var d = S.defi[jour() + S.cat], fait = d && d.length >= 10, r = dues().length, encours = S.cours && S.cours.mode === 'defi' && S.cours.date === jour() && S.cours.cat === S.cat;
  var L = lacunes(), mj = S.mot.d === auj() && S.mot.fini;
  function g(i, t, x, f) { return h('button', { cl: 'tuileJ', type: 'button', clic: f }, ic(i), h('b', {}, typo(t)), h('small', {}, typo(x))); }
  return [h('h1', {}, 'Jouer'), h('div', { cl: 'jeux' },
    jeu('calendrier', 'Défi du jour', fait ? 'Fait. Un nouveau défi vous attend demain.' : '10 questions, les mêmes pour tout le monde aujourd’hui.', function () { if (encours) { reprends(); location.hash = '#/partie'; } else JEUX.defi(); }, d ? d.split('1').length - 1 + '/10' : '', d && !encours, !d),
    jeu('grille', 'Mot mystère', mj ? 'Fait. Un nouveau mot vous attend demain.' : 'Trouvez le mot biblique du jour en six essais.', function () { location.hash = '#/mot'; }, mj ? (S.mot.l.length + '/6') : ''),
    jeu('cible', 'S’améliorer', L.length ? 'À travailler : ' + nomAxe(L[0]) + (L.length > 1 ? ' et ' + nomAxe(L[1]) : '') + '.' : 'Vos lacunes repérées, et l’entraînement qui convient.', function () { location.hash = '#/coach'; }, r ? String(r) : '')),
    questionnaires(S.cat).length ? [h('h2', { cl: 'titre2' }, 'Questionnaires'), h('div', { cl: 'jeux' }, questionnaires(S.cat).map(function (k) { var s = D.s[k], m = S.rec['s:' + k]; return jeu('pile', typo(s.txt), (s.a ? s.a.replace(/\.?$/, '. ') : '') + pl(s.l.length, 'question') + '.', function () { questionnaire(k); }, m ? m + '/' + s.l.length : ''); }))] : null,
    h('h2', { cl: 'titre2' }, 'Les jeux'), h('div', { cl: 'grilleJ' },
      g('temps', 'Contre la montre', S.rec.chrono ? 'Record : ' + S.rec.chrono + ' en 60 secondes' : 'Le plus de réponses en 60 secondes', JEUX.chrono),
      g('oeil', 'Devinettes à indices', 'Trouvez qui parle au plus tôt', JEUX.indices), g('paires', 'Paires', 'Reliez chaque nom à son indice', JEUX.paires),
      g('mots', 'Le mot manquant', 'Dans toute la Bible', JEUX.manque), g('balance', 'Exact ou changé ?', 'Repérez le mot qui a été remplacé', JEUX.vrai), g('suite', 'La suite du verset', 'Quel verset vient juste après ?', JEUX.suite),
      g('livre', 'Quel livre ?', 'Un verset, quatre livres possibles', JEUX.livre), g('pile', 'Livres dans l’ordre', 'Rangez les livres de la Bible', JEUX.livres), g('calendrier', 'Le fil de l’histoire', 'Rangez les événements dans l’ordre', JEUX.fil), g('refaire', 'Remettre en ordre', 'Un verset connu, en morceaux', JEUX.ordre), g('loupe', 'Où est-ce écrit ?', 'Retrouvez la référence', JEUX.ref)),
    h('h2', { cl: 'titre2' }, 'Par thème'), h('div', { cl: 'themes' }, Object.keys(THEMES).map(function (t) { return h('button', { type: 'button', clic: function () { theme(t); } }, typo(THEMES[t]), h('small', {}, pl(questions(function (q) { return q[2] === t; }).length, 'question'))); })),
    h('h2', { cl: 'titre2' }, 'À plusieurs'), h('div', { cl: 'jeux' }, jeu('groupe', 'Jeu en groupe', 'Créez une partie ou rejoignez-en une avec un code et un mot de passe. Internet nécessaire.', '#/groupe', salle ? salle.code : ''), jeu('partage', 'Partager l’application', 'Envoyez le lien à vos proches, ou montrez le code QR.', partageAppli))];
}
var cherche = '', favSeuls = false;
function ecranVersets() {
  var v = versetDuJour(), liste = h('div'), champ = h('input', { cl: 'champ', type: 'search', placeholder: 'Chercher un mot ou un livre', 'aria-label': 'Chercher un verset', value: cherche, oninput: function () { cherche = champ.value; dessine(); } });
  function coeur(x) { var r = x[0]; return h('button', { cl: 'rond' + (S.fav.indexOf(r) >= 0 ? ' on' : ''), type: 'button', 'aria-label': 'Garder ' + r, 'aria-pressed': String(S.fav.indexOf(r) >= 0), clic: function () { var on = garder(r, x[2]); this.classList.toggle('on', on); this.setAttribute('aria-pressed', String(on)); } }, ic('coeur')); }
  function image(x) { return h('button', { cl: 'rond', type: 'button', 'aria-label': 'Faire une carte de ' + x[0], clic: function () { carte(x[2], x[0], x[1]); } }, ic('image')); }
  // Versets gardés pendant la lecture : leur texte vient de la Bible.
  var ailleurs = Object.keys(S.favt).map(function (r) { return [r, texte(S.favt[r]), S.favt[r]]; }), m = ailleurs.filter(function (x) { return !x[1]; });
  if (favSeuls && m.length) chargeTous(m.map(function (x) { return cle(x[2])[0]; })).then(function () { m.forEach(function (x) { x[1] = texte(x[2]); }); dessine(); }, function () {});
  function dessine() { var c = nu(cherche.trim()), l = (favSeuls ? D.v.concat(ailleurs) : D.v).filter(function (x) { return (!favSeuls || S.fav.indexOf(x[0]) >= 0) && (!c || nu(x[0] + ' ' + x[1]).indexOf(c) >= 0); }); liste.replaceChildren.apply(liste, l.length ? l.map(function (x) { return h('article', { cl: 'vers trio' }, h('b', {}, x[0]), copieur(x[0], x[1]), image(x), coeur(x), h('p', {}, typo(x[1]))); }) : [h('p', { cl: 'doux' }, favSeuls && !c ? 'Touchez le cœur d’un verset pour le garder ici.' : 'Aucun verset trouvé.')]); }
  dessine();
  function filtre(t, x) { return h('button', { type: 'button', 'aria-pressed': String(favSeuls === x), clic: function () { favSeuls = x; rend(true); } }, t); }
  var pj = priereDuJour();
  return [h('h1', {}, 'Versets et prières'), h('div', { cl: 'jeux' }, pj ? jeu('coeur', 'Prière du jour', typo(pj.titre) + ', par ' + signeP(pj) + '.', '#/priere/' + pj.id) : null, pj ? jeu('pile', 'Toutes les prières', 'Écrites par des pasteurs, par thème.', '#/prieres') : null), h('section', { cl: 'jourv pile bloc', style: 'margin-top:16px;gap:12px' }, h('p', { cl: 'doux' }, 'Verset du jour'), h('blockquote', {}, typo(v[1])), h('div', { cl: 'rang' }, h('cite', {}, v[0]), h('span', { cl: 'pousse' }), copieur(v[0], v[1]), coeur(v)), B([ic('image'), 'Faire une carte à partager'], function () { carte(v[2], v[0], v[1]); }), compteur(v[2])),
    h('h2', { cl: 'titre2', style: 'margin-bottom:12px' }, D.v.length + ' versets à connaître'), h('div', { cl: 'pile', style: 'gap:12px;margin-bottom:8px' }, champ, h('div', { cl: 'seg' }, filtre('Tous', false), filtre('Gardés', true))), liste];
}
function ecranProgres() {
  var n = auj(), lundi = n - (new Date(n * 864e5).getUTCDay() + 6) % 7, th = {}, r = Object.keys(S.revue).length;
  Object.keys(S.q).forEach(function (id) { var e = id === 'BIBLE' ? { t: 'Verset' } : exercice(id); if (!e) return; var t = th[e.t] = th[e.t] || [0, 0]; t[0] += S.q[id][0]; t[1] += S.q[id][0] + S.q[id][1]; });
  var tot = Object.keys(th).reduce(function (a, k) { return a + th[k][1]; }, 0), vus = questions().filter(function (id) { return S.q[id]; }).length;
  return [h('h1', {}, S.nom ? 'Progrès de ' + S.nom : 'Vos progrès'),
    h('section', { cl: 'bloc pile', style: 'margin-top:16px' }, h('h2', {}, 'Série de ' + pl(serie(), 'jour')), h('div', { cl: 'sem' }, ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function (l, i) { var ok = S.jours[dejour(lundi + i)]; return h('div', { cl: (ok ? '' : 'non') + (lundi + i === n ? ' auj' : ''), role: 'img', 'aria-label': ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'][i] + (ok ? ' : joué' : ' : pas joué') }, l, flamme()); })), h('p', { cl: 'doux petit' }, 'Un jour de repos par semaine ne casse pas la série.')),
    h('div', { cl: 'jeux' }, jeu('ruban', 'Récompenses', 'Niveau « ' + NIVEAUX[niveau()][1] + ' », trophées et certificats.', '#/recompenses', '', false, false), jeu('cible', 'S’améliorer', 'Vos points faibles et les entraînements proposés.', '#/coach'), suiviPossible() ? jeu('refaire', 'Ma progression partout', suivi ? 'Synchronisée entre vos appareils.' : 'Retrouvez vos points et vos lectures sur un autre appareil.', '#/suivi', '', false, false) : null),
    h('dl', { cl: 'faits', style: 'margin-top:24px' }, [['Points', S.pts.toLocaleString('fr-FR')], ['Étapes', faites() + '/' + D.p[S.cat].length], ['Questions vues', vus + '/' + questions().length], ['Versets découverts', milliers(nbDec())], ['Chapitres lus', milliers(nbLus())], ['Versets partagés', milliers(nbPart())]].map(function (x) { return h('div', {}, h('dt', {}, x[0]), h('dd', { cl: 'num' }, x[1])); })),
    h('h2', { cl: 'titre2', style: 'margin-bottom:14px' }, 'Réussite par thème'), tot ? h('div', { cl: 'pile' }, Object.keys(THEMES).filter(function (t) { return th[t]; }).map(function (t) { var p = th[t][0] / th[t][1]; return h('div', { cl: 'barre' }, h('span', {}, typo(THEMES[t])), h('span', { cl: 'num' }, Math.round(p * 100) + '\u00a0% sur ' + pl(th[t][1], 'réponse')), jauge(p, THEMES[t])); }), r ? h('p', { cl: 'doux' }, pl(r, 'question') + ' en révision' + (dues().length ? ', dont ' + dues().length + ' à revoir aujourd’hui.' : ', la suite demain.')) : null) : h('p', { cl: 'doux' }, 'Répondez à quelques questions pour voir vos points forts.')];
}
function seg(titre, opts, val, f) { return h('fieldset', {}, h('legend', {}, titre), h('div', { cl: 'seg' }, opts.map(function (o) { return h('button', { type: 'button', 'aria-pressed': String(o[0] === val), clic: function () { f(o[0]); garde(); apparence(); rend(true); } }, o[1]); }))); }
function inter(t, k) { return h('button', { cl: 'inter', type: 'button', role: 'switch', 'aria-checked': String(!!S.regl[k]), clic: function () { S.regl[k] = !S.regl[k]; this.setAttribute('aria-checked', String(S.regl[k])); garde(); if (k === 'son') son([660]); else vibre(30); } }, t, h('i')); }
function retour(o, t) { return h('div', { cl: 'retour' }, h('a', { cl: 'rond', href: o, 'aria-label': 'Retour' }, ic('gauche')), h('h1', {}, t)); }
function ecranReglages() {
  var nom = h('input', { cl: 'champ', id: 'nom', value: S.nom, maxlength: 24, autocomplete: 'given-name', oninput: function () { S.nom = nom.value.trim(); garde(); } }), fichier = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: function () { var f = fichier.files[0]; if (!f) return; f.text().then(function (t) { var o = JSON.parse(t); if (!o || o.v !== 1 || !D.p[o.cat]) throw 0; S = fusion(o); P = null; if (suivi) { suivi.base = ''; suivi.v = suivi.v ? -1 : 0; gardeSuivi(); } garde(); apparence(); rend(); toast('Progression retrouvée.'); }).catch(function () { toast('Ce fichier n’est pas une sauvegarde du quiz.'); }); } });
  return [retour('#/', 'Réglages'), h('div', { cl: 'pile', style: 'gap:24px' },
    installable() ? B([ic('installer'), 'Installer l’application'], installe) : null, exePossible() ? B([ic('installer'), 'Télécharger pour Windows'], proposeExe, 'second') : null, apkPossible() ? B([ic('installer'), 'Télécharger l’APK Android'], proposeApk, 'second') : null, B([ic('partage'), 'Partager l’application'], partageAppli, 'second'),
    h('div', {}, h('label', { for: 'nom', style: 'display:block;font-weight:600;margin-bottom:8px' }, 'Prénom (facultatif)'), nom),
    seg('Questions', [['E', 'Enfants'], ['J', 'Jeunes et adultes']], S.cat, function (v) { if (v !== S.cat) { S.cat = v; P = null; S.cours = null; } }),
    h('div', { cl: 'pile', style: 'gap:8px' }, seg('Temps par question', [[0, 'Sans'], [20, '20 s'], [30, '30 s'], [45, '45 s'], [60, '60 s']], S.regl.duree, function (v) { S.regl.duree = v; }), h('p', { cl: 'doux petit' }, 'Une question expirée fait perdre ' + PERTE + ' points. Les jeux plus longs à lire laissent plus de temps.')),
    seg('Objectif par jour', [[10, '10'], [20, '20'], [30, '30'], [50, '50']], S.but, function (v) { S.but = v; }),
    seg('Apparence', [['sombre', 'Sombre'], ['clair', 'Clair'], ['auto', 'Automatique']], S.regl.theme, function (v) { S.regl.theme = v; }),
    seg('Taille du texte', [[1, 'Normale'], [1.15, 'Grande'], [1.3, 'Très grande']], S.regl.taille, function (v) { S.regl.taille = v; }),
    h('div', {}, inter('Sons', 'son'), ORDI ? null : inter('Vibrations', 'vib'), inter('Compteurs communs (partages, prières, défi)', 'commun'), interAvis(), interCalme(), h('p', { cl: 'doux petit' }, 'Lecture paisible : pendant la lecture et la prière, la musique et les messages de l’application se taisent.')),
    musicale() ? h('a', { cl: 'b second', href: '#/musique', style: 'text-decoration:none' }, ic('note'), 'Musique de fond') : null,
    h('div', { cl: 'pile', style: 'gap:10px' }, h('h2', {}, 'Sauvegarde'), h('p', { cl: 'doux' }, suivi ? 'Votre progression se synchronise entre vos appareils avec votre code personnel.' : selon('Votre progression reste sur ce téléphone. Synchronisez-la, ou enregistrez-la dans un fichier avant de changer d’appareil.')), suiviPossible() ? h('a', { cl: 'b second', href: '#/suivi', style: 'text-decoration:none' }, 'Ma progression partout') : null, B('Enregistrer ma progression', exporte, 'second'), B('Retrouver une progression', function () { fichier.click(); }, 'second'), fichier, B('Tout effacer', effacer, 'nu')),
    B([ic('refaire'), 'Chercher une mise à jour'], chercheVersion, 'second'), h('a', { cl: 'b second', href: '#/contact', style: 'text-decoration:none' }, ic('lettre'), 'Nous contacter'),
    h('a', { cl: 'b second', href: '#/apropos', style: 'text-decoration:none' }, 'À propos, sources et vie privée'), h('div', { cl: 'voisins' }, h('a', { cl: 'b nu', href: '#/admin' }, 'Administrateur'), h('a', { cl: 'b nu', href: '#/pasteur' }, 'Pasteur'))), signature()];
}
function exporte() { if (window.APERCU) { toast('Disponible dans l’application installée.'); return; } if (ORDI) { ecris('DOCUMENTS', 'quiz-biblique-' + jour() + '.json', btoa(unescape(encodeURIComponent(JSON.stringify(S))))).then(function () { toast('Fichier enregistré dans Documents, dossier Quiz biblique.'); }, function () { toast('L’enregistrement n’a pas abouti.'); }); return; } if (NATIF) { ecris('CACHE', 'quiz-biblique-' + jour() + '.json', btoa(unescape(encodeURIComponent(JSON.stringify(S))))).then(function (r) { return PL.Share.share({ files: [r.uri], dialogTitle: 'Enregistrer ma progression' }); }).catch(function (e) { if (!/cancel/i.test(e && e.message || '')) toast('L’enregistrement n’a pas abouti.'); }); return; } var a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })), download: 'quiz-biblique-' + jour() + '.json' }); document.body.append(a); a.click(); a.remove(); }
function effacer() { feuille('Effacer toute la progression ?', [h('p', {}, selon('Étapes, points, lectures, notes et versets gardés seront supprimés de ce téléphone. On ne peut pas revenir en arrière.') + (suivi ? ' La copie en ligne reste : notez votre code ' + beauCode(suivi.code) + ' pour la retrouver, ou supprimez-la d’abord dans « Ma progression partout ».' : ''))], [B('Tout effacer', function () { suivi = null; gardeSuivi(); S = copie(NEUF); P = null; oublie(); poses = {}; try { localStorage.removeItem(CLES + '-poses'); } catch (e) {} garde(); apparence(); ferme(); location.hash = '#/'; rend(); }), B('Annuler', ferme, 'second')]); }
/* Le logo a des parties blanches : il garde un fond noir, même sur l'écran clair. */
function signature() { return h('div', { cl: 'signature' }, h('img', { src: 'icones/wm.png', alt: '', width: 90, height: 59 }), h('p', {}, 'Développé par ', h('b', {}, 'W&M Enterprise'))); }
/* À l'ouverture, la signature s'affiche un instant. Elle ne bloque aucun geste. */
function ouverture() {
  if (location.hash.length > 2) return;
  var e = h('div', { cl: 'ouverture', 'aria-hidden': 'true' }, flamme(), h('p', { cl: 'nom' }, 'Quiz biblique'), signature());
  document.body.append(e);
  // Le temps compte à partir de l'arrivée du logo, qui peut tarder sur un petit téléphone.
  var img = e.querySelector('img'), vu = false, part = function () { if (vu) return; vu = true; setTimeout(function () { e.classList.add('part'); }, 1500); setTimeout(function () { e.remove(); }, 2000); };
  if (img.complete) part(); else { img.onload = img.onerror = part; setTimeout(part, 1200); }
}
function ecranAPropos() {
  return [retour('#/reglages', 'À propos'), h('div', { cl: 'pile', style: 'gap:22px' },
    h('section', { cl: 'pile', style: 'gap:8px' }, h('h2', {}, 'Le contenu'), h('p', {}, Object.keys(D.q).length + ' questions à quatre choix, toute la Bible (66 livres, 1 189 chapitres, 31 102 versets), ' + Object.keys(D.i).length + ' devinettes à indices et ' + D.v.length + ' versets à connaître. Chaque réponse donne sa référence, pour vérifier dans la Bible.')),
    h('section', { cl: 'pile', style: 'gap:8px' }, h('h2', {}, 'Les sources'), h('p', {}, 'Texte biblique : Louis Segond 1910, domaine public, complété et comparé avec la copie du projet bible-data (github.com/midvash/bible-data). Les numéros de versets peuvent varier d’une édition à l’autre, surtout dans les Psaumes.'), h('p', {}, 'Questions rédigées avec l’aide d’une intelligence artificielle, puis reliées à leur passage biblique. Les exercices tirés du texte (mot manquant, suite du verset, mot changé) sont fabriqués automatiquement : un choix peut parfois sembler possible alors que seul le texte de Segond compte. Une erreur reste possible : la Bible fait foi.')),
    h('section', { cl: 'pile', style: 'gap:8px' }, h('h2', {}, 'Les choix faits'), h('p', {}, typo('Le canon suivi est celui de la Bible Segond protestante, en 66 livres. Les versets « connus » relèvent d’un choix : beaucoup sont des paroles d’encouragement, et ils ne résument pas toute la Bible. Les plans et les pistes de prière sont des propositions générales, qui ne remplacent ni une Église ni un accompagnement.')), h('p', {}, 'Un point faible est un domaine où vous avez moins de 70 % de bonnes réponses sur vos 4 à 12 dernières. C’est une indication, pas une mesure de la foi.')),
    h('section', { cl: 'pile', style: 'gap:8px' }, h('h2', {}, 'Vie privée'), h('p', {}, selon('Pas de compte, pas de publicité, pas de mesure d’audience. Votre prénom, vos notes et vos résultats restent sur votre téléphone. Si vous activez « Ma progression partout », une copie chiffrée est gardée chez Google ; sans votre code, personne ne peut la lire. Dans une partie en groupe, le prénom choisi et les réponses passent par un serveur chez Google, le temps de la partie, et sont visibles du modérateur. Quand vous partagez une carte, la référence du verset, sans votre nom, est envoyée à un compteur commun hébergé chez Google ; vous pouvez l’arrêter dans les réglages.')), h('a', { cl: 'lien2', href: 'confidentialite.html' }, 'Lire la politique de confidentialité')),
    h('p', { cl: 'doux petit' }, 'Version ' + VERSION + (NATIF && PL.Maj ? ', mise à jour automatique' : '') + '. Polices Barlow, licence SIL OFL. Musiques « Au matin », « Sur le sentier » et « Veillée » composées et fabriquées par ordinateur pour cette application.')), signature()];
}
var choixCat = '';
function ecranAccueil() {
  var ok = B('Commencer', function () { S.cat = choixCat; garde(); if (!/^#\/(defi365|cercle)/.test(location.hash)) location.hash = '#/'; rend(); }, '', { disabled: !choixCat }), deja = suiviPossible() ? h('a', { cl: 'lien2', href: '#/suivi', style: 'justify-self:center;text-align:center' }, 'J’ai déjà une progression') : null;
  return h('main', { cl: 'accueil' }, inviter(), h('div', { cl: 'lampe' }, flamme()), h('div', { cl: 'pile', style: 'gap:10px' }, h('h1', { tabindex: -1 }, 'Quiz biblique'), h('p', {}, typo('« Ta parole est une lampe à mes pieds, et une lumière sur mon sentier. »')), h('p', { cl: 'doux' }, 'Psaume 119:105'), h('p', {}, 'Jouez, découvrez des versets, lisez toute la Bible, et prenez chaque jour un moment avec Dieu.')),
    h('div', { cl: 'gc', style: 'margin-top:auto' }, h('p', { style: 'font-weight:600' }, typo('Pour qui sont les questions ?')), [['E', 'Enfants', 'Personnages et récits les plus connus'], ['J', 'Jeunes et adultes', 'Des bases aux passages moins connus']].map(function (c) { return h('button', { type: 'button', 'aria-pressed': String(choixCat === c[0]), clic: function () { choixCat = c[0]; [].forEach.call(this.parentNode.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', 'false'); }); this.setAttribute('aria-pressed', 'true'); ok.disabled = false; } }, h('b', {}, c[1]), h('small', {}, c[2])); })), ok, deja, signature());
}

/* ---------- Installation, messages ---------- */
var invite = null;
var QR = 'M2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM5 2h1v1h-1zM6 2h1v1h-1zM7 2h1v1h-1zM8 2h1v1h-1zM10 2h1v1h-1zM12 2h1v1h-1zM13 2h1v1h-1zM16 2h1v1h-1zM19 2h1v1h-1zM20 2h1v1h-1zM24 2h1v1h-1zM25 2h1v1h-1zM26 2h1v1h-1zM27 2h1v1h-1zM28 2h1v1h-1zM29 2h1v1h-1zM30 2h1v1h-1zM2 3h1v1h-1zM8 3h1v1h-1zM12 3h1v1h-1zM14 3h1v1h-1zM19 3h1v1h-1zM22 3h1v1h-1zM24 3h1v1h-1zM30 3h1v1h-1zM2 4h1v1h-1zM4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM8 4h1v1h-1zM10 4h1v1h-1zM11 4h1v1h-1zM13 4h1v1h-1zM14 4h1v1h-1zM15 4h1v1h-1zM17 4h1v1h-1zM19 4h1v1h-1zM20 4h1v1h-1zM21 4h1v1h-1zM24 4h1v1h-1zM26 4h1v1h-1zM27 4h1v1h-1zM28 4h1v1h-1zM30 4h1v1h-1zM2 5h1v1h-1zM4 5h1v1h-1zM5 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM11 5h1v1h-1zM13 5h1v1h-1zM15 5h1v1h-1zM16 5h1v1h-1zM17 5h1v1h-1zM19 5h1v1h-1zM22 5h1v1h-1zM24 5h1v1h-1zM26 5h1v1h-1zM27 5h1v1h-1zM28 5h1v1h-1zM30 5h1v1h-1zM2 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM11 6h1v1h-1zM14 6h1v1h-1zM15 6h1v1h-1zM20 6h1v1h-1zM24 6h1v1h-1zM26 6h1v1h-1zM27 6h1v1h-1zM28 6h1v1h-1zM30 6h1v1h-1zM2 7h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM14 7h1v1h-1zM19 7h1v1h-1zM20 7h1v1h-1zM24 7h1v1h-1zM30 7h1v1h-1zM2 8h1v1h-1zM3 8h1v1h-1zM4 8h1v1h-1zM5 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM8 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM14 8h1v1h-1zM16 8h1v1h-1zM18 8h1v1h-1zM20 8h1v1h-1zM22 8h1v1h-1zM24 8h1v1h-1zM25 8h1v1h-1zM26 8h1v1h-1zM27 8h1v1h-1zM28 8h1v1h-1zM29 8h1v1h-1zM30 8h1v1h-1zM12 9h1v1h-1zM16 9h1v1h-1zM17 9h1v1h-1zM2 10h1v1h-1zM4 10h1v1h-1zM8 10h1v1h-1zM9 10h1v1h-1zM11 10h1v1h-1zM12 10h1v1h-1zM13 10h1v1h-1zM17 10h1v1h-1zM18 10h1v1h-1zM22 10h1v1h-1zM25 10h1v1h-1zM28 10h1v1h-1zM30 10h1v1h-1zM2 11h1v1h-1zM3 11h1v1h-1zM4 11h1v1h-1zM6 11h1v1h-1zM10 11h1v1h-1zM12 11h1v1h-1zM16 11h1v1h-1zM17 11h1v1h-1zM18 11h1v1h-1zM19 11h1v1h-1zM21 11h1v1h-1zM22 11h1v1h-1zM24 11h1v1h-1zM25 11h1v1h-1zM29 11h1v1h-1zM30 11h1v1h-1zM2 12h1v1h-1zM3 12h1v1h-1zM4 12h1v1h-1zM7 12h1v1h-1zM8 12h1v1h-1zM10 12h1v1h-1zM12 12h1v1h-1zM13 12h1v1h-1zM14 12h1v1h-1zM15 12h1v1h-1zM17 12h1v1h-1zM19 12h1v1h-1zM20 12h1v1h-1zM21 12h1v1h-1zM22 12h1v1h-1zM25 12h1v1h-1zM26 12h1v1h-1zM27 12h1v1h-1zM28 12h1v1h-1zM30 12h1v1h-1zM2 13h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM13 13h1v1h-1zM14 13h1v1h-1zM16 13h1v1h-1zM20 13h1v1h-1zM22 13h1v1h-1zM23 13h1v1h-1zM24 13h1v1h-1zM25 13h1v1h-1zM27 13h1v1h-1zM4 14h1v1h-1zM7 14h1v1h-1zM8 14h1v1h-1zM9 14h1v1h-1zM11 14h1v1h-1zM18 14h1v1h-1zM21 14h1v1h-1zM24 14h1v1h-1zM25 14h1v1h-1zM30 14h1v1h-1zM3 15h1v1h-1zM5 15h1v1h-1zM6 15h1v1h-1zM7 15h1v1h-1zM10 15h1v1h-1zM12 15h1v1h-1zM13 15h1v1h-1zM17 15h1v1h-1zM18 15h1v1h-1zM19 15h1v1h-1zM21 15h1v1h-1zM22 15h1v1h-1zM24 15h1v1h-1zM25 15h1v1h-1zM29 15h1v1h-1zM30 15h1v1h-1zM2 16h1v1h-1zM3 16h1v1h-1zM6 16h1v1h-1zM8 16h1v1h-1zM10 16h1v1h-1zM11 16h1v1h-1zM13 16h1v1h-1zM14 16h1v1h-1zM15 16h1v1h-1zM17 16h1v1h-1zM18 16h1v1h-1zM21 16h1v1h-1zM24 16h1v1h-1zM25 16h1v1h-1zM30 16h1v1h-1zM4 17h1v1h-1zM7 17h1v1h-1zM9 17h1v1h-1zM11 17h1v1h-1zM12 17h1v1h-1zM14 17h1v1h-1zM16 17h1v1h-1zM17 17h1v1h-1zM20 17h1v1h-1zM2 18h1v1h-1zM3 18h1v1h-1zM5 18h1v1h-1zM7 18h1v1h-1zM8 18h1v1h-1zM9 18h1v1h-1zM11 18h1v1h-1zM12 18h1v1h-1zM13 18h1v1h-1zM16 18h1v1h-1zM17 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM22 18h1v1h-1zM24 18h1v1h-1zM30 18h1v1h-1zM3 19h1v1h-1zM6 19h1v1h-1zM9 19h1v1h-1zM11 19h1v1h-1zM13 19h1v1h-1zM14 19h1v1h-1zM15 19h1v1h-1zM17 19h1v1h-1zM18 19h1v1h-1zM19 19h1v1h-1zM21 19h1v1h-1zM22 19h1v1h-1zM24 19h1v1h-1zM25 19h1v1h-1zM28 19h1v1h-1zM29 19h1v1h-1zM30 19h1v1h-1zM2 20h1v1h-1zM3 20h1v1h-1zM4 20h1v1h-1zM6 20h1v1h-1zM7 20h1v1h-1zM8 20h1v1h-1zM9 20h1v1h-1zM11 20h1v1h-1zM14 20h1v1h-1zM17 20h1v1h-1zM21 20h1v1h-1zM24 20h1v1h-1zM26 20h1v1h-1zM27 20h1v1h-1zM30 20h1v1h-1zM4 21h1v1h-1zM5 21h1v1h-1zM7 21h1v1h-1zM12 21h1v1h-1zM13 21h1v1h-1zM16 21h1v1h-1zM18 21h1v1h-1zM20 21h1v1h-1zM21 21h1v1h-1zM22 21h1v1h-1zM23 21h1v1h-1zM2 22h1v1h-1zM3 22h1v1h-1zM4 22h1v1h-1zM5 22h1v1h-1zM6 22h1v1h-1zM8 22h1v1h-1zM9 22h1v1h-1zM11 22h1v1h-1zM12 22h1v1h-1zM15 22h1v1h-1zM16 22h1v1h-1zM18 22h1v1h-1zM21 22h1v1h-1zM22 22h1v1h-1zM23 22h1v1h-1zM24 22h1v1h-1zM25 22h1v1h-1zM26 22h1v1h-1zM27 22h1v1h-1zM29 22h1v1h-1zM10 23h1v1h-1zM11 23h1v1h-1zM12 23h1v1h-1zM14 23h1v1h-1zM17 23h1v1h-1zM20 23h1v1h-1zM22 23h1v1h-1zM26 23h1v1h-1zM27 23h1v1h-1zM28 23h1v1h-1zM30 23h1v1h-1zM2 24h1v1h-1zM3 24h1v1h-1zM4 24h1v1h-1zM5 24h1v1h-1zM6 24h1v1h-1zM7 24h1v1h-1zM8 24h1v1h-1zM10 24h1v1h-1zM12 24h1v1h-1zM14 24h1v1h-1zM15 24h1v1h-1zM16 24h1v1h-1zM17 24h1v1h-1zM18 24h1v1h-1zM19 24h1v1h-1zM20 24h1v1h-1zM22 24h1v1h-1zM24 24h1v1h-1zM26 24h1v1h-1zM30 24h1v1h-1zM2 25h1v1h-1zM8 25h1v1h-1zM14 25h1v1h-1zM17 25h1v1h-1zM20 25h1v1h-1zM21 25h1v1h-1zM22 25h1v1h-1zM26 25h1v1h-1zM29 25h1v1h-1zM2 26h1v1h-1zM4 26h1v1h-1zM5 26h1v1h-1zM6 26h1v1h-1zM8 26h1v1h-1zM11 26h1v1h-1zM14 26h1v1h-1zM15 26h1v1h-1zM16 26h1v1h-1zM21 26h1v1h-1zM22 26h1v1h-1zM23 26h1v1h-1zM24 26h1v1h-1zM25 26h1v1h-1zM26 26h1v1h-1zM27 26h1v1h-1zM29 26h1v1h-1zM2 27h1v1h-1zM4 27h1v1h-1zM5 27h1v1h-1zM6 27h1v1h-1zM8 27h1v1h-1zM12 27h1v1h-1zM13 27h1v1h-1zM15 27h1v1h-1zM17 27h1v1h-1zM18 27h1v1h-1zM20 27h1v1h-1zM22 27h1v1h-1zM23 27h1v1h-1zM26 27h1v1h-1zM27 27h1v1h-1zM28 27h1v1h-1zM30 27h1v1h-1zM2 28h1v1h-1zM4 28h1v1h-1zM5 28h1v1h-1zM6 28h1v1h-1zM8 28h1v1h-1zM10 28h1v1h-1zM11 28h1v1h-1zM16 28h1v1h-1zM17 28h1v1h-1zM19 28h1v1h-1zM26 28h1v1h-1zM29 28h1v1h-1zM30 28h1v1h-1zM2 29h1v1h-1zM8 29h1v1h-1zM11 29h1v1h-1zM20 29h1v1h-1zM22 29h1v1h-1zM23 29h1v1h-1zM25 29h1v1h-1zM27 29h1v1h-1zM2 30h1v1h-1zM3 30h1v1h-1zM4 30h1v1h-1zM5 30h1v1h-1zM6 30h1v1h-1zM7 30h1v1h-1zM8 30h1v1h-1zM10 30h1v1h-1zM11 30h1v1h-1zM12 30h1v1h-1zM13 30h1v1h-1zM15 30h1v1h-1zM18 30h1v1h-1zM21 30h1v1h-1zM22 30h1v1h-1zM23 30h1v1h-1zM27 30h1v1h-1zM30 30h1v1h-1z';
/* L'arrivée de l'invitation ne redessine pas l'écran : le bouton la trouve au moment du clic. */
addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); invite = e; if (S.inst.ok) { S.inst.ok = 0; garde(); } if (location.hash === '#/reglages') rend(true); });
addEventListener('appinstalled', function () { invite = null; S.inst.ok = 1; garde(); ferme(); [].forEach.call(document.querySelectorAll('.inviter'), function (e) { e.remove(); }); toast('Application installée. Retrouvez-la sur votre écran d’accueil.'); });
function mobile() { return ios() || /Android/.test(navigator.userAgent); }
/* Les phrases écrites pour le téléphone, dites pour l'ordinateur. */
function selon(t) { return mobile() ? t : t.replace(/ce téléphone/g, 'cet ordinateur').replace(/votre téléphone/g, 'votre ordinateur').replace(/sur le téléphone/g, 'sur l’ordinateur').replace(/Le téléphone/g, 'L’ordinateur').replace(/du téléphone se coupent dans ses/g, 'de l’ordinateur se coupent dans ses'); }
/* Navigateurs intégrés à WhatsApp, Facebook, Instagram… : ils ne savent pas installer. */
function integre() { return /FBAN|FBAV|Instagram|Line\/|WhatsApp|TikTok|musical_ly|Snapchat|; wv\)/.test(navigator.userAgent); }
function aProposer() { return !autonome() && !S.inst.ok && !window.APERCU && auj() - S.inst.d >= 7; }
/* Refusée, la proposition revient au bout de sept jours. */
function inviter() {
  if (!aProposer()) return null;
  var tel = mobile(), c = h('section', { cl: 'inviter', 'aria-label': 'Installer l’application' }, h('img', { src: 'icones/icone-192.png', alt: '', width: 52, height: 52 }), h('div', {}, h('b', {}, tel ? 'Installez le quiz sur votre téléphone' : 'Emportez le quiz sur votre téléphone'), h('small', {}, 'Gratuit, sans magasin d’applications, et utilisable sans Internet.')),
    h('div', { cl: 'inviterB' }, B(tel ? 'Installer' : 'Voir comment', installe), B('Plus tard', function () { S.inst.d = auj(); garde(); c.remove(); }, 'nu')), tel && apkPossible() ? h('button', { cl: 'lien2 apk', type: 'button', clic: proposeApk }, 'Ou télécharger le fichier APK') : exePossible() ? h('button', { cl: 'lien2 apk', type: 'button', clic: proposeExe }, 'Ou installer sur cet ordinateur Windows') : null);
  return c;
}
/* Une seule fois, à la première arrivée sur l'accueil : la proposition en grand. */
function proposeUneFois() { if (S.inst.vu || !mobile() || !aProposer()) return; setTimeout(function () { if (voile || S.inst.vu || location.hash.replace(/^#\/?/, '') || !S.cat) return; S.inst.vu = 1; garde(); feuille('Installer Quiz biblique ?', [h('p', {}, 'L’application s’ajoute à votre écran d’accueil. Elle s’ouvre en un geste et fonctionne même sans Internet.')], [B([ic('installer'), 'Installer'], installe), B('Plus tard', function () { S.inst.d = auj(); garde(); ferme(); rend(true); }, 'second')]); }, 1200); }
function autonome() { return NATIF || matchMedia('(display-mode:standalone)').matches || navigator.standalone; }
function ios() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
/* Le fichier Android, pour ceux qui préfèrent une application classique. Inutile sur iPhone. */
var APK = SITE + 'telecharger/quiz-biblique.apk', EXE = SITE + 'telecharger/quiz-biblique-windows.exe';
function apkPossible() { return !NATIF && !ios() && !window.APERCU; }
function proposeApk() {
  feuille('Installer le fichier APK', [h('ol', {}, h('li', {}, mobile() ? 'Téléchargez le fichier, puis ouvrez-le.' : 'Ouvrez ce site sur votre téléphone Android, ou envoyez-lui le fichier.'), h('li', {}, typo('Si Android le demande, autorisez votre navigateur à installer des applications.')), h('li', {}, typo('Touchez « Installer ».'))), h('p', { cl: 'doux' }, 'Environ __APK__ Mo, pour Android 8 ou plus récent. Musiques et Bible comprises, sans Internet. Pour y retrouver votre progression, activez d’abord « Ma progression partout » ici, puis écrivez votre code dans l’application. Il se met ensuite à jour depuis l’application.')], [h('a', { cl: 'b', href: APK, download: 'quiz-biblique.apk', style: 'text-decoration:none' }, ic('installer'), 'Télécharger l’APK'), B('Fermer', ferme, 'nu')]);
}
/* Le programme pour Windows, proposé seulement aux navigateurs Windows. */
function exePossible() { return !NATIF && /Windows NT/.test(navigator.userAgent) && !window.APERCU; }
function proposeExe() {
  feuille('Installer sur Windows', [h('ol', {}, h('li', {}, 'Téléchargez le fichier, puis ouvrez-le.'), h('li', {}, typo('Si Windows affiche « Windows a protégé votre ordinateur », cliquez sur « Informations complémentaires », puis « Exécuter quand même ».')), h('li', {}, typo('Suivez les étapes, puis ouvrez Quiz biblique depuis le menu Démarrer.'))), h('p', { cl: 'doux' }, typo('Environ __EXE__ Mo, pour Windows 10 ou 11. Musiques et Bible comprises, sans Internet. Windows affiche cet avertissement parce que le programme n’a pas de certificat payant. Pour y retrouver votre progression, activez d’abord « Ma progression partout » ici, puis écrivez votre code dans le programme.'))], [h('a', { cl: 'b', href: EXE, download: 'quiz-biblique-windows.exe', style: 'text-decoration:none' }, ic('installer'), 'Télécharger pour Windows'), B('Fermer', ferme, 'nu')]);
}
function installable() { return !NATIF && !autonome() && !window.APERCU; }
function installe() {
  if (invite) { var i = invite; invite = null; ferme(); i.prompt(); return; }
  var copier = B('Copier l’adresse', function () { if (navigator.clipboard) navigator.clipboard.writeText(adresse()).then(function () { ferme(); toast('Adresse copiée.'); }, function () { toast(adresse()); }); else toast(adresse()); }, 'second');
  if (mobile() && integre()) { feuille('Ouvrez d’abord le site dans ' + (ios() ? 'Safari' : 'Chrome'), [h('p', {}, 'Vous êtes dans le navigateur d’une autre application, qui ne permet pas d’installer.'), h('ol', {}, h('li', {}, 'Copiez l’adresse.'), h('li', {}, 'Ouvrez ' + (ios() ? 'Safari' : 'Chrome') + ' et collez-la.'), h('li', {}, typo('Touchez « Installer ».')))], [copier, B('Fermer', ferme, 'nu')]); return; }
  if (!mobile()) { feuille('Sur votre téléphone', [codeQR(), h('p', {}, 'Visez ce code avec l’appareil photo du téléphone, puis touchez « Installer » sur le site.')], [exePossible() ? B('Installer plutôt sur ce PC', proposeExe) : null, copier, B('Fichier APK pour Android', proposeApk, 'second'), B('Fermer', ferme, 'nu')]); return; }
  if (!ios()) { feuille('Installer sur Android', [h('ol', {}, h('li', {}, 'Ouvrez le menu du navigateur, souvent trois points en haut à droite.'), h('li', {}, typo('Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».')), h('li', {}, 'Confirmez.'))], [B('Compris', ferme), B('Télécharger plutôt le fichier APK', proposeApk, 'second')]); return; }
  feuille('Installer sur iPhone ou iPad', [h('ol', {}, h('li', {}, 'Touchez le bouton Partager du navigateur.'), h('li', {}, typo('Choisissez « Sur l’écran d’accueil ».')), h('li', {}, typo('Touchez « Ajouter ».')))], [B('Compris', ferme)]);
}
var voile = null, avant = null;
function ferme() { if (voile) { voile.remove(); voile = null; if (avant && avant.isConnected) avant.focus(); } }
function feuille(t, corps, act) { ferme(); avant = document.activeElement; voile = h('div', { cl: 'voile', clic: function (e) { if (e.target === voile) ferme(); } }, h('div', { cl: 'feuille', role: 'dialog', 'aria-modal': 'true', 'aria-label': t }, h('h2', {}, typo(t)), corps, h('div', { cl: 'pile', style: 'gap:10px' }, act))); document.body.append(voile); voile.querySelector('button').focus(); }
var bulle, finBulle;
function toast(t, lib, f) { if (bulle) bulle.remove(); clearTimeout(finBulle); bulle = h('div', { cl: 'toast', role: 'status' }, t, lib ? h('button', { type: 'button', clic: f }, lib) : null); document.body.append(bulle); if (!lib) finBulle = setTimeout(function () { bulle.remove(); }, 3200); }

/* ---------- Navigation ---------- */
var ROUTES = { '': ecranSentier, jouer: ecranJouer, versets: ecranVersets, bible: ecranBible, recherche: ecranRecherche, carte: ecranCarte, v: ecranVerset, mot: ecranMot, coach: ecranCoach, recompenses: ecranRecompenses, certificat: ecranCertificat, rendezvous: ecranRendezvous, plans: ecranPlans, carnet: ecranCarnet, progres: ecranProgres, admin: ecranAdmin, pasteur: ecranPasteur, prieres: ecranPrieres, priere: ecranPriere, recueil: ecranRecueil, groupe: ecranGroupe, questions: ecranQuestions, alavoix: ecranVoix, lecteurs: ecranLecteurs, reglages: ecranReglages, musique: ecranMusique, defi365: ecranDefi365, cercle: ecranCercle, actus: ecranActus, contact: ecranContact, suivi: ecranSuivi, apropos: ecranAPropos };
var ONGLETS = [['', 'Sentier', 'sentier'], ['jouer', 'Jouer', 'jouer'], ['bible', 'Bible', 'livre'], ['versets', 'Versets', 'coeur'], ['progres', 'Progrès', 'courbe']];
function rend(garder) {
  var r = location.hash.replace(/^#\/?/, ''), y = scrollY, p = r.split('/'), vue; ferme(); r = p[0];
  if (!S.cat && r === 'priere') { app.replaceChildren(h('main', { cl: 'page' }, ecranPriere(p))); return; }
  if (!S.cat && r === 'pasteur') { app.replaceChildren(h('main', { cl: 'page' }, ecranPasteur(p))); return; }
  if (!S.cat && r === 'v') { app.replaceChildren(h('main', { cl: 'page' }, ecranVerset(p))); return; }
  if (!S.cat && r === 'suivi') { app.replaceChildren(h('main', { cl: 'page' }, ecranSuivi(p))); return; }
  if (!S.cat && /^(questions|alavoix|lecteurs)$/.test(r)) { app.replaceChildren(h('main', { cl: 'page' }, ROUTES[r](p))); return; }
  if (!S.cat && r === 'groupe') { app.replaceChildren(h('main', { cl: 'page' }, ecranGroupe(p))); return; }
  if (r === 'salle') { clearInterval(minuteur); clearTimeout(minuteur); arrete(); app.replaceChildren(ecranSalle()); app.dataset.phase = phase(); animeG(); scrollTo(0, 0); return; }
  if (!S.cat) { app.replaceChildren(ecranAccueil()); return; }
  if (r === 'partie') vue = [ecranPartie()];
  else {
    clearInterval(minuteur); clearTimeout(minuteur); arrete();
    var f = ROUTES[r] || ecranSentier, n = dues().length;
    vue = [h('main', { cl: 'page' }, f(p), ONGLETS.some(function (o) { return ROUTES[o[0]] === f; }) ? signature() : null), h('nav', { 'aria-label': 'Menu principal' }, ONGLETS.map(function (o) { return h('a', { href: '#/' + o[0], 'aria-current': (ROUTES[o[0]] === f) ? 'page' : null }, ic(o[2]), h('span', {}, o[1]), o[0] === 'jouer' && n ? h('span', { cl: 'pt num', 'aria-label': n + ' à réviser' }, String(Math.min(n, 99))) : null); }))];
  }
  app.replaceChildren.apply(app, vue);
  scrollTo(0, garder === true ? y : 0);
  if (garder !== true && r) { var t = app.querySelector('h1'); if (t) { t.tabIndex = -1; t.style.outline = 'none'; t.focus({ preventScroll: true }); } }
}
addEventListener('hashchange', function () { rend(); });
addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && voile) { ferme(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || (location.hash !== '#/partie' && !ici()) || voile) return;
  var i = '1234'.indexOf(e.key); if (i < 0) i = 'abcd'.indexOf(e.key.toLowerCase());
  var b = app.querySelectorAll('.rep')[i]; if (b && !b.disabled) b.click();
});
/* Bouton Retour d'Android : ferme la fenêtre, puis revient, puis quitte. */
if (NATIF && PL.App) PL.App.addListener('backButton', function (e) { if (voile) ferme(); else if (location.hash === '#/partie') quitte(); else if (ici()) quitteSalle(); else if (e.canGoBack && location.hash.replace(/^#\/?/, '')) history.back(); else PL.App.exitApp(); });
/* Côté enfants, un adulte confirme avant de sortir de l'application ou de partager. */
function adulte(f, t) {
  if (!NATIF || S.cat !== 'E') { f(); return; }
  var a = 6 + Math.floor(Math.random() * 4), b = 12 + Math.floor(Math.random() * 7), c = h('input', { cl: 'champ', id: 'ad', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 4 });
  feuille('Demandez à un adulte', [h('p', {}, t || 'Cette action sort de l’application. Un adulte doit répondre pour continuer.'), h('div', {}, h('label', { cl: 'et', for: 'ad' }, 'Combien font ' + a + ' × ' + b + ' ?'), c)], [B('Continuer', function () { if (+c.value === a * b) { ferme(); f(); } else { c.value = ''; toast('Ce n’est pas le bon résultat.'); } }), B('Annuler', ferme, 'second')]);
}
function ecris(ou, nom, b64) { return PL.Filesystem.writeFile({ path: nom, data: b64, directory: ou, recursive: true }); }
/* L'application laissée ouverte la nuit : le jour change au retour. */
var dernier = jour(); document.addEventListener('visibilitychange', function () { if (!document.hidden && jour() !== dernier) { dernier = jour(); if (location.hash !== '#/partie' && !ici()) rend(true); } });
matchMedia('(prefers-color-scheme:light)').addEventListener('change', apparence);
addEventListener('online', function () { envoie(); nouveautes(); });
applique(); apparence(); rend(); ouverture(); if (S.an.d) annonce365(4000); setTimeout(function () { nouveautes(); }, 1500);
/* Hors d'une partie ou d'une saisie, une nouvelle version peut s'installer seule. */
function libre() { return !calme() && !voile && !salle && !/^#\/(cercle|partie|mot|salle|groupe|alavoix|lecteurs|admin|pasteur|rendezvous|recueil|carte)/.test(location.hash); }
/* Android : la version suivante est téléchargée et vérifiée par Maj.java, puis lancée par le bouton « Mettre à jour » ou au prochain démarrage. */
if (NATIF && PL.Maj) {
  var vuMaj = 0, chercheMaj = function () {
    if (majEtat || Date.now() - vuMaj < 6e5) return;
    vuMaj = Date.now(); PL.Maj.cherche().then(function (r) { if (r.etat === 'prete') majPreteA(function () { PL.Maj.applique(); }); else if (r.etat === 'apk') toast('Une nouvelle version ' + (ORDI ? 'pour ordinateur' : 'Android') + ' est à télécharger sur le site.'); }).catch(function () { vuMaj = 0; });
  };
  setTimeout(function () { if (app.firstElementChild) PL.Maj.demarree(); }, 1200);
  setTimeout(chercheMaj, 5000); addEventListener('online', chercheMaj);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) chercheMaj(); });
}
if (!NATIF && 'serviceWorker' in navigator && /^https?:/.test(location.protocol) && !window.APERCU) {
  var ancien = navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(function (g) {
    // La nouvelle version attend le bouton « Mettre à jour ». Sans réponse, elle s'installe à la prochaine ouverture.
    function pret(w) { if (!w || !ancien) return; majPreteA(function () { (g.waiting || w).postMessage('maintenant'); }); }
    if (g.waiting) pret(g.waiting);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { if (g.waiting) pret(g.waiting); else g.update().catch(function () {}); } });
    g.addEventListener('updatefound', function () { var w = g.installing; w.addEventListener('statechange', function () { if (w.state === 'installed') pret(w); }); });
  }).catch(function () {});
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (ancien) location.reload(); ancien = true; });
  if (avisPossible()) veilleMaj();
  // La Bible entière arrive ensuite en arrière-plan, pour la lire sans Internet.
  var co = navigator.connection; if (!co || !co.saveData) navigator.serviceWorker.ready.then(function (g) { setTimeout(function () { if (g.active) g.active.postMessage('bible'); }, 4000); });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
}
})();
