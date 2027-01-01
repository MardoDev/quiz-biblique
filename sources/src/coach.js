/* ---------- Lacunes : ce que les dernières réponses montrent, et l'entraînement qui convient ---------- */
var NOMS = LIVRES.map(function (x, i) { return [i === 18 ? 'Psaume' : x[0], i + 1]; }).sort(function (a, b) { return b[0].length - a[0].length; });
function lieu(ex) { if (ex.cle) return cle(ex.cle); var r = ex.v && ex.v[0] || '', n = NOMS.filter(function (x) { return r.indexOf(x[0]) === 0; })[0], m = n && /^s? (\d+)/.exec(r.slice(n[0].length)); if (!n) return null; var c = m ? +m[1] : 1; return LIVRES[n[1] - 1][3][c - 1] ? [n[1], c] : [n[1], 1]; }
function trace(ex, juste) {
  var p = lieu(ex), a = ['t:' + ex.t]; if (p) a.push('l:' + p[0]);
  a.forEach(function (k) { S.lac[k] = ((S.lac[k] || '') + (juste ? '1' : '0')).slice(-12); });
  if (p) { var c = p[0] + '.' + p[1]; if (!juste) S.lire[c] = (S.lire[c] || 0) + 1; }
}
function taux(k) { var s = S.lac[k] || ''; return s ? (s.split('1').length - 1) / s.length : 1; }
function nomAxe(k) { return k[0] === 't' ? THEMES[k.slice(2)] : LIVRES[k.slice(2) - 1][0]; }
/* Un point faible : au moins quatre réponses récentes, moins de 70 % de réussite. */
function lacunes() { return Object.keys(S.lac).filter(function (k) { return S.lac[k].length >= 4 && taux(k) < .7 && (k[0] !== 't' || THEMES[k.slice(2)]); }).sort(function (a, b) { return taux(a) - taux(b); }); }
function aLire(l) { return Object.keys(S.lire).filter(function (c) { return !l || c.split('.')[0] === String(l); }).sort(function (a, b) { return S.lire[b] - S.lire[a]; }); }
function estLivre(id, l) { var e = exercice(id), p = e && lieu(e); return !!p && p[0] === l; }
function entraine(k) {
  var th = k[0] === 't', v = k.slice(2), rates = Object.keys(S.revue).filter(function (id) { var e = exercice(id); return e && e.k !== 'paires' && (th ? e.t === v : estLivre(id, +v)); }), base;
  function pars(ids) { lance('entr', 'Entraînement : ' + nomAxe(k), ids.slice(0, 10), { axe: k, avant: taux(k) }); }
  if (th) {
    base = v === 'Devinette' ? questions(function (q) { return q[2] === v; }).concat(Object.keys(D.i).filter(function (x) { return D.i[x][0] === S.cat; })) : questions(function (q) { return q[2] === v; });
    rates = melange(rates).slice(0, 5);
    // Du plus simple au plus difficile, pour reprendre confiance.
    pars(rates.concat(pioche(base.filter(function (x) { return rates.indexOf(x) < 0; }), 10 - rates.length).sort(function (a, b) { return (D.q[a] ? D.q[a][1] : 3) - (D.q[b] ? D.q[b][1] : 3); }))); return;
  }
  charge(+v).then(function () {
    rates = Object.keys(S.revue).filter(function (id) { return estLivre(id, +v); }); rates = melange(rates).slice(0, 4);
    base = pioche(questions(function (q) { return true; }).filter(function (id) { return rates.indexOf(id) < 0 && estLivre(id, +v); }), 3);
    var ch = aLire(v).map(function (c) { return +c.split('.')[1]; }).slice(0, 3), ids = rates.concat(base); if (!ch.length) ch = [1 + Math.floor(Math.random() * LIVRES[v - 1][3].length)];
    for (var i = 0; i < 120 && ids.length < 10; i++) { var c = ch[i % ch.length], g = 'TFTS'[i % 4] + v + '.' + c + '.' + (1 + Math.floor(Math.random() * long(+v, c))); if (ids.every(function (x) { return x.slice(1) !== g.slice(1); }) && genere(g)) ids.push(g); }
    pars(ids);
  }, horsligne);
}
function pourcent(x) { return Math.round(x * 100) + '\u00a0%'; }
function ecranCoach() {
  var l = lacunes(), lire = aLire().slice(0, 5), n = Object.keys(S.lac).filter(function (k) { return k[0] === 't'; }).reduce(function (a, k) { return a + S.lac[k].length; }, 0), forts = Object.keys(S.lac).filter(function (k) { return S.lac[k].length >= 6 && taux(k) >= .85; }).sort(function (a, b) { return taux(b) - taux(a); }).slice(0, 4), r = dues().length;
  return [retour('#/jouer', 'S’améliorer'), h('p', {}, n < 8 ? 'Jouez une ou deux parties : l’application repérera ce qui vous manque et préparera vos entraînements.' : l.length ? 'Voici ce que vos dernières réponses montrent, du plus fragile au plus solide.' : 'Aucun point faible dans vos dernières réponses. Continuez à découvrir de nouveaux passages.'),
    r ? h('div', { cl: 'jeux' }, jeu('refaire', 'Revoir mes erreurs', 'Les questions manquées ou expirées, au bon moment pour les retenir.', JEUX.revue, String(r))) : null,
    l.length ? [h('h2', { cl: 'titre2' }, 'À travailler'), h('div', { cl: 'jeux' }, l.slice(0, 6).map(function (k) { return jeu('cible', nomAxe(k), S.lac[k].split('1').length - 1 + ' bonnes réponses sur les ' + S.lac[k].length + ' dernières. Entraînement de 10 questions.', function () { entraine(k); }, pourcent(taux(k))); }))] : null,
    lire.length ? [h('h2', { cl: 'titre2' }, 'À relire dans la Bible'), h('p', { cl: 'doux' }, 'Les chapitres où se trouvent vos réponses manquées.'), h('div', { cl: 'jeux' }, lire.map(function (c) { var p = c.split('.'); return jeu('livre', nomLivre(+p[0]) + ' ' + p[1], pl(S.lire[c], 'réponse manquée', 'réponses manquées'), '#/bible/' + p.join('/')); }))] : null,
    forts.length ? [h('h2', { cl: 'titre2', style: 'margin-bottom:14px' }, 'Vos points forts'), h('div', { cl: 'pile' }, forts.map(function (k) { return h('div', { cl: 'barre' }, h('span', {}, typo(nomAxe(k))), h('span', { cl: 'num' }, pourcent(taux(k))), jauge(taux(k), nomAxe(k))); }))] : null];
}
/* À la fin d'une partie : une seule proposition, la plus utile. */
function conseil(p) {
  if (p.mode === 'entr') { var a = p.avant, b = taux(p.axe); return h('div', { cl: 'bloc pile', style: 'gap:10px' }, h('h2', {}, nomAxe(p.axe) + ' : ' + pourcent(a) + ' puis ' + pourcent(b)), h('p', { cl: 'doux' }, b > a ? 'Vous progressez. ' + (b < .7 ? 'Encore un entraînement et ce point sera solide.' : 'Ce n’est plus un point faible.') : 'Relisez les passages, puis recommencez demain : la mémoire a besoin de temps.'), passage(p)); }
  if (!p.rates.length) return null;
  var l = lacunes().filter(function (k) { return p.rates.some(function (id) { var e = exercice(id), x = e && lieu(e); return e && ('t:' + e.t === k || (x && 'l:' + x[0] === k)); }); })[0];
  return h('div', { cl: 'bloc pile', style: 'gap:12px' }, h('h2', {}, 'Pour progresser'), l ? h('p', {}, 'Point à travailler : ' + typo(nomAxe(l)) + ', ' + pourcent(taux(l)) + ' de réussite récemment.') : null, l ? B([ic('cible'), 'M’entraîner maintenant'], function () { entraine(l); }, 'second') : null, passage(p));
}
function passage(p) { var v = {}; p.rates.forEach(function (id) { var e = exercice(id), x = e && lieu(e); if (x) v[x[0] + '/' + x[1]] = nomLivre(x[0]) + ' ' + x[1]; }); var k = Object.keys(v).slice(0, 3); return k.length ? h('div', { cl: 'puces' }, h('span', { cl: 'doux' }, 'À relire :'), k.map(function (c) { return h('a', { href: '#/bible/' + c }, v[c]); })) : null; }

