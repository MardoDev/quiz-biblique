/* ---------- Récompenses ---------- */
var NIVEAUX = [[0, 'Semeur'], [300, 'Moissonneur'], [1000, 'Berger'], [2500, 'Scribe'], [5000, 'Sentinelle'], [10000, 'Bâtisseur'], [20000, 'Porteur de lumière']];
function niveau() { var n = S.niv || 0; NIVEAUX.forEach(function (x, i) { if (S.pts >= x[0]) n = Math.max(n, i); }); return n; }
var TROPHEES = [
  ['lecteur', 'Lecteur', 'chapitres lus', [10, 100, NBC], nbLus], ['decouvreur', 'Découvreur', 'versets découverts', [100, 1000, 10000], nbDec],
  ['messager', 'Messager', 'versets partagés', [5, 25, 100], nbPart], ['lettres', 'Chercheur de mots', 'mots mystères trouvés', [5, 25, 100], function () { return S.motg; }],
  ['fidele', 'Persévérant', 'jours joués', [7, 60, 365], function () { return Object.keys(S.jours).length; }], ['savant', 'Connaisseur', 'bonnes réponses', [100, 1000, 5000], justes],
  ['reviseur', 'Réviseur', 'chapitres révisés', [5, 50, 300], function () { return Object.keys(S.rev).length; }]
];
var METAUX = ['', 'Bronze', 'Argent', 'Or'];
function rang(t) { var v = t[4](); return t[3].filter(function (s) { return v >= s; }).length; }
function nouveauxTrophees() { return TROPHEES.filter(function (t) { var r = rang(t); if (r > (S.tro[t[0]] || 0)) { S.tro[t[0]] = r; return true; } }).map(function (t) { return t[1] + ', ' + METAUX[S.tro[t[0]]].toLowerCase(); }); }
function gains() { var g = nouveauxBadges().map(function (b) { return b[1]; }).concat(nouveauxTrophees()), n = niveau(); if (n > S.niv) { S.niv = n; g.push('niveau « ' + NIVEAUX[n][1] + ' »'); } return g; }
function annonceBadges() { var g = gains(); if (g.length) toast(typo('Récompense obtenue : ' + g.join(', '))); }
function coupeDessin(r) { return h('span', { cl: 'coupe m' + r, html: '<svg viewBox="0 0 48 52" aria-hidden="true"><path d="M13 4h22v14a11 11 0 0 1-22 0z"/><path class="t" d="M13 8H5c0 9 3 13 9 14M35 8h8c0 9-3 13-9 14M24 29v9M14 47c0-6 4-9 10-9s10 3 10 9z"/></svg>' }); }
function ecranRecompenses() {
  var n = niveau(), x = NIVEAUX[n], s = NIVEAUX[n + 1], finis = LIVRES.map(function (y, i) { return i + 1; }).filter(function (l) { return lusLivre(l) === LIVRES[l - 1][3].length; });
  return [retour('#/progres', 'Récompenses'),
    h('section', { cl: 'bloc pile', style: 'gap:10px' }, h('p', { cl: 'doux' }, 'Niveau ' + (n + 1) + ' sur ' + NIVEAUX.length), h('h2', { style: 'font-size:2rem' }, x[1]), s ? h('div', { cl: 'barre' }, h('span', { cl: 'num' }, milliers(S.pts) + ' points'), h('span', { cl: 'num' }, s[1] + ' à ' + milliers(s[0])), jauge(Math.max(0, S.pts - x[0]) / (s[0] - x[0]), 'Vers le niveau suivant')) : h('p', {}, 'Vous êtes au plus haut niveau, avec ' + milliers(S.pts) + ' points.'), h('p', { cl: 'doux petit' }, 'Chaque niveau ouvre un nouveau décor pour vos cartes de versets.')),
    h('h2', { cl: 'titre2' }, 'Trophées'), h('ul', { cl: 'trophees' }, TROPHEES.map(function (t) { var r = rang(t), v = t[4](), but = t[3][Math.min(r, 2)]; return h('li', {}, coupeDessin(r), h('div', {}, h('b', {}, t[1]), h('small', { cl: 'num' }, milliers(Math.min(v, r === 3 ? v : but)) + (r === 3 ? ' ' + t[2] : ' sur ' + milliers(but) + ' ' + t[2])), jauge(r === 3 ? 1 : v / but, t[1])), h('em', {}, r ? METAUX[r] : '')); })),
    h('h2', { cl: 'titre2' }, 'Certificats'), finis.length ? h('div', { cl: 'jeux' }, finis.map(function (l) { return jeu('ruban', LIVRES[l - 1][0], 'Livre lu en entier.', '#/certificat/' + l); })) : h('p', { cl: 'doux' }, 'Lisez tous les chapitres d’un livre pour recevoir son certificat à votre nom. Le plus court, Abdias, n’en a qu’un.'),
    h('h2', { cl: 'titre2' }, 'Badges'), h('ul', { cl: 'badges' }, BADGES.map(function (b) { var e = S.badges[b[0]]; return h('li', { cl: e ? 'eu' : '' }, ic(e ? 'etoile' : 'cadenas', !!e), h('b', {}, b[1]), h('small', {}, b[2] + (e ? ', obtenu' : ''))); }))];
}

