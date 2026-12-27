/* ---------- Défi : la Bible en 365 jours ----------
   Chaque jour : l'Ancien Testament dans l'ordre, puis le Nouveau Testament ou un psaume, un évangile par trimestre.
   S.an = { d: jour du départ, f: ' 1.1 1.2 ' (chapitres lus depuis le départ) }. */
var JOURS365 = 365, NT365 = [40, 44, 59, 48, 52, 53, 41, 45, 46, 47, 50, 54, 55, 42, 49, 51, 57, 56, 58, 60, 61, 65, 43, 62, 63, 64, 66], prog365 = null, mois365 = null;
function repartis(l) { var t = 0, s = l.map(function (c) { var k = c.split('.'), n = long(+k[0], +k[1]), m = t + n / 2; t += n; return m; }); return l.map(function (c, i) { return [c, s[i] / t]; }); }
function programme() {
  if (prog365) return prog365;
  var nt = repartis([].concat.apply([], NT365.map(function (l) { return suiteDe(l); }))), ps = repartis(suiteDe(19));
  var b = nt.concat(ps).sort(function (x, y) { return x[1] - y[1]; }).map(function (x) { return x[0]; }), r = [];
  for (var i = 0; i < JOURS365; i++) r.push([]);
  [entiers(1, 18).concat(entiers(20, 39)), b].forEach(function (l) { repartis(l).forEach(function (x) { r[Math.min(JOURS365 - 1, Math.floor(x[1] * JOURS365))].push(x[0]); }); });
  return prog365 = r;
}
function nomC(c) { var k = c.split('.'); return nomLivre(+k[0]) + ' ' + k[1]; }
function minutes365(l) { return Math.max(1, Math.round(l.reduce(function (n, c) { var k = c.split('.'); return n + long(+k[0], +k[1]); }, 0) * 23.2 / 180)); }
function lu365(c) { return (S.an.f || '').indexOf(' ' + c + ' ') >= 0; }
function marque365(c) { if (S.an.d && !lu365(c)) S.an.f = (S.an.f || ' ') + c + ' '; }
function rang365() { return auj() - S.an.d; }
function jourLu(i) { return programme()[i].every(lu365); }
/* La lecture du jour, ou null si le défi n'est pas en cours aujourd'hui. */
function lecture365() { var i = S.an.d ? rang365() : -1; return i >= 0 && i < JOURS365 ? programme()[i] : null; }
function retard365() { var n = Math.min(rang365(), JOURS365), r = []; for (var i = 0; i < n; i++) if (!jourLu(i)) r.push(i); return r; }
function date365(n, long) { return new Date(n * 864e5).toLocaleDateString('fr-FR', long ? { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { timeZone: 'UTC', day: 'numeric', month: 'long' }).replace(/^1 /, '1er ').replace(/ 1 /, ' 1er '); }
/* Le départ commun : le 1er janvier, celui qui vient en novembre et décembre, sinon celui de l'année en cours. */
function commun365() { var d = new Date(), a = d.getFullYear() + (d.getMonth() >= 10 ? 1 : 0); return numero(a + '-01-01'); }
function commence365(d) { var av = S.an; S.an = Object.assign({}, av, { d: d, f: av.f || ' ' }); if (!garde()) { S.an = av; return; } mois365 = null; annonce365(); rend(); toast(d > auj() ? 'Départ noté pour le ' + date365(d) + '.' : 'Défi commencé. Bonne lecture.'); }
function invite365() { partage('Lisons toute la Bible ensemble en 365 jours, ' + Math.round(minutes365(entiers(1, 66)) / JOURS365) + ' minutes par jour.', SITE + '#/defi365'); }
function carte365() {
  if (!S.an.d) return S.cat === 'J' ? h('a', { cl: 'rdv', href: '#/defi365' }, h('b', {}, 'La Bible en 365 jours'), h('small', {}, 'Un défi à commencer aujourd’hui, ou tous ensemble le ' + date365(commun365()) + '.')) : null;
  var n = rang365(), l = lecture365();
  if (n >= JOURS365) return null;
  return h('a', { cl: 'rdv', href: '#/defi365' }, h('b', {}, n < 0 ? 'La Bible en 365 jours : départ dans ' + pl(-n, 'jour') : 'La Bible en 365 jours, jour ' + (n + 1)), h('small', {}, n < 0 ? 'Vous commencerez par ' + programme()[0].map(nomC).join(', ') + '.' : jourLu(n) ? 'Lecture du jour terminée.' : 'À lire : ' + l.filter(function (c) { return !lu365(c); }).map(nomC).join(', ')), h('div', { style: 'margin-top:8px' }, jauge(total365() / NBC, 'Chapitres du défi lus')));
}
function total365() { return (S.an.f || '').split(' ').filter(Boolean).length; }
function lien365(c) { var f = lu365(c); return h('a', { cl: 'b' + (f ? ' second' : ''), href: '#/bible/' + c.replace('.', '/') }, f ? ic('coche') : null, nomC(c), f ? h('span', { cl: 'vh' }, ', lu') : null); }
function jour365(i) { var l = programme()[i]; feuille('Jour ' + (i + 1) + ', ' + date365(S.an.d + i), [h('p', { cl: 'doux' }, 'Environ ' + pl(minutes365(l), 'minute') + ' de lecture.')], l.map(function (c) { var a = lien365(c); a.addEventListener('click', ferme); return a; }).concat([B('Fermer', ferme, 'nu')])); }
function calendrier365() {
  var n = rang365(), boite = h('section', { style: 'margin-top:28px' }), P = programme();
  function cle(i) { return dejour(S.an.d + i).slice(0, 7); }
  var tous = P.map(function (x, i) { return cle(i); }).filter(function (m, i, t) { return t.indexOf(m) === i; });
  if (tous.indexOf(mois365) < 0) mois365 = cle(Math.max(0, Math.min(n, JOURS365 - 1)));
  function dessine() {
    var k = tous.indexOf(mois365), js = P.map(function (x, i) { return i; }).filter(function (i) { return cle(i) === mois365; }), faits = js.filter(jourLu).length;
    function va(d, t, i) { return h('button', { cl: 'rond', type: 'button', 'aria-label': t, disabled: !tous[k + d], clic: function () { mois365 = tous[k + d]; dessine(); } }, ic(i)); }
    boite.replaceChildren(h('div', { cl: 'mois' }, va(-1, 'Mois précédent', 'gauche'), h('h2', { 'aria-live': 'polite' }, new Date(mois365 + '-15T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })), va(1, 'Mois suivant', 'droite')),
      h('p', { cl: 'doux petit' }, pl(faits, 'jour lu', 'jours lus') + ' sur ' + js.length + '. Touchez un jour pour voir ses chapitres.'),
      h('div', { cl: 'chapitres' }, js.map(function (i) { var f = jourLu(i); return h('button', { type: 'button', cl: (f ? 'lu' : '') + (i === n ? ' auj' : '') + (!f && i < n ? ' tard' : ''), 'aria-label': date365(S.an.d + i) + (f ? ', lu' : i < n ? ', à rattraper' : i === n ? ', aujourd’hui' : ''), clic: function () { jour365(i); } }, dejour(S.an.d + i).slice(8).replace(/^0/, '')); })));
  }
  dessine(); return boite;
}
function ecranDefi365() {
  var T = retour('#/', 'La Bible en 365 jours'), moy = Math.round(minutes365(entiers(1, 66)) / JOURS365), chiffres = function (l) { return h('dl', { cl: 'faits' }, l.map(function (x) { return h('div', {}, h('dt', {}, x[0]), h('dd', { cl: 'num' }, x[1])); })); };
  if (!S.an.d) {
    var c = commun365(), n = c - auj();
    return [T, h('div', { cl: 'pile', style: 'gap:22px' }, h('p', {}, 'Lisez toute la Bible en un an, avec un programme prêt pour chaque jour.'),
      chiffres([['Livres', '66'], ['Chapitres', milliers(NBC)], ['Par jour, en moyenne', moy + ' min']]),
      h('div', { cl: 'pile', style: 'gap:10px' }, B('Commencer aujourd’hui', function () { commence365(auj()); }), B(n > 0 ? 'Partir avec tout le monde le ' + date365(c) : 'Rejoindre le programme commun, jour ' + (1 - n), function () { commence365(c); }, 'second'), B([ic('partage'), 'Inviter quelqu’un'], invite365, 'nu')),
      commun365V(),
      h('section', { cl: 'pile', style: 'gap:8px' }, h('h2', {}, 'Le programme'), h('p', {}, 'Chaque jour, un passage de l’Ancien Testament, puis un passage du Nouveau Testament ou un psaume. Un évangile ouvre chaque trimestre.'), h('p', {}, 'Un jour manqué se rattrape quand vous voulez. Un chapitre compte quand vous touchez « J’ai lu ce chapitre ».')),
      h('p', { cl: 'doux petit' }, 'Durée calculée pour 180 mots par minute avec le texte de Louis Segond. Certains jours sont plus longs que d’autres.'))];
  }
  var i = rang365(), l = lecture365(), lus = total365(), R = retard365(), fin = lus >= NBC;
  var haut = fin ? h('section', { cl: 'bloc pile', style: 'gap:10px' }, h('h2', {}, 'Vous avez lu toute la Bible'), h('p', {}, 'Les 1 189 chapitres sont lus. Que cette parole continue de vous éclairer.'), B([ic('partage'), 'Le dire à mes proches'], function () { partage('J’ai lu toute la Bible, les 66 livres, avec le défi de Quiz biblique.', SITE + '#/defi365'); }))
    : i < 0 ? h('section', { cl: 'bloc pile', style: 'gap:10px' }, h('h2', {}, 'Départ dans ' + pl(-i, 'jour')), h('p', {}, 'Le défi commence le ' + date365(S.an.d, true) + '. Première lecture : ' + programme()[0].map(nomC).join(', ') + '.'), B('Commencer dès aujourd’hui', function () { commence365(auj()); }, 'second'))
    : l ? h('section', { cl: 'bloc pile', style: 'gap:12px' }, h('h2', {}, 'Jour ' + (i + 1) + ' sur ' + JOURS365), h('p', { cl: 'doux' }, jourLu(i) ? 'Lecture du jour terminée. À demain.' : 'Environ ' + pl(minutes365(l), 'minute') + ' de lecture aujourd’hui.'), l.map(lien365), jourLu(i) || (S.an.q || {})[i] ? B([ic('jouer'), (S.an.q || {})[i] ? 'Refaire le quiz du jour, ' + S.an.q[i] : 'Quiz du jour, 5 questions'], function () { return quiz365(i); }, 'second') : h('p', { cl: 'doux petit' }, 'Un quiz de 5 questions s’ouvre après la lecture.'))
    : h('section', { cl: 'bloc pile', style: 'gap:10px' }, h('h2', {}, 'Les 365 jours sont passés'), h('p', {}, 'Il vous reste ' + pl(NBC - lus, 'chapitre') + ' à lire. Terminez à votre rythme.'));
  return [T, h('div', { cl: 'pile', style: 'gap:22px' }, haut,
    chiffres([['Chapitres lus', milliers(lus) + '/' + milliers(NBC)], ['De la Bible', (lus / NBC * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + '\u00a0%'], ['Jours complets', String(programme().filter(function (x, k) { return jourLu(k); }).length)]].concat(score365() ? [['Quiz, 30 jours', score365().join('/')]] : [])), jauge(lus / NBC, 'Chapitres du défi lus'),
    !fin && R.length ? h('section', { cl: 'pile', style: 'gap:10px' }, h('h2', {}, pl(R.length, 'jour') + ' à rattraper'), h('p', { cl: 'doux' }, 'Sans pression : un chapitre de plus quand vous avez le temps.'), h('div', { cl: 'puces' }, [].concat.apply([], R.slice(0, 4).map(function (x) { return programme()[x]; })).filter(function (x) { return !lu365(x); }).slice(0, 4).map(function (x) { return h('a', { href: '#/bible/' + x.replace('.', '/') }, nomC(x)); }))) : null,
    commun365V(),
    h('div', { cl: 'pile', style: 'gap:10px' }, h('a', { cl: 'b second', href: '#/cercle', style: 'text-decoration:none' }, ic('groupe'), S.an.g ? 'Mon groupe de lecture' : 'Lire en groupe'), B([ic('partage'), 'Inviter quelqu’un'], invite365, 'second'), h('a', { cl: 'b second', href: '#/rendezvous', style: 'text-decoration:none' }, 'Noter ce que je retiens'))),
    calendrier365(),
    B('Arrêter le défi', function () { feuille('Arrêter le défi ?', [h('p', {}, 'Le suivi des 365 jours sera effacé' + (S.an.g ? ', et votre prénom retiré du groupe' : '') + '. Vos chapitres lus restent dans la Bible.')], [B('Arrêter', function () { var b = this; b.disabled = true; efface365().then(function () { S.an = {}; cercle = null; totalC = null; garde(); ferme(); rend(); toast('Défi arrêté.'); }, function (e) { b.disabled = false; toast(e.err || 'Cela n’a pas abouti.'); }); }), B('Continuer le défi', ferme, 'second')]); }, 'nu')];
}
