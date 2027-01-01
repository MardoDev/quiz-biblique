/* ---------- Toute la Bible : un fichier par livre, chargé à la demande ---------- */
var LIVRES = D.l, TEXTES = {}, ENCOURS = {}, NBV = 31102, NBC = 1189;
var FACILES = [1, 2, 6, 7, 8, 9, 11, 17, 27, 32, 40, 41, 42, 43, 44];
function charge(l) {
  if (TEXTES[l]) return Promise.resolve();
  return ENCOURS[l] = ENCOURS[l] || fetch('bible/' + l + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (t) { TEXTES[l] = t; delete ENCOURS[l]; }, function (e) { delete ENCOURS[l]; throw e; });
}
function chargeTous(l) { return Promise.all(l.map(charge)); }
function manque(ids) { var m = {}; ids.forEach(function (id) { var x = /^[TSBFM](\d+)\./.exec(id); if (x && LIVRES[x[1] - 1] && !TEXTES[x[1]]) m[x[1]] = 1; }); return Object.keys(m).map(Number); }
function horsligne() { toast(selon('Ce livre n’est pas encore sur le téléphone. Connectez-vous à Internet une première fois.')); }
function cle(k) { return k.split('.').map(Number); }
function nomLivre(l) { return l === 19 ? 'Psaume' : LIVRES[l - 1][0]; }
function ref(k) { var p = cle(k); return nomLivre(p[0]) + ' ' + p[1] + ':' + p[2]; }
function texte(k) { var p = cle(k); return TEXTES[p[0]] && TEXTES[p[0]][p[1] - 1] && TEXTES[p[0]][p[1] - 1][p[2] - 1] || ''; }
function nu(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, '\''); }
function long(l, c) { return LIVRES[l - 1][3][c - 1]; }

/* Versets découverts : ceux d'un chapitre lu, plus ceux trouvés en jouant. */
function vu(k) { var p = cle(k), c = p[0] + '.' + p[1]; return !!S.lus[c] || (S.dec[c] || []).indexOf(p[2]) >= 0; }
function decouvre(k) { if (!k || vu(k)) return false; var p = cle(k), c = p[0] + '.' + p[1]; (S.dec[c] = S.dec[c] || []).push(p[2]); return true; }
function vusChap(l, c) { var k = l + '.' + c; return S.lus[k] ? long(l, c) : (S.dec[k] || []).length; }
function vusLivre(l) { return LIVRES[l - 1][3].reduce(function (n, x, i) { return n + vusChap(l, i + 1); }, 0); }
function lusLivre(l) { return LIVRES[l - 1][3].filter(function (x, i) { return S.lus[l + '.' + (i + 1)]; }).length; }
function nbDec() { return LIVRES.reduce(function (n, x, i) { return n + vusLivre(i + 1); }, 0); }
function nbLus() { return Object.keys(S.lus).length; }
function taille(l) { return LIVRES[l - 1][3].reduce(function (a, b) { return a + b; }, 0); }
function milliers(n) { return n.toLocaleString('fr-FR').replace(/\s/g, '\u00a0'); }