/* ---------- Compteurs de partage ---------- */
var COMMUN = null, demande = 0;
function nbPart() { return Object.keys(S.part).reduce(function (n, k) { return n + S.part[k]; }, 0); }
/* Compteur commun : seule la référence du verset est envoyée. Sans réponse, l'application s'en passe. */
function appel(q) { return fetch(COMPTE + '?api=partages' + q, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { return r.json(); }).then(function (o) { if (!o || typeof o.total !== 'number') throw 0; COMMUN = o; return o; }); }
function envoie() { if (!S.regl.commun || window.APERCU || !S.file.length || !navigator.onLine) return Promise.resolve(); var l = S.file.slice(0, 20); return appel('&plus=' + l.join('_')).then(function () { S.file = S.file.slice(l.length); garde(); }, function () {}); }
function lisCommun(f) { if (!S.regl.commun || window.APERCU || !navigator.onLine || Date.now() - demande < 6e4) return; demande = Date.now(); envoie().then(function () { return appel(''); }).then(f, function () {}); }
function comptePart(k) { S.part[k] = (S.part[k] || 0) + 1; if (S.regl.commun) { S.file.push(k); S.file = S.file.slice(-60); } garde(); annonceBadges(); garde(); envoie().then(function () { var e = document.querySelector('.compteur'); if (e && e.dataset.k === k) e.replaceWith(compteur(k)); }); }
function compteur(k) {
  var n = S.part[k] || 0, c = COMMUN && COMMUN.v && COMMUN.v[k] || 0, e = h('p', { cl: 'compteur doux', 'data-k': k }, ic('partage'), h('span', {}, n ? 'Vous l’avez partagé ' + n + ' fois' : 'Pas encore partagé par vous', c > n ? '. ' + milliers(c) + ' partages par tous les joueurs' : '', '.'));
  if (!COMMUN) lisCommun(function () { if (e.isConnected) e.replaceWith(compteur(k)); });
  return e;
}

