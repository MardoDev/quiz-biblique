/* ---------- Défi 365 : compteur commun, groupes de lecture, quiz du jour ----------
   S.an.id est tiré au hasard : il ne dit rien de la personne. Sans groupe, aucun prénom n'est envoyé. */
var cercle = null, totalC = null, attenteC = null, enCoursC = null;
function demandeC(o) { var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, 25000); return fetch(COMPTE, { method: 'POST', body: JSON.stringify(Object.assign({ a: 'defi' }, o)), signal: c ? c.signal : undefined }).then(function (r) { return r.json(); }).catch(function () { throw { err: 'Pas de réponse. Vérifiez Internet, puis réessayez.' }; }).then(function (r) { clearTimeout(t); if (/4 chiffres/.test(r.err)) throw { err: 'Les groupes de lecture seront bientôt disponibles.', vieux: true }; if (r.err) throw r; if (r.t) totalC = r.t; return r; }); }
function etat365(quoi, plus) {
  if (!S.an.id) { S.an.id = [].map.call(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); garde(); }
  return demandeC(Object.assign({ quoi: quoi, id: S.an.id, d: S.an.d, n: Math.min(NBC, total365()), j: programme().filter(function (x, i) { return jourLu(i); }).length }, plus || {})).then(function (r) { if (quoi !== 'efface') { cercle = r.g; S.an.g = r.g ? r.g.code : ''; garde(); } return r; });
}
function partage365() { return !window.APERCU && !!COMPTE && (S.regl.commun || !!S.an.g); }
function annonce365(ms) { if (!S.an.d || !partage365() || attenteC) return; attenteC = setTimeout(function () { attenteC = null; if (!S.an.d || !navigator.onLine) return; etat365('maj').then(ditC, function () {}); }, ms || 1500); }
function ditC() { var e = document.getElementById('communC'); if (e) e.replaceWith(commun365V()); }
function commun365V() {
  var t = totalC;
  if (!t && !enCoursC && partage365() && navigator.onLine) enCoursC = (S.an.d ? etat365('maj') : demandeC({ quoi: 'total' })).then(function () { enCoursC = null; ditC(); }, function () { setTimeout(function () { enCoursC = null; }, 60000); });
  return h('div', { id: 'communC', cl: 'pile', style: 'gap:10px' }, t && t.p ? h('p', { cl: 'note' }, pl(t.p, 'personne participe', 'personnes participent') + ' au défi. Ensemble : ' + pl(t.c, 'chapitre lu', 'chapitres lus').replace(/^\d+/, milliers(t.c)) + '.') : null);
}
function efface365() { return S.an.id ? etat365('efface').catch(function (e) { if (!e.vieux) throw e; }) : Promise.resolve(); }
/* ---------- Groupe de lecture ---------- */
function ecranCercle(p) {
  var tete = retour('#/defi365', 'Groupe de lecture'), err = h('p', { cl: 'alerte', role: 'alert' }), recu = netCode(p[1]).slice(0, 6);
  if (!S.an.d) return [tete, h('p', {}, recu ? 'On vous invite à lire toute la Bible en groupe. Commencez d’abord le défi, puis vous entrerez dans le groupe.' : 'Commencez d’abord le défi, puis revenez ici.'), h('div', { cl: 'pile', style: 'margin-top:18px;gap:10px' }, B('Commencer aujourd’hui', function () { commence365(auj()); }), B(commun365() > auj() ? 'Commencer le ' + date365(commun365()) : 'Rejoindre le programme commun', function () { commence365(commun365()); }, 'second'))];
  function va(b, f) { b.disabled = true; err.textContent = ''; return f().then(function () { if (location.hash !== '#/cercle') history.replaceState(null, '', '#/cercle'); rend(true); }, function (e) { b.disabled = false; err.textContent = e.err || 'Cela n’a pas abouti.'; }); }
  if (S.an.g) {
    var boite = h('div', { cl: 'pile', style: 'gap:22px' }, h('p', { cl: 'doux' }, 'Chargement du groupe…'));
    var dessine = function () {
      var g = cercle; if (!g) { rend(true); return; }
      var inviteG = B([ic('partage'), 'Inviter dans le groupe'], function () { adulte(function () { partage('Lisons la Bible ensemble en 365 jours, dans le groupe « ' + g.nom + ' ». Code du groupe : ' + g.code, SITE + '#/cercle/' + g.code); }); });
      var actu = B([ic('refaire'), 'Actualiser'], function () { return va(actu, function () { return etat365('maj'); }); }, 'second');
      boite.replaceChildren(h('div', {}, h('h2', {}, typo(g.nom)), h('p', { cl: 'doux' }, pl(g.l.length, 'membre') + '. Code du groupe : ', h('b', {}, g.code))),
        h('ul', { cl: 'membres' }, g.l.sort(function (a, b) { return b.n - a.n || a.nom.localeCompare(b.nom); }).map(function (m) { return h('li', {}, h('div', { cl: 'barre' }, h('span', {}, m.nom + (m.moi ? ' (vous)' : '')), h('span', { cl: 'num' }, pl(m.j, 'jour') + ', ' + pl(m.n, 'chapitre')), jauge(m.n / NBC, 'Avancée de ' + m.nom)), g.chef && !m.moi ? h('button', { cl: 'lien2', type: 'button', clic: function () { feuille('Retirer ' + m.nom + ' du groupe ?', [h('p', {}, 'Cette personne garde sa progression. Elle peut revenir avec le code.')], [B('Retirer', function () { var b = this; b.disabled = true; etat365('retirer', { r: m.r }).then(function () { ferme(); dessine(); toast('Membre retiré.'); }, function (e) { b.disabled = false; toast(e.err || 'Cela n’a pas abouti.'); }); }), B('Annuler', ferme, 'second')]); } }, 'Retirer') : null); })),
        err, h('div', { cl: 'pile', style: 'gap:10px' }, inviteG, actu),
        B('Quitter le groupe', function () { feuille('Quitter le groupe ?', [h('p', {}, 'Votre prénom sera effacé du groupe. Votre lecture continue.')], [B('Quitter', function () { var b = this; b.disabled = true; etat365('quitter').then(function () { ferme(); rend(); toast('Vous avez quitté le groupe.'); }, function (e) { b.disabled = false; toast(e.err || 'Cela n’a pas abouti.'); }); }), B('Annuler', ferme, 'second')]); }, 'nu'));
    };
    if (cercle) dessine(); else etat365('maj').then(function () { if (boite.isConnected) dessine(); }, function (e) { boite.replaceChildren(h('p', { cl: 'alerte', role: 'alert' }, e.err), B('Réessayer', function () { rend(true); }, 'second')); });
    return [tete, boite, recu && recu !== S.an.g ? h('p', { cl: 'doux', style: 'margin-top:20px' }, 'Pour entrer dans un autre groupe, quittez d’abord celui-ci.') : null];
  }
  var nomE = h('input', { cl: 'champ', id: 'nomC', value: S.nom, maxlength: 20, autocomplete: 'given-name' }), code = h('input', { cl: 'champ', id: 'codeC', value: recu, maxlength: 7, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABC234' }), titre = h('input', { cl: 'champ', id: 'titreC', maxlength: 40, autocomplete: 'off', placeholder: 'Exemple : Jeunes de l’église' });
  function prenom() { var n = nomE.value.trim(); if (!n) { err.textContent = 'Écrivez votre prénom.'; nomE.focus(); } return n; }
  var ok1 = B('Entrer dans le groupe', function () { var n = prenom(), c = netCode(code.value); if (!n) return; if (c.length !== 6) { err.textContent = 'Le code du groupe a 6 caractères.'; code.focus(); return; } adulte(function () { va(ok1, function () { return etat365('entrer', { nom: n, code: c }); }); }, 'Le prénom sera visible des membres du groupe. Un adulte doit répondre pour continuer.'); }, recu ? '' : 'second');
  var ok2 = B('Créer le groupe', function () { var n = prenom(), t = titre.value.trim(); if (!n) return; if (!t) { err.textContent = 'Donnez un nom au groupe.'; titre.focus(); return; } adulte(function () { va(ok2, function () { return etat365('creer', { nom: n, titre: t }); }); }, 'Le prénom sera visible des membres du groupe. Un adulte doit répondre pour continuer.'); }, recu ? 'second' : '');
  var A = h('section', { cl: 'pile', style: 'gap:12px' }, h('h2', {}, 'J’ai un code'), h('div', {}, h('label', { cl: 'et', for: 'codeC' }, 'Code du groupe'), code), ok1), C = h('section', { cl: 'pile', style: 'gap:12px' }, h('h2', {}, 'Créer un groupe'), h('div', {}, h('label', { cl: 'et', for: 'titreC' }, 'Nom du groupe'), titre), ok2);
  return [tete, h('div', { cl: 'pile', style: 'gap:26px' }, h('p', {}, 'Lisez ensemble, en famille, entre amis ou avec votre église. Chacun voit l’avancée du groupe.'), h('div', {}, h('label', { cl: 'et', for: 'nomC' }, 'Votre prénom dans le groupe'), nomE), err, recu ? [A, C] : [C, A], h('p', { cl: 'doux petit' }, 'Votre prénom et votre avancée seront visibles des membres du groupe, et gardés chez Google. Vos notes restent privées. Un groupe compte 60 personnes au plus.'))];
}
/* ---------- Quiz du jour : cinq questions tirées des chapitres lus ---------- */
function quiz365(i) {
  var l = programme()[i]; return chargeTous(l.map(function (c) { return +c.split('.')[0]; })).then(function () {
    var ids = [], pris = {}, G = ['T', 'S', 'F', 'T', 'M'], V = l.map(function (c) { var k = c.split('.'); return melange(TEXTES[k[0]][k[1] - 1].map(function (t, x) { return c + '.' + (x + 1); })).filter(function (x) { var t = texte(x); return t.length > 40 && t.length < 260 && !(S.cat === 'E' && CRU.test(nu(t))); }); });
    for (var t = 0; t < 40 && ids.length < 5; t++) { var g = t < 10 ? G[ids.length] : 'T', v = V[t % V.length]; for (var j = 0; j < v.length; j++) { var n = texte(v[j]).split(' ').length; if (pris[v[j]] || (g === 'M' && (n < 6 || n > 22)) || !genere(g + v[j])) continue; pris[v[j]] = 1; ids.push(g + v[j]); break; } }
    if (!ids.length) { toast('Ce passage ne permet pas de quiz. Essayez un autre jour.'); return; }
    lance('jour365', 'Quiz du jour ' + (i + 1), ids, { n365: i });
  }, horsligne);
}
function score365() { var m = S.an.q || {}, a = rang365(), l = Object.keys(m).filter(function (k) { return a - k >= 0 && a - k < 30; }); return l.length ? [l.reduce(function (n, k) { return n + +m[k].split('/')[0]; }, 0), l.reduce(function (n, k) { return n + +m[k].split('/')[1]; }, 0)] : null; }