/* ---------- Rendez-vous du jour : lire, méditer, prier ---------- */
function suiteDe(l, a, b) { var r = []; for (var c = a || 1; c <= (b || LIVRES[l - 1][3].length); c++) r.push(l + '.' + c); return r; }
function entiers(a, b) { var r = []; for (var l = a; l <= b; l++) r = r.concat(suiteDe(l)); return r; }
var PLANS = [
  ['jean', 'L’évangile de Jean', 'Pour commencer : 21 jours avec Jésus.', 1, function () { return suiteDe(43); }],
  ['evang', 'Les quatre Évangiles', '45 jours, deux chapitres par jour.', 2, function () { return entiers(40, 43); }],
  ['psaumes', 'Psaumes et Proverbes', 'La prière et la sagesse, deux chapitres par jour.', 2, function () { return entiers(19, 20); }],
  ['nt', 'Le Nouveau Testament', '87 jours, trois chapitres par jour.', 3, function () { return entiers(40, 66); }],
  ['tout', 'Toute la Bible en un an', 'Trois ou quatre chapitres par jour, dans l’ordre des livres.', 1189 / 365, function () { return entiers(1, 66); }]
];
var MEDITER = ['Que montre ce verset du caractère de Dieu ?', 'Quel mot retient votre attention, et pourquoi ?', 'Y a-t-il ici une promesse, un ordre ou un exemple ?', 'Qu’est-ce que ce verset change à votre journée ?', 'À qui aimeriez-vous dire cette parole aujourd’hui ?', 'Qu’est-ce qui est difficile à croire ou à vivre dans ce verset ?', 'Comment le redire avec vos propres mots ?'];
var PRIER = ['Dites merci pour trois choses précises reçues depuis hier.', 'Reprenez le verset du jour et parlez-en à Dieu, avec vos mots.', 'Priez pour une personne qui traverse un moment difficile.', 'Restez une minute en silence, sans rien demander.', 'Confiez à Dieu ce qui vous inquiète aujourd’hui.', 'Demandez pardon, puis la force de réparer ce qui peut l’être.', 'Priez pour votre famille, votre Église et votre ville.', 'Demandez à mieux comprendre ce que vous avez lu.'];
function plan() { return PLANS.filter(function (p) { return p[0] === S.plan.id; })[0] || null; }
/* La portion du jour reste la même toute la journée ; un jour manqué ne crée pas de retard. */
function portion() {
  var p = plan(); if (!p) return []; if (S.plan.jour !== jour()) { var l = p[4]().filter(function (c) { return (S.plan.faits || '').indexOf(' ' + c + ' ') < 0; }), n = Math.ceil(p[3]); if (p[0] === 'tout' && auj() % 4) n = Math.floor(p[3]); S.plan.jour = jour(); S.plan.l = l.slice(0, n); garde(); } return S.plan.l || [];
}
function luAujourdhui(c) { return (S.plan.faits || '').indexOf(' ' + c + ' ') >= 0; }
function marquePlan(c) { if (S.plan.id && !luAujourdhui(c)) S.plan.faits = (S.plan.faits || ' ') + c + ' '; }
function rdv() { var o = S.rdv[jour()] || '', p = portion(); var e = lecture365(); return { l: p.length ? p.every(luAujourdhui) : e ? jourLu(rang365()) : o.indexOf('l') >= 0, m: o.indexOf('m') >= 0, p: o.indexOf('p') >= 0 }; }
function coche(x) { var o = S.rdv[jour()] || ''; if (o.indexOf(x) < 0) S.rdv[jour()] = o + x; else S.rdv[jour()] = o.replace(x, ''); garde(); }
function rendezvous() {
  var r = rdv(), n = r.l + r.m + r.p, p = portion();
  return h('a', { cl: 'rdv', href: '#/rendezvous' }, h('b', {}, n === 3 ? 'Rendez-vous du jour, accompli' : 'Rendez-vous du jour'), h('small', {}, p.length && !r.l ? 'À lire : ' + p.map(function (c) { return ref(c + '.1').slice(0, -2); }).join(', ') : versetDuJour()[0]), h('span', { cl: 'trois' }, [['Lire', r.l], ['Méditer', r.m], ['Prier', r.p]].map(function (x) { return h('span', { cl: x[1] ? 'oui' : '' }, ic(x[1] ? 'coche' : 'rond'), x[0], x[1] ? h('span', { cl: 'vh' }, ', fait') : null); })));
}
function ecranRendezvous() {
  var r = rdv(), v = versetDuJour(), p = plan(), l = portion(), t = p ? p[4]() : [], faits = t.filter(luAujourdhui).length, note1 = S.notes[jour()] || '', zone = h('textarea', { cl: 'champ', id: 'nt', rows: 4, maxlength: 1500, oninput: function () { var x = zone.value.trim(); if (x) S.notes[jour()] = x; else delete S.notes[jour()]; garde(); } }); zone.value = note1;
  function fait(x, a, b) { return B(r[x] ? [ic('coche'), b] : a, function () { coche(x); rend(true); }, 'second', { 'aria-pressed': String(r[x]) }); }
  return [retour('#/', 'Rendez-vous du jour'), h('p', { cl: 'doux' }, 'Quelques minutes avec la Bible, à votre rythme. Rien n’est compté en points ici.'),
    h('ol', { cl: 'temps3' },
      h('li', {}, h('h2', {}, 'Lire'), p ? [h('p', {}, p[1] + ', ' + faits + ' chapitres sur ' + t.length + '.'), jauge(faits / t.length, p[1]), l.length ? h('div', { cl: 'pile', style: 'gap:10px' }, l.map(function (c) { var k = c.split('.'), f = luAujourdhui(c); return h('a', { cl: 'b' + (f ? ' second' : ''), href: '#/bible/' + k.join('/') }, f ? ic('coche') : null, nomLivre(+k[0]) + ' ' + k[1]); })) : h('p', { cl: 'note' }, 'Plan terminé. Choisissez-en un autre pour continuer.')] : lecture365() ? [h('p', {}, 'La Bible en 365 jours, jour ' + (rang365() + 1) + '.'), h('div', { cl: 'pile', style: 'gap:10px' }, lecture365().map(lien365)), h('a', { cl: 'lien2', href: '#/defi365' }, 'Voir le défi')] : [h('p', {}, 'Choisissez un plan de lecture, ou lisez le chapitre du verset du jour.'), h('a', { cl: 'b', href: '#/bible/' + v[2].replace(/\./g, '/') }, 'Lire ' + v[0].replace(/:\d+$/, '')), fait('l', 'J’ai lu', 'Lecture faite')], h('a', { cl: 'lien2', href: '#/plans' }, p ? 'Changer de plan' : 'Voir les plans de lecture')),
      h('li', {}, h('h2', {}, 'Méditer'), h('blockquote', { cl: 'cite' }, typo(v[1]), h('cite', {}, v[0])), h('p', { style: 'font-weight:600' }, typo(MEDITER[auj() % MEDITER.length])), h('label', { cl: 'et', for: 'nt' }, 'Mes notes, que vous seul pouvez lire'), zone, fait('m', 'J’ai médité', 'Méditation faite'), B([ic('copier'), 'Copier ce verset'], function () { return copieV(v[0], v[1]); }, 'nu'), B([ic('image'), 'Partager ce verset'], function () { carte(v[2], v[0], v[1]); }, 'nu')),
      h('li', {}, h('h2', {}, 'Prier'), h('p', {}, PRIER[auj() % PRIER.length]), priereDuJour() ? h('div', { cl: 'jeux', style: 'margin:0' }, ligneP(priereDuJour())) : null, fait('p', 'J’ai prié', 'Temps de prière pris'))),
    Object.keys(S.notes).length ? h('a', { cl: 'lien2', href: '#/carnet' }, 'Relire mon carnet, ' + pl(Object.keys(S.notes).length, 'note')) : null];
}
function ecranPlans() {
  return [retour('#/rendezvous', 'Plans de lecture'), h('p', { cl: 'doux' }, 'Un jour manqué ne crée pas de retard : vous reprenez où vous étiez.'), h('div', { cl: 'jeux', style: 'margin-bottom:12px' }, jeu('calendrier', 'La Bible en 365 jours', 'Le défi, avec un programme par jour, un quiz et des groupes.', '#/defi365', S.an.d ? 'En cours' : '', false, !!S.an.d)), h('div', { cl: 'jeux' }, PLANS.map(function (p) { var a = S.plan.id === p[0], t = p[4](), f = t.filter(function (c) { return S.lus[c]; }).length; return jeu('livre', p[1], p[2], function () { S.plan = { id: p[0], faits: a ? S.plan.faits : ' ' + t.filter(function (c) { return S.lus[c]; }).join(' ') + ' ' }; garde(); location.hash = '#/rendezvous'; }, a ? 'En cours' : f ? pourcent(f / t.length) : '', false, a); })), S.plan.id ? B('Arrêter le plan', function () { S.plan = {}; garde(); location.hash = '#/rendezvous'; }, 'nu') : null];
}
function ecranCarnet() { return [retour('#/rendezvous', 'Mon carnet'), Object.keys(S.notes).sort().reverse().map(function (d) { return h('article', { cl: 'vers' }, h('b', {}, new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })), h('p', { style: 'white-space:pre-wrap' }, S.notes[d])); })]; }