/* ---------- Cartes de versets ---------- */
var FLAMME = ['M17 0c3 10 14 15 14 29a14 14 0 0 1-28 3c0-9 6-11 8-18 2 3 3 5 3 8 4-6 5-13 3-22z', 'M18 14c1 9 8 11 8 19a9 9 0 0 1-18 0c0-7 8-9 10-19z', 'M17.5 27c.5 4 4 5 4 9a4.5 4.5 0 0 1-9 0c0-4 4-5 5-9z'];
function feu(x, a, b, t, c) { x.save(); x.translate(a - t * 17, b - t * 46); x.scale(t, t); FLAMME.forEach(function (d, i) { x.fillStyle = (c || ['#d3202e', '#f2b705', '#fff6df'])[i]; x.fill(new Path2D(d)); }); x.restore(); }
function degrade(x, h1, h2, l) { var g = x.createLinearGradient(0, h1, 0, h2); l.forEach(function (c) { g.addColorStop(c[0], c[1]); }); return g; }
function colline(x, w, H, y, amp, n, r, c) { var i, p = []; for (i = 0; i <= n; i++) p.push([i * w / n, y + (r() - .5) * 2 * amp]); x.beginPath(); x.moveTo(0, H); x.lineTo(p[0][0], p[0][1]); for (i = 1; i <= n; i++) { var m = (p[i - 1][0] + p[i][0]) / 2; x.bezierCurveTo(m, p[i - 1][1], m, p[i][1], p[i][0], p[i][1]); } x.lineTo(w, H); x.closePath(); x.fillStyle = c; x.fill(); }
/* Chaque décor occupe le bas de la carte ; le verset garde le haut. Le tirage dépend du verset. */
var DECORS = [
  ['Sentier', 0, '#fff6df', '#f2b705', '#cdbd90', function (x, w, H, r) { x.fillStyle = '#000'; x.fillRect(0, 0, w, H); var y = H * .74, s = r() < .5 ? -1 : 1; x.lineCap = 'round'; [['#251e0e', 46], ['#f2b705', 22]].forEach(function (t, i) { x.strokeStyle = t[0]; x.lineWidth = t[1]; x.beginPath(); x.moveTo(w * .5 - s * w * .56, H * .87); x.bezierCurveTo(w * .5 - s * w * .1, H * .89, w * .5 - s * w * .32, y + 20, w * .5 + s * w * .05, y + H * .05); if (i) { x.stroke(); return; } x.bezierCurveTo(w * .5 + s * w * .3, y + H * .1, w * .5 + s * w * .3, y - 10, w * .5 + s * w * .58, y - 30); x.stroke(); }); var g = x.createRadialGradient(w * .5 + s * w * .05, y, 10, w * .5 + s * w * .05, y, 230); g.addColorStop(0, 'rgba(242,183,5,.5)'); g.addColorStop(1, 'rgba(242,183,5,0)'); x.fillStyle = g; x.fillRect(0, y - 240, w, 480); feu(x, w * .5 + s * w * .05, y + H * .05 + 6, 3); }],
  ['Aube', 0, '#fff', '#ffd27a', '#ffe9c9', function (x, w, H, r) { x.fillStyle = degrade(x, 0, H, [[0, '#1c1b4b'], [.45, '#5b2a63'], [.68, '#c2503f'], [.8, '#f6a13c']]); x.fillRect(0, 0, w, H); var a = w * (.25 + r() * .5); x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(a, H * .8, w * .13, 0, 7); x.fill(); colline(x, w, H, H * .8, 38, 4, r, '#7a2c3f'); colline(x, w, H, H * .86, 34, 3, r, '#3a1838'); colline(x, w, H, H * .92, 14, 3, r, '#1a0d24'); }],
  ['Désert', 0, '#3b2208', '#9a3b12', '#4a2b0c', function (x, w, H, r) { x.fillStyle = degrade(x, 0, H * .8, [[0, '#fbe9c4'], [1, '#f6cf8e']]); x.fillRect(0, 0, w, H); colline(x, w, H, H * .76, 46, 2, r, '#eab365'); colline(x, w, H, H * .82, 50, 2, r, '#dc9a48'); colline(x, w, H, H * .9, 26, 2, r, '#f0be75'); }],
  ['Mer', 1, '#f2fbff', '#8fe3e0', '#d6f3f5', function (x, w, H, r) { x.fillStyle = degrade(x, 0, H, [[0, '#062b45'], [1, '#0a5a73']]); x.fillRect(0, 0, w, H); ['#0d6f86', '#12889a', '#0b5f76', '#083f55'].forEach(function (c, i) { var y = H * (.75 + i * .055), d = r() * 180; x.beginPath(); x.moveTo(0, H); x.lineTo(0, y); for (var a = -d - 180; a < w + 180; a += 180) { x.lineTo(a, y); x.quadraticCurveTo(a + 60, y - 44, a + 130, y - 30); x.quadraticCurveTo(a + 108, y - 6, a + 180, y); } x.lineTo(w, H); x.closePath(); x.fillStyle = c; x.fill(); }); }],
  ['Moisson', 2, '#2c2406', '#8a5a00', '#2c2406', function (x, w, H, r) { x.fillStyle = '#fdf6dd'; x.fillRect(0, 0, w, H); x.lineCap = 'round'; for (var i = 0; i < 34; i++) { var a = (i + r() * .9) * w / 33, t = H * (.1 + r() * .12), b = (r() - .4) * 60, c = ['#d99a1c', '#e8b53a', '#b97a10'][i % 3]; x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 6; x.beginPath(); x.moveTo(a, H * .93); x.quadraticCurveTo(a, H * .93 - t * .7, a + b, H * .93 - t); x.stroke(); for (var j = 0; j < 5; j++) [-1, 1].forEach(function (s) { x.beginPath(); x.ellipse(a + b * (1 - j * .1) + s * 11, H * .93 - t + j * 20, 8, 17, s * .5, 0, 7); x.fill(); }); } x.fillStyle = '#e8b53a'; x.fillRect(0, H * .915, w, H); }],
  ['Étoiles', 3, '#fff', '#ffd96b', '#cfd9ff', function (x, w, H, r) { x.fillStyle = degrade(x, 0, H, [[0, '#050a2a'], [.8, '#1d2f7a']]); x.fillRect(0, 0, w, H); for (var i = 0; i < 170; i++) { x.globalAlpha = .25 + r() * .6; x.fillStyle = '#fff'; x.beginPath(); x.arc(r() * w, H * (.68 + r() * .24), 1 + r() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; var a = w * (.2 + r() * .6), b = H * .76; x.fillStyle = '#ffd96b'; x.beginPath(); for (i = 0; i < 16; i++) { var q = i % 2 ? 13 : i % 4 ? 46 : 100; x.lineTo(a + Math.sin(i * Math.PI / 8) * q, b - Math.cos(i * Math.PI / 8) * q); } x.fill(); colline(x, w, H, H * .9, 40, 5, r, '#070d30'); }],
  ['Feu', 4, '#fff6df', '#ffd34d', '#fff6df', function (x, w, H, r) { x.fillStyle = '#a81420'; x.fillRect(0, 0, w, H); feu(x, w * (.3 + r() * .4), H * 1.03, H * .0078, ['#d3202e', '#f2b705', '#fff6df']); x.fillStyle = '#7d0b16'; x.fillRect(0, H * .9, w, H); }],
  ['Vitrail', 5, '#fff', '#ffcf3f', '#fff', function (x, w, H, r) { x.fillStyle = '#0c0a14'; x.fillRect(0, 0, w, H); var c = ['#c61d3a', '#1f5fbf', '#f2b705', '#1c8a5a', '#6a2fa0', '#e8702a', '#2aa3c4'], n = 9, m = 4, y0 = H * .7, hh = H * .21, P2 = [], i, j; for (j = 0; j <= m; j++) for (i = 0; i <= n; i++) P2.push([(i + (i % n && j % m ? (r() - .5) * .7 : 0)) * w / n, y0 + (j + (j % m ? (r() - .5) * .6 : 0)) * hh / m]); x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = '#0c0a14'; for (j = 0; j < m; j++) for (i = 0; i < n; i++) { var a = P2[j * (n + 1) + i], b = P2[j * (n + 1) + i + 1], d = P2[(j + 1) * (n + 1) + i], e = P2[(j + 1) * (n + 1) + i + 1]; [[a, b, d], [b, e, d]].forEach(function (t) { x.fillStyle = c[Math.floor(r() * 7)]; x.beginPath(); t.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.closePath(); x.fill(); x.stroke(); }); } }]
];
var FORMATS = { p: ['Portrait', 1350], c: ['Carré', 1080], s: ['Story', 1920] };
function lignes(x, t, l) { var r = [], c = ''; t.split(' ').forEach(function (m) { var e = c ? c + ' ' + m : m; if (c && x.measureText(e).width > l) { r.push(c); c = m; } else c = e; }); if (c) r.push(c); return r; }
function peint(cv, C) {
  var w = 1080, H = FORMATS[C.f][1], x = cv.getContext('2d'), d = DECORS[C.s], M = 84, haut = C.f === 's' ? 210 : 92, bas = H * .69, y = haut, t = '« ' + C.t + ' »', T, l; cv.width = w; cv.height = H;
  d[5](x, w, H, hasard(graine(C.r)));
  x.textBaseline = 'alphabetic'; x.fillStyle = d[2];
  if (C.m) { x.font = '400 40px B,Arial,sans-serif'; lignes(x, typo(C.m), w - 2 * M).slice(0, 3).forEach(function (s) { y += 50; x.fillText(s, M, y); }); y += 34; }
  for (T = C.f === 's' ? 190 : 150; T > 22; T -= 2) { x.font = '700 ' + T + 'px BC,"Arial Narrow",Arial,sans-serif'; l = lignes(x, typo(t), w - 2 * M); if (l.every(function (s) { return x.measureText(s).width <= w - 2 * M; }) && y + l.length * T * 1.14 + 90 <= bas) break; }
  l.forEach(function (s) { y += T * 1.14; x.fillText(s, M, y); });
  x.fillStyle = d[3]; x.font = '700 56px BC,"Arial Narrow",Arial,sans-serif'; x.fillText(C.r, M, y + 78);
  var p = C.f === 's' ? H - 124 : H - 40; x.fillStyle = d[4]; x.font = '600 32px B,Arial,sans-serif'; x.fillText(C.n ? 'Découvert par ' + C.n : 'Verset découvert en jouant', M, p - 6); x.textAlign = 'right'; x.fillText('Quiz biblique', w - M, p - 6); x.textAlign = 'left';
  return T;
}
var C = null;
function carte(k, r, t) { ferme(); C = { k: k, r: r || ref(k), t: t || texte(k), s: S.carte.s || 0, f: S.carte.f || 'p', n: S.nom, m: '' }; if (location.hash === '#/carte') rend(); else location.hash = '#/carte'; }
function polices() { return document.fonts ? Promise.all(['700 40px BC', '600 40px B', '400 40px B'].map(function (f) { return document.fonts.load(f); })) : Promise.resolve(); }
function ecranCarte() {
  if (!C) { location.replace('#/versets'); return h('div'); }
  var cv = h('canvas', { cl: 'carte', role: 'img', 'aria-label': 'Carte : ' + C.t + ' ' + C.r }), n = niveau(), att;
  function dessine() { peint(cv, C); }
  function tard() { clearTimeout(att); att = setTimeout(dessine, 120); }
  var nom = h('input', { cl: 'champ', id: 'cn', value: C.n, maxlength: 24, autocomplete: 'given-name', oninput: function () { C.n = nom.value.trim(); S.nom = C.n; garde(); tard(); } }), mot = h('input', { cl: 'champ', id: 'cm', value: C.m, maxlength: 90, placeholder: 'Exemple : Courage pour ton examen', oninput: function () { C.m = mot.value.trim(); tard(); } });
  polices().then(dessine, dessine);
  return [h('div', { cl: 'retour' }, h('button', { cl: 'rond', type: 'button', 'aria-label': 'Retour', clic: function () { if (history.length > 1) history.back(); else location.hash = '#/versets'; } }, ic('gauche')), h('h1', {}, 'Ma carte')),
    h('div', { cl: 'atelier' }, h('div', { cl: 'vue' }, cv, compteur(C.k)), h('div', { cl: 'pile', style: 'gap:22px;align-content:start' },
      h('fieldset', {}, h('legend', {}, 'Décor'), h('div', { cl: 'decors' }, DECORS.map(function (d, i) { var f = d[1] > n, v = h('canvas', { width: 90, height: 112, 'aria-hidden': 'true' }), g = v.getContext('2d'); g.scale(90 / 1080, 90 / 1080); d[5](g, 1080, 1344, hasard(5)); return h('button', { type: 'button', 'aria-pressed': String(i === C.s), 'aria-label': d[0] + (f ? ', fermé jusqu’au niveau ' + (d[1] + 1) : ''), cl: f ? 'ferme' : '', clic: function () { if (f) { toast(typo('Ce décor s’ouvre au niveau « ' + NIVEAUX[d[1]][1] + ' », à ' + milliers(NIVEAUX[d[1]][0]) + ' points.')); return; } C.s = S.carte.s = i; garde(); [].forEach.call(this.parentNode.children, function (b, j) { b.setAttribute('aria-pressed', String(j === i)); }); dessine(); } }, v, f ? ic('cadenas') : null, h('small', {}, d[0])); }))),
      h('fieldset', {}, h('legend', {}, 'Format'), h('div', { cl: 'seg' }, Object.keys(FORMATS).map(function (f) { return h('button', { type: 'button', 'aria-pressed': String(f === C.f), clic: function () { C.f = S.carte.f = f; garde(); [].forEach.call(this.parentNode.children, function (b) { b.setAttribute('aria-pressed', String(b === this)); }, this); dessine(); } }, FORMATS[f][0]); }))),
      h('div', {}, h('label', { cl: 'et', for: 'cm' }, 'Votre message (facultatif)'), mot), h('div', {}, h('label', { cl: 'et', for: 'cn' }, 'Prénom sur la carte (facultatif)'), nom),
      h('div', { cl: 'pile', style: 'gap:10px' }, B([ic('partage'), 'Partager la carte'], function () { dessine(); envoiImage(cv, 'verset-' + C.k.replace(/\./g, '-') + '.png', '« ' + C.t + ' »\n' + C.r, adresse() ? adresse() + '#/v/' + C.k : '', C.k); }), B([ic('installer'), 'Enregistrer l’image'], function () { dessine(); enregistre(cv, 'verset-' + C.k.replace(/\./g, '-') + '.png', C.k); }, 'second'))))];
}
function adresse() { return NATIF ? SITE : /^https?:/.test(location.protocol) && !window.APERCU ? location.href.split('#')[0].split('?')[0] : ''; }
function base64(cv) { return cv.toDataURL('image/png').split(',')[1]; }
function enregistre(cv, f, k) {
  if (NATIF) { ecris('DOCUMENTS', 'Quiz biblique/' + f, base64(cv)).then(function () { if (k) comptePart(k); if (!bulle || !bulle.isConnected) toast(ios() ? 'Image enregistrée dans Fichiers, dossier Quiz biblique.' : 'Image enregistrée dans Documents, dossier Quiz biblique.'); }, function () { toast(ORDI ? 'L’ordinateur a refusé l’enregistrement.' : 'Le téléphone a refusé l’enregistrement. Utilisez Partager.'); }); return; }
  if (window.APERCU) { toast('Disponible dans l’application en ligne.'); return; } cv.toBlob(function (b) { var u = URL.createObjectURL(b), a = h('a', { href: u, download: f }); document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 6e4); if (k) comptePart(k); if (!bulle || !bulle.isConnected) toast('Image enregistrée.'); }, 'image/png'); }
/* Un partage est compté quand le téléphone confirme l'envoi, ou quand l'image est enregistrée. */
function envoiImage(cv, f, t, u, k) {
  if (window.APERCU) { toast('Disponible dans l’application en ligne.'); return; }
  if (ORDI) { adulte(function () { cv.toBlob(function (b) { Promise.resolve().then(function () { return navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); }).then(function () { if (k) comptePart(k); toast('Image copiée. Collez-la dans votre message.'); }, function () { enregistre(cv, f, k); }); }, 'image/png'); }); return; }
  if (NATIF) { adulte(function () { ecris('CACHE', f, base64(cv)).then(function (r) { return PL.Share.share({ files: [r.uri], text: t + (u ? '\n' + u : ''), dialogTitle: 'Partager' }); }).then(function () { if (k) comptePart(k); }, function (e) { if (!/cancel/i.test(e && e.message || '')) toast('Le partage n’a pas abouti.'); }); }); return; }
  cv.toBlob(function (b) {
    var fi = null; try { fi = new File([b], f, { type: 'image/png' }); } catch (e) {}
    var o = fi && navigator.canShare && navigator.canShare({ files: [fi] }) ? { files: [fi], text: t + (u ? '\n' + u : '') } : null;
    if (!o) { enregistre(cv, f, k); return; }
    navigator.share(o).then(function () { if (k) comptePart(k); }, function (e) { if (e && e.name !== 'AbortError') enregistre(cv, f, k); });
  }, 'image/png');
}