/* ---------- Exercices tirés du texte ---------- */
var VIDES = ' cette celui celle celles ceux leurs comme lorsque toute toutes votre notre avoir etaient etait avait avaient furent ainsi parce aussi selon point entre contre devant apres avant jusque jusqu alors quand encore meme autre autres elles etant soient seront serez sera serait aurait auront avez sont dans pour avec sans vous nous leur mais donc plus tout tous fait bien cela ceci quoi dont puis nos vos ses mes tes les des une qui que lui ils elle maintenant dessous dessus quelle quels quelles quel voici voila celles vers toutefois cependant pendant tandis chez etre etes sommes etiez ayant ayez ensuite afin point jamais toujours autour au-dela dehors dedans milieu presque tant tres trop aucun aucune chacun chacune quelque quelques  est ont aux par sur son ';
function graine(id) { var g = 7, i; for (i = 0; i < id.length; i++) g = (g * 31 + id.charCodeAt(i)) | 0; return g; }
function motsDe(t, min) { var r = [], re = /[A-Za-zÀ-ÿŒœ]+/g, m; while ((m = re.exec(t))) if (m[0].length >= min && t[m.index - 1] !== '-' && t[m.index + m[0].length] !== '-' && VIDES.indexOf(' ' + nu(m[0]) + ' ') < 0) r.push([m[0], m.index, /['’]/.test(t[m.index - 1] || '')]); return r; }
function precede(t, i) { var m = /([A-Za-zÀ-ÿ]+)[ '’]$/.exec(t.slice(Math.max(0, i - 25), i)); return m ? nu(m[1]) : ''; }
function voyelle(m) { return /^[aeiouyh]/.test(nu(m)); }
function coupe(t, max, fin) { if (t.length <= max) return t; if (fin) return '… ' + t.slice(t.indexOf(' ', t.length - max) + 1); return t.slice(0, t.lastIndexOf(' ', max)).replace(/[,;: ]+$/, '') + ' …'; }
/* Un mot du verset et des mots voisins qui pourraient tromper, pris dans le même livre. */
function intrus(k, r, n) {
  var p = cle(k), t = texte(k), l = [], i; for (i = 5; i > 2 && !l.length; i--) l = motsDe(t, i);
  if (!l.length) return null;
  var seuls = l.filter(function (m) { return l.filter(function (o) { return nu(o[0]) === nu(m[0]); }).length === 1; }); l = seuls.length ? seuls : l;
  var m = l[Math.floor(r() * l.length)], pris = {}, livre = TEXTES[p[0]], c = p[1] - 1, zone = livre[c].concat(livre[c + 1] || [], livre[c - 1] || [], livre[c + 2] || [], livre[c - 2] || []), av = precede(t, m[1]), debut = m[1] === 0 || /[.?!] $/.test(t.slice(0, m[1]));
  motsDe(t, 1).forEach(function (o) { pris[nu(o[0])] = 1; });
  var autres = [], maj = /^[A-ZÀ-Þ]/.test(m[0]);
  zone.forEach(function (v) { motsDe(v, Math.min(4, m[0].length)).forEach(function (o) { var q = nu(o[0]); if (pris[q] || q + 's' in pris || q.slice(0, -1) in pris) return; pris[q] = 1; o[3] = precede(v, o[1]); var M = /^[A-ZÀ-Þ]/.test(o[0]); if (M && !maj && o[1] === 0) { o = [o[0].toLowerCase(), 0, 0, o[3]]; M = false; } if (debut && !M) { o = [o[0][0].toUpperCase() + o[0].slice(1), 0, 0, o[3]]; M = true; }
    autres.push([o[0], (voyelle(o[0]) === voyelle(m[0]) ? (m[2] ? 40 : 4) : 0) + (M === maj ? 9 : 0) + (av && av === o[3] ? 7 : 0) + (q.slice(-1) === nu(m[0]).slice(-1) ? 2 : 0) + (q.slice(-3) === nu(m[0]).slice(-3) ? 2 : 0) - Math.abs(o[0].length - m[0].length) * .4]); }); });
  autres.sort(function (a, b) { return b[1] - a[1]; });
  autres = melange(autres.slice(0, Math.max(n, 8)), r).slice(0, n).map(function (a) { return a[0]; });
  return autres.length < n ? null : { m: m, x: autres };
}
function fenetre(t, i, max) { if (t.length <= max) return [t, i]; var a = Math.max(0, i - Math.floor(max * .6)); if (a) a = t.indexOf(' ', a) + 1; var s = t.slice(a), pre = a ? '… ' : ''; return [pre + coupe(s, max), i - a + pre.length]; }
/* Les grands événements, dans l'ordre du récit biblique ; 1 : connus des enfants. */
var FIL = [['La création', 'Genèse 1', 1], ['Le meurtre d’Abel', 'Genèse 4', 0], ['Le déluge', 'Genèse 7', 1], ['La tour de Babel', 'Genèse 11', 1], ['L’appel d’Abraham', 'Genèse 12', 1], ['La naissance d’Isaac', 'Genèse 21', 1], ['Le rêve de l’échelle de Jacob', 'Genèse 28', 0], ['Joseph vendu par ses frères', 'Genèse 37', 1], ['Le buisson en feu', 'Exode 3', 1], ['La traversée de la mer Rouge', 'Exode 14', 1], ['Les dix commandements', 'Exode 20', 1], ['Le veau d’or', 'Exode 32', 0], ['L’envoi des douze espions', 'Nombres 13', 0], ['La mort de Moïse', 'Deutéronome 34', 0], ['La chute de Jéricho', 'Josué 6', 1], ['La victoire de Gédéon', 'Juges 7', 0], ['La naissance de Samuel', '1 Samuel 1', 0], ['L’onction de Saül', '1 Samuel 10', 0], ['David contre Goliath', '1 Samuel 17', 1], ['David, roi de tout Israël', '2 Samuel 5', 0], ['Le temple de Salomon', '1 Rois 6', 1], ['La division du royaume', '1 Rois 12', 0], ['Élie au mont Carmel', '1 Rois 18', 1], ['La chute de Samarie', '2 Rois 17', 0], ['La réforme de Josias', '2 Rois 23', 0], ['La destruction de Jérusalem par Babylone', '2 Rois 25', 0], ['L’écriture sur le mur de Belschatsar', 'Daniel 5', 0], ['Le retour d’exil sous Cyrus', 'Esdras 1', 0], ['La reconstruction des murailles par Néhémie', 'Néhémie 6', 0], ['La naissance de Jean-Baptiste', 'Luc 1', 0], ['La naissance de Jésus', 'Luc 2', 1], ['Le baptême de Jésus', 'Matthieu 3', 1], ['L’entrée de Jésus à Jérusalem', 'Matthieu 21', 1], ['La crucifixion de Jésus', 'Matthieu 27', 1], ['La résurrection de Jésus', 'Matthieu 28', 1], ['La Pentecôte', 'Actes 2', 1], ['La mort d’Étienne', 'Actes 7', 0], ['La conversion de Saul', 'Actes 9', 1], ['Le baptême de Corneille', 'Actes 10', 0], ['Le naufrage de Paul', 'Actes 27', 0]];
function genere(id) {
  var g = id[0], r = hasard(graine(id)), k = id.slice(1), v, t, o, l, f;
  if (g === 'L') { l = melange(LIVRES.map(function (x, i) { return i; }), r); f = id[1] === 'E' ? l.filter(function (i) { return FACILES.indexOf(i + 1) >= 0; }).slice(0, 4) : l.slice(0, 5); f = f.sort(function (a, b) { return a - b; }).map(function (i) { return LIVRES[i][0]; }); return { id: id, k: 'ordre', gen: 1, t: 'Verset', consigne: 'Du premier au dernier dans la Bible', titre: 'Rangez ces livres', tu: f, v: ['', ''], sol: f.join(', ') }; }
  if (g === 'H') { l = melange(FIL.map(function (x, i) { return i; }).filter(function (i) { return id[1] === 'J' || FIL[i][2]; }), r).slice(0, id[1] === 'E' ? 3 : 4).sort(function (a, b) { return a - b; }); f = l.map(function (i) { return FIL[i][0]; }); return { id: id, k: 'ordre', gen: 1, t: 'Histoire', consigne: 'Du plus ancien au plus récent', titre: 'Rangez ces événements', tu: f, v: ['', ''], sol: l.map(function (i) { return FIL[i][0] + ' (' + FIL[i][1] + ')'; }).join(', puis ') + '.' }; }
  if (g === 'A') { l = melange(Object.keys(D.i).filter(function (x) { return D.i[x][0] === id[1]; }), r).slice(0, 5).map(function (x) { return [D.i[x][1], D.i[x][8]]; }); return { id: id, k: 'paires', gen: 1, t: 'Devinette', q: 'Associez chaque nom à son indice', l: l, v: ['', ''] }; }
  if (!/^\d+\.\d+\.\d+$/.test(k) || !(t = texte(k))) return null;
  v = [ref(k), t];
  if (g === 'M') return { id: id, k: 'ordre', gen: 1, t: 'Verset', v: v, cle: k };
  if (g === 'T') { o = intrus(k, r, 3); if (!o) return null; f = fenetre(t, o.m[1], 220); return { id: id, k: 'qcm', gen: 1, t: 'Verset', consigne: 'Le mot manquant, ' + v[0], q: f[0].slice(0, f[1]) + '______' + f[0].slice(f[1] + o.m[0].length), a: o.m[0], x: o.x, v: v, cle: k }; }
  if (g === 'F') { o = intrus(k, r, 1); if (!o) return null; f = r() < .5; l = f ? t : t.slice(0, o.m[1]) + o.x[0] + t.slice(o.m[1] + o.m[0].length); return { id: id, k: 'qcm', gen: 1, t: 'Verset', fixe: 1, consigne: 'Un mot a peut-être été changé, ' + v[0], q: fenetre(l, o.m[1], 240)[0], a: f ? 'Exact' : 'Un mot est changé', x: [f ? 'Un mot est changé' : 'Exact'], v: v, cle: k }; }
  if (g === 'S') { o = cle(k); l = TEXTES[o[0]][o[1] - 1]; if (o[2] < 2 || l.length < 6) return null; f = coupe(t, 90); var x = melange(l.filter(function (y, i) { return Math.abs(i + 1 - o[2]) > 1; }).map(function (y) { return coupe(y, 90); }).filter(function (y, i, a) { return y !== f && a.indexOf(y) === i; }), r).slice(0, 3); if (x.length < 3) return null; return { id: id, k: 'qcm', gen: 1, t: 'Verset', serre: 1, consigne: 'Quel verset vient juste après ? ' + nomLivre(o[0]) + ' ' + o[1], q: '« ' + coupe(l[o[2] - 2], 200, true) + ' »', a: f, x: x, v: v, cle: k }; }
  if (g === 'B') { o = cle(k)[0]; l = LIVRES.map(function (y) { return y[0]; }).filter(function (y, i) { return i + 1 !== o && LIVRES[i][1] !== LIVRES[o - 1][1] && (S.cat === 'J' || FACILES.indexOf(i + 1) >= 0); }); return { id: id, k: 'qcm', gen: 1, t: 'Verset', consigne: 'Dans quel livre lit-on ce verset ?', q: '« ' + coupe(t, 230) + ' »', a: LIVRES[o - 1][0], x: melange(l, r).slice(0, 3), v: v, cle: k }; }
  return null;
}
/* Au hasard, les enfants ne tombent pas sur les passages crus ou violents. */
var CRU = /prostitu|adulter|debauch|impudi|nudite|coucha avec|coucher avec|viol|egorg|massacr|cadavre|entrailles|eunuque|semence d|sang|tuer|tua|enceinte|circonci|concubin|fornic/;
/* Tirage dans toute la Bible : trois livres, d'abord des versets jamais découverts. */
function tirage(genre, mode, titre, n) {
  var choix = S.cat === 'E' ? FACILES : LIVRES.map(function (x, i) { return i + 1; }), ls = melange(choix).slice(0, 4);
  chargeTous(ls).then(function () {
    var ids = []; ls.forEach(function (l) { var ks = []; for (var e = 0; e < 90 && ks.length < 12; e++) { var c = 1 + Math.floor(Math.random() * LIVRES[l - 1][3].length), k = l + '.' + c + '.' + (1 + Math.floor(Math.random() * long(l, c))), t = texte(k).length; if ((S.cat === 'E' && CRU.test(nu(texte(k)))) || t < 60 || t > 260 || ks.indexOf(k) >= 0 || (genre === 'B' && nu(texte(k)).indexOf(nu(LIVRES[l - 1][0])) >= 0)) continue; if (genere(genre + k)) ks.push(k); }
      ids = ids.concat(ks.sort(function (a, b) { return vu(a) - vu(b); }).slice(0, Math.ceil(n / 4))); });
    lance(mode, titre, melange(ids).slice(0, n).map(function (k) { return genre + k; }));
  }, horsligne);
}
function revise(l, c) {
  charge(l).then(function () {
    var ks = melange(TEXTES[l][c - 1].map(function (t, i) { return l + '.' + c + '.' + (i + 1); })).sort(function (a, b) { return dejaVu(a) - dejaVu(b); }), ids = [], pris = {};
    ['T', 'S', 'T', 'F', 'M', 'T', 'S', 'T'].forEach(function (g) { for (var i = 0; i < ks.length; i++) { var n = texte(ks[i]).split(' ').length; if (pris[ks[i]] || (g === 'M' && (n < 6 || n > 26)) || !genere(g + ks[i])) continue; pris[ks[i]] = 1; ids.push(g + ks[i]); return; } });
    if (ids.length < 4) ks.forEach(function (k) { ['T', 'F', 'M'].forEach(function (g) { if (ids.length < 6 && ids.indexOf(g + k) < 0 && texte(k).split(' ').length < 40 && genere(g + k)) ids.push(g + k); }); });
    lance('chap', nomLivre(l) + ' ' + c, ids, { l: l, c: c });
  }, horsligne);
}
function dejaVu(k) { var p = cle(k); return (S.dec[p[0] + '.' + p[1]] || []).indexOf(p[2]) >= 0 ? 1 : 0; }
Object.assign(JEUX, {
  manque: function () { tirage('T', 'manque', 'Le mot manquant', 8); },
  vrai: function () { tirage('F', 'vrai', 'Exact ou changé ?', 8); },
  suite: function () { tirage('S', 'suite', 'La suite du verset', 8); },
  livre: function () { tirage('B', 'livre', 'Quel livre ?', 8); },
  fil: function () { lance('fil', 'Le fil de l’histoire', graines('H', 5)); },
  livres: function () { lance('livres', 'Livres dans l’ordre', graines('L', 5)); },
  paires: function () { lance('paires', 'Paires', graines('A', 3)); }
});
function graines(g, n) { var r = [], b = Math.floor(Math.random() * 1e6); for (var i = 0; i < n; i++) r.push(g + S.cat + (b + i)); return r; }
function paires(ex, fin) {
  var g = melange(ex.l.map(function (x, i) { return i; })), d = melange(g), sel = null, err = 0, reste = ex.l.length;
  function bt(i, c, t) { return h('button', { cl: 'paire' + (c ? ' ind' : ''), type: 'button', 'aria-pressed': 'false', clic: function () {
    var b = this; if (b.disabled) return;
    if (!sel || sel.c === c) { if (sel) sel.b.setAttribute('aria-pressed', 'false'); sel = { b: b, c: c, i: i }; b.setAttribute('aria-pressed', 'true'); return; }
    var a = sel.b, ok = sel.i === i; sel = null; a.setAttribute('aria-pressed', 'false');
    if (ok) { [a, b].forEach(function (y) { y.disabled = true; y.classList.add('ok'); }); son([660]); vibre(10); if (!--reste) fin(err < 2); }
    else { err++; [a, b].forEach(function (y) { y.classList.add('ko'); setTimeout(function () { y.classList.remove('ko'); }, 450); }); son([200]); vibre([30, 30, 30]); }
  } }, typo(t)); }
  return [h('p', { cl: 'consigne' }, 'Touchez un nom, puis son indice'), h('h1', { cl: 'q', tabindex: -1 }, ex.q), h('div', { cl: 'paires' }, h('div', {}, g.map(function (i) { return bt(i, 0, ex.l[i][0]); })), h('div', {}, d.map(function (i) { return bt(i, 1, ex.l[i][1]); })))];
}

/* ---------- Mot mystère ---------- */
function motJour() { return auj() % D.m.length; }
function ecranMot() {
  var M = S.mot, libre = location.hash === '#/mot/libre'; if (!libre && M.d !== auj()) { M.d = auj(); M.l = []; M.fini = 0; }
  if (libre && (!S.libre.l || S.libre.fini === 2)) S.libre = { i: Math.floor(Math.random() * D.m.length), l: [], fini: 0 };
  var E = libre ? S.libre : M, w = D.m[libre ? E.i : motJour()], mot = w[0], k = w[1], n = mot.length, saisie = '', grille = h('div', { cl: 'grille-mot', style: '--n:' + n, role: 'img' }), clav = h('div', { cl: 'clav' }), bas = h('div', { cl: 'pile' });
  function etats(t) { var r = [], libres = {}; for (var i = 0; i < n; i++) if (t[i] === mot[i]) r[i] = 'ok'; else libres[mot[i]] = (libres[mot[i]] || 0) + 1; for (i = 0; i < n; i++) if (!r[i]) { if (libres[t[i]]) { libres[t[i]]--; r[i] = 'la'; } else r[i] = 'rien'; } return r; }
  function dessine() {
    var cases = [], best = {}, i, j;
    for (i = 0; i < 6; i++) { var t = E.l[i] || (i === E.l.length && !E.fini ? saisie : ''), e = E.l[i] ? etats(t) : []; for (j = 0; j < n; j++) { cases.push(h('span', { cl: 'case ' + (e[j] || (t[j] ? 'tape' : '')) }, t[j] || '')); if (e[j]) best[t[j]] = e[j] === 'ok' || best[t[j]] === 'ok' ? 'ok' : e[j] === 'la' || best[t[j]] === 'la' ? 'la' : 'rien'; } }
    grille.replaceChildren.apply(grille, cases); grille.setAttribute('aria-label', E.l.map(function (t) { return t + ' : ' + etats(t).map(function (e, i) { return t[i] + ' ' + { ok: 'bien placée', la: 'mal placée', rien: 'absente' }[e]; }).join(', '); }).join('. ') || 'Aucun essai');
    clav.replaceChildren.apply(clav, ['AZERTYUIOP', 'QSDFGHJKLM', '>WXCVBN<'].map(function (r) { return h('div', {}, r.split('').map(function (c) { return h('button', { type: 'button', cl: (best[c] || '') + (c === '>' || c === '<' ? ' large' : ''), 'aria-label': c === '>' ? 'Valider' : c === '<' ? 'Effacer' : c, clic: function () { touche(c); } }, c === '>' ? ic('coche') : c === '<' ? ic('gauche') : c); })); }));
    var t2 = texte(k), re = t2 && motsDe(t2, 1).filter(function (o) { return nu(o[0]).toUpperCase() === mot; })[0], c = [];
    if (E.fini) c = [h('p', { cl: 'gagne' }, E.fini === 1 && E.l[E.l.length - 1] === mot ? 'Trouvé en ' + pl(E.l.length, 'essai') + '.' : 'Le mot était ' + mot + '.'), t2 ? h('blockquote', { cl: 'cite' }, typo(t2), h('cite', {}, ref(k))) : null,
      t2 ? B([ic('image'), 'Faire une carte de ce verset'], function () { carte(k); }) : null, libre ? null : B([ic('partage'), 'Partager mon résultat'], function () { partage('Mot mystère du ' + new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ', Quiz biblique : ' + (E.l[E.l.length - 1] === mot ? E.l.length : 'X') + '/6\n' + E.l.map(function (t) { return etats(t).map(function (e) { return { ok: '🟩', la: '🟨', rien: '⬛' }[e]; }).join(''); }).join('\n')); }, 'second'),
      B('Un autre mot', function () { S.libre = {}; garde(); if (libre) rend(); else location.hash = '#/mot/libre'; }, 'second')];
    else if (E.l.length >= 3 && re) c = [h('blockquote', { cl: 'cite' }, h('b', {}, 'Indice : '), typo(t2.slice(0, re[1])), h('span', { cl: 'trou' }, h('span', { cl: 'vh' }, 'mot mystère')), typo(t2.slice(re[1] + re[0].length)))];
    else c = [h('p', { cl: 'doux petit' }, 'Vert : bien placée. Jaune : dans le mot, mais ailleurs. Un verset sert d’indice après trois essais.')];
    ajoute((bas.replaceChildren(), bas), c); clav.hidden = !!E.fini;
  }
  function touche(c) {
    if (E.fini) return; if (c === '<') saisie = saisie.slice(0, -1); else if (c !== '>') { if (saisie.length < n) saisie += c; }
    else { if (saisie.length < n) { toast('Il faut ' + n + ' lettres.'); return; } E.l.push(saisie); var gagne = saisie === mot; saisie = '';
      if (gagne || E.l.length === 6) { E.fini = 1; S.jours[jour()] = dujour() + 1; if (gagne) { S.motg++; S.pts += (7 - E.l.length) * 5; decouvre(k); } son(gagne ? [523, 659, 784] : [220, 180]); annonceBadges(); annonce.textContent = gagne ? 'Trouvé.' : 'Le mot était ' + mot + '.'; }
      garde(); }
    dessine();
  }
  ecranMot.touche = touche; dessine(); charge(cle(k)[0]).then(dessine, function () {});
  return [retour('#/jouer', libre ? 'Mot libre' : 'Mot mystère'), h('p', { cl: 'doux' }, n + ' lettres, sans accent. ' + (libre ? 'Autant de mots que vous voulez.' : 'Le même mot pour tout le monde aujourd’hui.')), grille, clav, bas];
}
addEventListener('keydown', function (e) { if (location.hash.indexOf('#/mot') || e.ctrlKey || e.metaKey || e.altKey || voile) return; var c = e.key === 'Enter' ? '>' : e.key === 'Backspace' ? '<' : /^[a-zà-ÿ]$/i.test(e.key) ? nu(e.key).toUpperCase() : ''; if (!c || (c === '>' && document.activeElement && document.activeElement.matches('main button,a'))) return; e.preventDefault(); ecranMot.touche(c); });

/* ---------- Lire la Bible ---------- */
function ecranBible(p) {
  if (p[1] && LIVRES[p[1] - 1]) return p[0] === 'bible' && p[2] && LIVRES[p[1] - 1][3][p[2] - 1] ? ecranChapitre(+p[1], +p[2], p[3]) : ecranLivre(+p[1]);
  var d = nbDec(), der = S.der ? S.der.split('.') : null, groupes = [], max = 150;
  LIVRES.forEach(function (x, i) { if (!groupes.length || groupes[groupes.length - 1][0] !== x[1]) groupes.push([x[1], []]); groupes[groupes.length - 1][1].push(i + 1); });
  return [h('h1', {}, 'La Bible'), h('p', { cl: 'doux' }, 'Lisez, jouez : chaque verset trouvé éclaire la bibliothèque.'),
    h('div', { cl: 'rayon', 'aria-hidden': 'true' }, LIVRES.map(function (x, i) { var q = vusLivre(i + 1) / taille(i + 1); return h('i', { style: 'height:' + Math.round(34 + 62 * Math.sqrt(x[3].length / max)) + '%;--p:' + (q ? Math.max(6, Math.round(q * 100)) : 0) + '%' }); })),
    h('div', { cl: 'barre' }, h('span', {}, milliers(d) + (d > 1 ? ' versets découverts' : ' verset découvert')), h('span', { cl: 'num' }, 'sur ' + milliers(NBV)), jauge(d / NBV, 'Versets découverts')),
    h('div', { cl: 'jeux' }, der ? jeu('livre', 'Reprendre : ' + nomLivre(+der[0]) + ' ' + der[1], LIVRES[der[0] - 1][2], '#/bible/' + der[0] + '/' + der[1], '', false, true) : jeu('livre', 'Commencer par Jean 1', LIVRES[42][2], '#/bible/43/1', '', false, true), jeu('hasard', 'Un chapitre au hasard', 'Parmi ceux que vous n’avez pas encore lus.', function () { var l = []; LIVRES.forEach(function (x, i) { x[3].forEach(function (y, j) { if (!S.lus[(i + 1) + '.' + (j + 1)]) l.push((i + 1) + '/' + (j + 1)); }); }); location.hash = '#/bible/' + (l.length ? l[Math.floor(Math.random() * l.length)] : '1/1'); }), jeu('loupe', 'Chercher dans la Bible', 'Un mot ou une expression, dans les 66 livres.', '#/recherche')),
    groupes.map(function (g) { return [h('h2', { cl: 'titre2' }, g[0]), h('div', { cl: 'livres' }, g[1].map(function (l) { var q = vusLivre(l) / taille(l), n = LIVRES[l - 1][3].length; return h('a', { href: '#/bible/' + l }, h('b', {}, LIVRES[l - 1][0]), h('small', { cl: 'num' }, lusLivre(l) ? lusLivre(l) + ' lus sur ' + n : pl(n, 'chapitre')), jauge(q, 'Versets découverts dans ' + LIVRES[l - 1][0])); }))]; })];
}
function ecranLivre(l) {
  var L = LIVRES[l - 1], n = L[3].length, lus = lusLivre(l), fini = lus === n, suite = L[3].findIndex(function (x, i) { return !S.lus[l + '.' + (i + 1)]; }) + 1;
  return [retour('#/bible', L[0]), h('p', {}, typo(L[2])), h('div', { cl: 'barre', style: 'margin:18px 0' }, h('span', {}, pl(vusLivre(l), 'verset découvert', 'versets découverts')), h('span', { cl: 'num' }, 'sur ' + milliers(taille(l))), jauge(vusLivre(l) / taille(l), 'Versets découverts')),
    fini ? h('a', { cl: 'b', href: '#/certificat/' + l }, ic('ruban'), 'Voir mon certificat') : h('a', { cl: 'b', href: '#/bible/' + l + '/' + suite }, lus ? 'Continuer au chapitre ' + suite : 'Lire le chapitre 1'),
    h('h2', { cl: 'titre2' }, pl(n, 'chapitre')), h('p', { cl: 'doux petit' }, 'Doré : lu. Les étoiles montrent votre meilleure révision.'),
    h('div', { cl: 'chapitres' }, L[3].map(function (x, i) { var k = l + '.' + (i + 1), r = S.rev[k] || 0, d = !S.lus[k] && S.dec[k]; return h('a', { cl: (S.lus[k] ? 'lu' : d ? 'un' : ''), href: '#/bible/' + l + '/' + (i + 1), 'aria-label': 'Chapitre ' + (i + 1) + (S.lus[k] ? ', lu' : '') + (r ? ', ' + pl(r, 'étoile') : '') }, String(i + 1), r ? h('span', { 'aria-hidden': 'true' }, [1, 2, 3].slice(0, r).map(function () { return ic('etoile', true); })) : null); }))];
}
function voisin(l, c, s) { c += s; if (c < 1) { l--; if (!l) return null; c = LIVRES[l - 1][3].length; } else if (c > LIVRES[l - 1][3].length) { l++; if (l > 66) return null; c = 1; } return [l, c]; }
function ecranChapitre(l, c, cible) {
  var k = l + '.' + c, corps = h('div', { cl: 'lecture' }, h('p', { cl: 'doux' }, 'Ouverture du chapitre…')), pied = h('div', { cl: 'pile', style: 'margin-top:26px;gap:10px' }), a = voisin(l, c, -1), z = voisin(l, c, 1); S.der = k; garde();
  function lu() { var neuf = !S.lus[k]; S.lus[k] = S.lus[k] || jour(); delete S.dec[k]; delete S.lire[k]; marquePlan(k); if (!lu365(k)) { marque365(k); annonce365(20000); } if (neuf) S.pts += 10; S.jours[jour()] = dujour() + 1; son([660, 880]); annonceBadges(); if (!garde()) return; fin(); if (neuf && lusLivre(l) === LIVRES[l - 1][3].length) felicite(l); }
  function fin() {
    var relire = S.lire[k] || (S.plan.id && portion().indexOf(k) >= 0 && !luAujourdhui(k)) || (S.an.d && !lu365(k));
    pied.replaceChildren(S.lus[k] && !relire ? h('p', { cl: 'note' }, 'Chapitre lu : ' + pl(long(l, c), 'verset découvert', 'versets découverts') + '.' + (S.rev[k] ? ' Révision : ' + pl(S.rev[k], 'étoile') + ' sur 3.' : '')) : B([ic('coche'), S.lus[k] ? 'J’ai relu ce chapitre' : 'J’ai lu ce chapitre'], lu),
      B([ic('refaire'), 'Réviser ce chapitre'], function () { revise(l, c); }, S.lus[k] ? '' : 'second'),
      h('div', { cl: 'voisins' }, a ? h('a', { cl: 'b second', href: '#/bible/' + a.join('/') }, nomLivre(a[0]) + ' ' + a[1]) : h('span'), z ? h('a', { cl: 'b second', href: '#/bible/' + z.join('/') }, nomLivre(z[0]) + ' ' + z[1]) : h('span')));
  }
  // Plusieurs versets sélectionnés : la référence suit le texte copié.
  corps.addEventListener('copy', function (e) { var v = choisis(corps); if (v.length < 2 || !e.clipboardData) return; e.clipboardData.setData('text/plain', String(getSelection()).trim() + '\n' + ref(k + '.' + v[0].id.slice(1)) + '-' + v[v.length - 1].id.slice(1) + ', Louis Segond 1910'); e.preventDefault(); });
  charge(l).then(function () {
    corps.replaceChildren.apply(corps, TEXTES[l][c - 1].map(function (t, i) { var q = k + '.' + (i + 1), r = ref(q); return h('div', { role: 'button', tabindex: 0, id: 'v' + (i + 1), cl: (S.fav.indexOf(r) >= 0 ? 'garde' : '') + (+cible === i + 1 ? ' cible' : ''), clic: function () { if (!choisis(corps).length) verset(q, this); }, onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); verset(q, this); } } }, h('sup', { cl: 'num' }, String(i + 1)), ' ' + typo(t)); })); fin();
    if (+cible) setTimeout(function () { var e = document.getElementById('v' + cible); if (e) e.scrollIntoView({ block: 'center' }); }, 0);
  }, function () { corps.replaceChildren(h('p', {}, selon('Ce livre n’est pas encore sur le téléphone. Connectez-vous à Internet une première fois, puis réessayez.')), B('Réessayer', function () { rend(); })); });
  return [retour('#/bible/' + l, nomLivre(l) + ' ' + c), blocCalme(), corps, pied];
}
function garder(r, t) { var i = S.fav.indexOf(r); if (i >= 0) { S.fav.splice(i, 1); delete S.favt[r]; } else { S.fav.push(r); if (t && !D.v.some(function (x) { return x[0] === r; })) S.favt[r] = t; } garde(); return i < 0; }
/* Versets touchés par la sélection en cours. */
function choisis(corps) { var s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount || !String(s).trim()) return []; var g = s.getRangeAt(0); return [].filter.call(corps.children, function (e) { if (!e.id || !g.intersectsNode(e)) return false; var z = document.createRange(); z.selectNodeContents(e); return g.compareBoundaryPoints(Range.START_TO_END, z) > 0 && g.compareBoundaryPoints(Range.END_TO_START, z) < 0; }); }
function verset(k, el) {
  var r = ref(k), t = texte(k), g = S.fav.indexOf(r) >= 0;
  feuille(r, [h('p', {}, typo(t)), compteur(k)], [B([ic('copier'), 'Copier le verset'], function () { ferme(); return copieV(r, t); }), B([ic('image'), 'Faire une carte à partager'], function () { carte(k); }, 'second'), B([ic('coeur', g), g ? 'Ne plus garder' : 'Garder ce verset'], function () { var on = garder(r, k); ferme(); if (el) el.classList.toggle('garde', on); toast(on ? 'Verset gardé.' : 'Verset retiré.'); }, 'second'), B('Fermer', ferme, 'nu')]);
}
function felicite(l) { feuille(LIVRES[l - 1][0] + ', terminé', [h('p', {}, 'Vous avez lu ' + (LIVRES[l - 1][3].length > 1 ? 'les ' + LIVRES[l - 1][3].length + ' chapitres' : 'tout le livre') + '. Votre certificat est prêt.')], [h('a', { cl: 'b', href: '#/certificat/' + l }, 'Voir mon certificat'), B('Plus tard', ferme, 'second')]); }
var requete = '';
function ecranRecherche() {
  var ch = h('input', { cl: 'champ', type: 'search', placeholder: 'Exemple : bon berger', 'aria-label': 'Mot ou expression', value: requete, enterkeyhint: 'search' }), out = h('div', { 'aria-live': 'polite' });
  function va() {
    requete = ch.value.trim(); var q = nu(requete); if (q.length < 3) { out.replaceChildren(h('p', { cl: 'doux' }, 'Écrivez au moins trois lettres.')); return; }
    out.replaceChildren(h('p', { cl: 'doux' }, 'Recherche dans les 66 livres…'));
    chargeTous(LIVRES.map(function (x, i) { return i + 1; })).then(function () {
      var r = [], n = 0; for (var l = 1; l < 67; l++) TEXTES[l].forEach(function (vs, c) { vs.forEach(function (t, v) { if (nu(t).indexOf(q) >= 0) { n++; if (r.length < 60) r.push(l + '.' + (c + 1) + '.' + (v + 1)); } }); });
      out.replaceChildren(h('p', { cl: 'doux', style: 'margin-bottom:10px' }, n ? pl(n, 'verset') + (n > 60 ? ', les 60 premiers sont affichés' : '') : 'Aucun verset. Essayez un seul mot, ou une autre forme.')); ajoute(out, r.map(function (k) { return h('article', { cl: 'vers' }, h('b', {}, h('a', { href: '#/bible/' + k.replace(/\./g, '/') }, ref(k))), copieur(ref(k), texte(k)), h('p', {}, typo(texte(k)))); }));
    }, function () { out.replaceChildren(h('p', {}, 'La recherche a besoin de toute la Bible. Connectez-vous à Internet une première fois.')); });
  }
  setTimeout(function () { if (requete) va(); }, 0);
  return [retour('#/bible', 'Chercher'), h('form', { cl: 'pile', style: 'gap:12px;margin-bottom:20px', onsubmit: function (e) { e.preventDefault(); va(); } }, ch, h('button', { cl: 'b', type: 'submit' }, 'Chercher')), out];
}
/* Lien reçu avec une carte : le verset, puis l'invitation à jouer. */
function ecranVerset(p) {
  var k = p[1] || '', x = /^\d+\.\d+\.\d+$/.test(k) ? cle(k) : [0], bon = x[0] && LIVRES[x[0] - 1] && long(x[0], x[1]) >= x[2], t = h('blockquote', {}, '…');
  if (!bon) { location.replace('#/'); return h('div'); }
  charge(x[0]).then(function () { t.textContent = typo(texte(k)); }, function () { t.textContent = 'Connectez-vous à Internet pour lire ce verset.'; });
  return [h('section', { cl: 'jourv recu' }, flamme(), t, h('cite', {}, ref(k))), h('div', { cl: 'pile', style: 'gap:10px' }, S.cat ? [h('a', { cl: 'b', href: '#/bible/' + x.join('/') }, 'Lire tout le chapitre'), B([ic('image'), 'Faire ma carte de ce verset'], function () { carte(k); }, 'second'), B([ic('copier'), 'Copier le verset'], function () { if (texte(k)) return copieV(ref(k), texte(k)); toast('Le verset n’est pas encore chargé. Connectez-vous à Internet.'); }, 'second')] : h('a', { cl: 'b', href: '#/' }, 'Découvrir la Bible en jouant'))];
}