/* ---------- Certificats ---------- */
function ecranCertificat(p) {
  var l = +p[1], L = LIVRES[l - 1]; if (!L || lusLivre(l) < L[3].length) { location.replace('#/recompenses'); return h('div'); }
  var cv = h('canvas', { cl: 'carte large', role: 'img', 'aria-label': 'Certificat de lecture : ' + L[0] }), nom = h('input', { cl: 'champ', id: 'cn', value: S.nom, maxlength: 24, autocomplete: 'given-name', oninput: function () { S.nom = nom.value.trim(); garde(); dessine(); } });
  var date = L[3].map(function (x, i) { return S.lus[l + '.' + (i + 1)]; }).sort().pop(), tout = L[3].every(function (x, i) { return S.rev[l + '.' + (i + 1)]; });
  function dessine() {
    var w = 1600, H = 1131, x = cv.getContext('2d'), y; cv.width = w; cv.height = H; x.fillStyle = '#000'; x.fillRect(0, 0, w, H); x.fillStyle = '#f2b705'; x.fillRect(0, 0, 36, H); feu(x, 1400, 330, 4.6);
    x.fillStyle = '#cdbd90'; x.font = '600 40px B,Arial'; x.fillText('Certificat de lecture', 130, 170); x.fillStyle = '#fff6df'; var T = 170, n = S.nom || 'Votre prénom'; do { T -= 6; x.font = '700 ' + T + 'px BC,Arial'; } while (x.measureText(n).width > 1080); x.fillText(n, 130, 350);
    x.font = '400 46px B,Arial'; x.fillText('a lu en entier' + (tout ? ' et révisé' : ''), 130, 450); x.fillStyle = '#f2b705'; T = 220; do { T -= 6; x.font = '700 ' + T + 'px BC,Arial'; } while (x.measureText(L[0]).width > 1340); x.fillText(L[0], 130, 660);
    x.fillStyle = '#fff6df'; x.font = '400 42px B,Arial'; y = 750; lignes(x, typo(L[2]), 1300).slice(0, 3).forEach(function (s) { x.fillText(s, 130, y); y += 56; });
    x.fillStyle = '#cdbd90'; x.font = '600 36px B,Arial'; x.fillText(pl(L[3].length, 'chapitre') + ', ' + milliers(taille(l)) + ' versets. Le ' + new Date(date + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + '.', 130, 1000); x.textAlign = 'right'; x.fillText('Quiz biblique', 1500, 1000); x.textAlign = 'left';
  }
  polices().then(dessine, dessine);
  return [retour('#/recompenses', 'Certificat'), h('div', { cl: 'pile', style: 'gap:18px' }, cv, h('div', {}, h('label', { cl: 'et', for: 'cn' }, 'Prénom'), nom), B([ic('partage'), 'Partager'], function () { envoiImage(cv, 'certificat.png', 'J’ai lu ' + L[0] + ' en entier.', adresse()); }), B([ic('installer'), 'Enregistrer l’image'], function () { enregistre(cv, 'certificat.png'); }, 'second'))];
}
