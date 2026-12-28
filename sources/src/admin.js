/* ---------- Contenu ajouté : il arrive du serveur, sans mise à jour de l'application ---------- */
var CLEC = 'quiz-biblique-contenu', BASE = { q: D.q, i: D.i, v: D.v }, contenu = lisContenu(); D.s = {};
function lisContenu() { try { var c = JSON.parse(localStorage.getItem(CLEC)); return c && Array.isArray(c.l) ? c : { v: '0', l: [], d: 0 }; } catch (e) { return { v: '0', l: [], d: 0 }; } }
function applique() {
  D.q = Object.assign({}, BASE.q); D.i = Object.assign({}, BASE.i); D.v = BASE.v.slice(); D.s = {}; D.r = {};
  contenu.l.forEach(function (x) {
    if (x.t === 'p') { if (x.e === 'publie' && x.txt && x.titre && x.nom) D.r[x.id] = x; }
    else if (x.e === 'masque') { delete D.q[x.id]; delete D.i[x.id]; }
    else if (x.e !== 'publie' || defautA(x)) return;
    else if (x.t === 'q') D.q[x.id] = [x.cat, x.niv, x.th, x.txt, x.a].concat(x.x, [x.ref, x.ref, x.v, x.r]);
    else if (x.t === 'd') D.i[x.id] = [x.cat, x.a].concat(x.x, x.ind, [x.ref]);
    else if (x.t === 'v') { if (!D.v.some(function (v) { return v[2] === x.r; })) D.v.push([x.ref, x.v, x.r]); }
    else D.s[x.id] = x;
  });
  Object.keys(D.s).forEach(function (k) { var s = D.s[k] = Object.assign({}, D.s[k]); s.l = s.l.filter(function (id) { return D.q[id] || D.i[id]; }); if (!s.l.length) delete D.s[k]; });
}
function poseContenu(v, l) { contenu = { v: v, l: l, d: Date.now() }; try { localStorage.setItem(CLEC, JSON.stringify(contenu)); } catch (e) {} applique(); }
/* Une demande toutes les trois heures au plus : elle ne contient que le numéro de version déjà reçu. */
function nouveautes(force) {
  if (window.APERCU || !navigator.onLine || (!force && Math.abs(Date.now() - contenu.d) < 108e5)) return Promise.resolve();
  return appelle({ a: 'contenu', v: contenu.v }).then(function (r) { if (r.pareil) poseContenu(contenu.v, contenu.l); else if (r.l && r.v !== undefined) { poseContenu(r.v, r.l); if (/^#\/(jouer|versets|prieres|priere\/.*)?$/.test(location.hash)) rend(true); } }).catch(function () {});
}
function questionnaires(cat) { return Object.keys(D.s).filter(function (k) { return D.s[k].cat === cat; }); }
/* La première fois, l'ordre choisi par l'administrateur ; ensuite, un ordre différent. */
function questionnaire(id) { var s = D.s[id]; if (!s) return; var deja = S.rec['o:' + id]; S.rec['o:' + id] = 1; lance('quest', s.txt, deja ? melange(s.l) : s.l.slice(), { qz: id }); }

/* ---------- Espace administrateur ---------- */
var CLEA = 'quiz-biblique-admin', adm = { code: litSession(), l: null, cherche: '', cat: '', etat: '', n: 40 };
var FAMILLES = { q: ['Questions', 'Nouvelle question', 'question'], d: ['Devinettes à indices', 'Nouvelle devinette', 'devinette'], v: ['Versets à connaître', 'Nouveau verset', 'verset'], s: ['Questionnaires', 'Nouveau questionnaire', 'questionnaire'] }, ETATSA = { publie: 'En ligne', brouillon: 'Brouillon', masque: 'Masqué' };
function litSession() { try { return sessionStorage.getItem(CLEA) || ''; } catch (e) { return ''; } }
function gardeCode(c) { adm.code = c; try { if (c) sessionStorage.setItem(CLEA, c); else sessionStorage.removeItem(CLEA); } catch (e) {} }
function demandeA(o) { return insiste(Object.assign({ a: 'admin', code: adm.code }, o), 2).then(function (r) { if (r.refuse) { gardeCode(''); adm.l = null; } if (r.err) throw r; if (!Array.isArray(r.l)) throw { err: PANNE }; adm.l = r.l; adm.P = r.P || []; adm.R = r.R || []; poseContenu(r.v, r.l.concat(adm.R).filter(function (x) { return x.e === 'publie' || x.e === 'masque'; })); return r; }, function () { throw { err: PANNE }; }); }
function brouillonA(cle, x) { try { if (x === undefined) { var b = JSON.parse(localStorage.getItem(CLEA + '-b')); return b && b.cle === cle ? b.x : null; } if (x) localStorage.setItem(CLEA + '-b', JSON.stringify({ cle: cle, x: x })); else localStorage.removeItem(CLEA + '-b'); } catch (e) {} return null; }
function defautA(x) {
  function vide(t) { return !String(t || '').trim(); }
  if (x.t === 's') return vide(x.txt) ? 'Donnez un titre.' : !x.cat ? 'Choisissez la catégorie.' : !x.l || x.l.length < 3 ? 'Choisissez au moins trois questions.' : x.l.length > 60 ? 'Un questionnaire a 60 questions au plus.' : '';
  if (x.t !== 'v') {
    if (x.cat !== 'E' && x.cat !== 'J') return 'Choisissez la catégorie.';
    if (x.t === 'q' && vide(x.txt)) return 'Écrivez la question.'; if (x.t === 'q' && !THEMES[x.th]) return 'Choisissez le thème.'; if (x.t === 'q' && [1, 2, 3, 4].indexOf(+x.niv) < 0) return 'Choisissez la difficulté.';
    if (vide(x.a)) return 'Écrivez la bonne réponse.'; var ch = [x.a].concat(x.x || []).map(function (t) { return String(t || '').trim().toLowerCase(); });
    if (ch.length !== 4 || ch.some(vide)) return 'Écrivez les trois mauvaises réponses.'; if (ch.some(function (t, i) { return ch.indexOf(t) !== i; })) return 'Les quatre réponses doivent être différentes.';
    if (x.t === 'd' && (!x.ind || x.ind.length !== 4 || x.ind.some(vide))) return 'Écrivez les quatre indices.';
  }
  return !x.r || vide(x.ref) || vide(x.v) ? 'Indiquez une référence biblique valable, par exemple Jean 3:16.' : '';
}
/* « Jean 3:16 », « jean 3.16 » ou « Jean 3:16-18 » : le livre, le chapitre et le premier verset sont vérifiés. */
function lisRef(t) {
  var s = nu(String(t || '').trim()).replace(/\s+/g, ' '), n = NOMS.filter(function (x) { return s.indexOf(nu(x[0])) === 0; })[0], m = n && /^s? ?(\d+) ?[:.,] ?(\d+)(?: ?- ?(\d+))?/.exec(s.slice(nu(n[0]).length)); if (!m) return null;
  var c = +m[1], v = +m[2], f = +m[3] || 0, max = LIVRES[n[1] - 1][3][c - 1]; if (!max || !v || v > max || (f && (f <= v || f > max))) return null;
  return { r: n[1] + '.' + c + '.' + v, ref: ref(n[1] + '.' + c + '.' + v) + (f ? '-' + f : '') };
}
function versetDe(x) { var p = lisRef(x.ref); if (!p) return Promise.resolve(null); return charge(+p.r.split('.')[0]).then(function () { p.v = texte(p.r); return p; }); }
function deBase(t, id) { var b = t === 'q' ? BASE.q[id] : t === 'd' ? BASE.i[id] : null; if (!b) return null; return t === 'q' ? { id: id, t: 'q', e: 'publie', cat: b[0], niv: b[1], th: b[2], txt: b[3], a: b[4], x: b.slice(5, 8), ref: b[9] || b[8], v: b[10] || '', r: b[11] } : { id: id, t: 'd', e: 'publie', cat: b[0], a: b[1], x: b.slice(2, 5), ind: b.slice(5, 9), ref: b[9].split(' ; ')[0] }; }
/* Les éléments d'origine et les ajouts, avec les corrections par-dessus. */
function elements(t) {
  var m = {}, l = []; (adm.l || []).forEach(function (x) { if (x.t === t) m[x.id] = x; });
  if (t === 'v') l = BASE.v.map(function (v) { return { t: 'v', e: 'publie', ref: v[0], v: v[1], r: v[2], fixe: 1 }; });
  else if (t !== 's') l = Object.keys(t === 'q' ? BASE.q : BASE.i).map(function (id) { var x = m[id], b = deBase(t, id); delete m[id]; return !x || x.e === 'supprime' ? b : x.e === 'masque' ? Object.assign(b, { e: 'masque' }) : Object.assign({}, x, { corrige: 1 }); });
  return Object.keys(m).filter(function (id) { return m[id].e !== 'supprime' && /^N/.test(id); }).map(function (id) { return m[id]; }).reverse().concat(l);
}
function trouveE(t, id) { return elements(t).filter(function (x) { return x.id === id; })[0]; }

function ecranAdmin(p) {
  if (!adm.code || /^P-/.test(adm.code)) return connexionA();
  if (!adm.l) { demandeA({ quoi: 'liste' }).then(function () { rend(true); }, function (e) { toast(e.err); if (adm.code) location.hash = '#/reglages'; else rend(); }); return [retour('#/reglages', 'Administration'), h('p', { cl: 'doux' }, 'Ouverture…')]; }
  if (p[1] === 'pasteurs') return pasteursA(p); if (p[1] === 'prieres') return prieresA(p);
  var t = FAMILLES[p[1]] ? p[1] : '', na = attentesA().length;
  if (!t) return [retour('#/reglages', 'Administration'), h('p', {}, 'Ce que vous publiez ici arrive chez tous les joueurs, sans nouvelle version de l’application.'),
    h('div', { cl: 'jeux' }, [['q', 'jouer'], ['d', 'oeil'], ['v', 'coeur'], ['s', 'pile']].map(function (x) { var l = elements(x[0]), b = l.filter(function (y) { return y.e === 'brouillon'; }).length, n = l.filter(function (y) { return y.e === 'publie'; }).length; return jeu(x[1], FAMILLES[x[0]][0], n + ' en ligne' + (b ? ', ' + pl(b, 'brouillon') : ''), '#/admin/' + x[0]); })),
    h('h2', { cl: 'titre2' }, 'Prières des pasteurs'), h('div', { cl: 'jeux' }, jeu('coeur', 'Prières', na ? pl(na, 'prière') + ' à valider.' : adm.R.length ? pl(adm.R.length, 'prière parue', 'prières parues') + '.' : 'Aucune pour le moment.', '#/admin/prieres', na ? String(na) : '', false, !!na), jeu('groupe', 'Pasteurs', adm.P.length ? pl(adm.P.length, 'pasteur invité', 'pasteurs invités') + '.' : 'Invitez un pasteur à écrire des prières.', '#/admin/pasteurs')),
    h('p', { cl: 'doux', style: 'margin-top:24px' }, typo('Tout est aussi dans votre feuille Google, onglets « Contenu », « Pasteurs » et « Prières ». Elle contient les codes personnels : ne la partagez pas.')), B('Se déconnecter', function () { gardeCode(''); adm.l = null; location.hash = '#/reglages'; }, 'nu')];
  if (p[2] === 'plusieurs') return plusieursA(t);
  if (p[2]) return formulaireA(t, p[2]);
  return listeA(t);
}
function connexionA() {
  var pas = location.hash.indexOf('#/pasteur') === 0, c = champG('codeA', pas ? 'Votre code personnel' : 'Code administrateur', { type: 'password', autocomplete: 'current-password', autocapitalize: 'characters', maxlength: 20 }, pas ? 'L’administrateur vous l’a envoyé. Il commence par P-.' : 'C’est le code du modérateur : dans la feuille Google, menu « Quiz biblique », puis « Afficher les liens et le code ».'), err = h('p', { cl: 'alerte', role: 'alert' }), ok = h('button', { cl: 'b', type: 'submit' }, 'Entrer');
  return [retour('#/reglages', pas ? 'Espace pasteur' : 'Administration'), h('form', { cl: 'pile', style: 'gap:20px', onsubmit: function (e) { e.preventDefault(); var v = c.querySelector('input').value.trim(); if (!v) { err.textContent = 'Écrivez le code.'; return; } ok.disabled = true; err.textContent = ''; adm.code = v.toUpperCase(); var estP = /^P-/.test(adm.code); (estP ? demandeP : demandeA)({ quoi: 'liste' }).then(function () { gardeCode(v.toUpperCase()); if (estP !== pas) location.hash = estP ? '#/pasteur' : '#/admin'; else rend(); }, function (x) { gardeCode(''); ok.disabled = false; err.textContent = x.err; }); } }, c, err, ok)];
}
function resumeA(x) { return x.t === 'v' ? x.v : x.t === 's' ? pl(x.l.length, 'question') + (x.a ? '. ' + x.a : '') : x.t === 'd' ? (x.ind || [])[3] || '' : x.txt.replace('______', '…'); }
function listeA(t) {
  var F = FAMILLES[t], tout = elements(t), out = h('div', { 'aria-live': 'polite' }), ch = h('input', { cl: 'champ', type: 'search', placeholder: 'Chercher', 'aria-label': 'Chercher', value: adm.cherche, oninput: function () { adm.cherche = ch.value; adm.n = 40; dessine(); } });
  function dessine() {
    var c = nu(adm.cherche.trim()), l = tout.filter(function (x) { return (!adm.cat || t === 'v' || x.cat === adm.cat) && (!adm.etat || (adm.etat === 'ajouts' ? /^N/.test(x.id || '') || x.corrige : x.e === adm.etat)) && (!c || nu([x.id, x.txt, x.a, x.ref, x.v, (x.ind || []).join(' ')].join(' ')).indexOf(c) >= 0); });
    out.replaceChildren(h('p', { cl: 'doux', style: 'margin:4px 0 10px' }, l.length ? pl(l.length, F[2]) : 'Rien ici pour le moment.')); ajoute(out, l.slice(0, adm.n).map(function (x) {
      return h(x.fixe ? 'div' : 'a', { cl: 'ligneA', href: x.fixe ? null : '#/admin/' + t + '/' + x.id }, h('b', {}, typo(t === 'v' ? x.ref : t === 'q' || t === 's' ? x.txt.replace('______', '…') : x.a || 'Sans réponse')), h('small', {}, typo(t === 'q' ? 'Réponse : ' + (x.a || 'à écrire') : resumeA(x))), h('small', { cl: 'etatA ' + x.e }, (t === 'v' ? '' : x.cat === 'E' ? 'Enfants, ' : 'Jeunes, ') + (x.fixe ? 'D’origine' : ETATSA[x.e] + (x.corrige ? ', corrigé' : ''))));
    })); if (l.length > adm.n) out.append(B('Voir la suite', function () { adm.n += 60; dessine(); }, 'second'));
  }
  function filtre(l, k) { return h('div', { cl: 'seg' }, l.map(function (o) { return h('button', { type: 'button', 'aria-pressed': String(adm[k] === o[0]), clic: function () { adm[k] = o[0]; adm.n = 40; rend(true); } }, o[1]); })); }
  dessine();
  return [retour('#/admin', F[0]), h('div', { cl: 'pile', style: 'gap:12px;margin-bottom:14px' }, h('a', { cl: 'b', href: '#/admin/' + t + '/nouveau' }, F[1]), t === 's' ? null : h('a', { cl: 'b second', href: '#/admin/' + t + '/plusieurs' }, 'En ajouter plusieurs'), ch, t === 'v' ? null : filtre([['', 'Toutes'], ['E', 'Enfants'], ['J', 'Jeunes']], 'cat'), filtre([['', 'Tout'], ['ajouts', 'Mes ajouts'], ['brouillon', 'Brouillons']].concat(t === 'v' || t === 's' ? [] : [['masque', 'Masqués']]), 'etat')), out];
}

function formulaireA(t, id) {
  var neuf = id === 'nouveau', cleB = t + '/' + id, orig = neuf ? null : trouveE(t, id), x = brouillonA(cleB) || (orig ? copie(orig) : { t: t, e: 'brouillon', cat: S.cat || 'J', niv: 2, th: 'Question', txt: '', a: '', x: ['', '', ''], ind: ['', '', '', ''], ref: '', l: [] }), repris = !!brouillonA(cleB), F = FAMILLES[t];
  if (!neuf && !orig) return [retour('#/admin/' + t, F[0]), h('p', {}, 'Cet élément n’existe plus.')];
  x.x = (x.x || []).concat(['', '', '']).slice(0, 3); x.ind = (x.ind || []).concat(['', '', '', '']).slice(0, 4); x.l = x.l || [];
  var err = h('p', { cl: 'alerte', role: 'alert' }), vers = h('div', { 'aria-live': 'polite' }), attente = null, tour = 0;
  function change() { brouillonA(cleB, x); err.textContent = ''; }
  function champ(cid, lib, o, k, long, aide) { var e = h(long ? 'textarea' : 'input', { cl: 'champ', id: cid, rows: long ? 3 : null, maxlength: long ? 600 : 160, autocomplete: 'off', oninput: function () { o[k] = e.value; change(); } }); e.value = o[k] || ''; return h('div', {}, h('label', { cl: 'et', for: cid }, lib), e, aide ? h('p', { cl: 'doux petit', style: 'margin-top:6px' }, typo(aide)) : null); }
  function choix(titre, l, k) { var f = h('fieldset', {}, h('legend', {}, titre), h('div', { cl: 'seg' + (l.length > 4 ? ' trois3' : '') }, l.map(function (o) { return h('button', { type: 'button', 'aria-pressed': String(x[k] === o[0]), clic: function () { x[k] = o[0]; [].forEach.call(f.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', 'false'); }); this.setAttribute('aria-pressed', 'true'); change(); if (k === 'th') blanc.hidden = x.th !== 'Verset'; if (k === 'cat' && t === 's') { x.l = []; rend(true); } } }, typo(o[1])); }))); return f; }
  function verifie() { var n = ++tour; if (!String(x.ref).trim()) { vers.replaceChildren(); return; } versetDe(x).then(function (p) { if (n !== tour) return; if (!p) { x.r = x.v = ''; vers.replaceChildren(h('p', { cl: 'doux', style: 'margin-top:8px' }, 'Référence non reconnue. Exemple : Jean 3:16')); return; } x.r = p.r; x.v = p.v; vers.replaceChildren(h('blockquote', { cl: 'citeG', style: 'margin-top:10px' }, typo(p.v), h('cite', {}, p.ref))); }, function () { if (n === tour) vers.replaceChildren(h('p', { cl: 'alerte', style: 'margin-top:8px' }, selon('Ce livre n’est pas encore sur le téléphone. Vérifiez votre connexion.'))); }); }
  var reference = h('div', {}, h('label', { cl: 'et', for: 'a_ref' }, 'Référence biblique'), (function () { var e = h('input', { cl: 'champ', id: 'a_ref', maxlength: 60, autocomplete: 'off', placeholder: 'Jean 3:16', oninput: function () { x.ref = e.value; change(); clearTimeout(attente); attente = setTimeout(verifie, 350); } }); e.value = x.ref || ''; return e; })(), vers);
  var question = champ('a_txt', 'Question', x, 'txt', true), blanc = h('button', { cl: 'lien2', type: 'button', hidden: x.th !== 'Verset', clic: function () { var e = question.querySelector('textarea'), i = e.selectionStart; e.value = e.value.slice(0, i) + '______' + e.value.slice(e.selectionEnd); x.txt = e.value; change(); e.focus(); } }, 'Insérer les mots à trouver'); question.append(blanc);
  function envoie1(etat, b) {
    clearTimeout(attente); err.textContent = ''; b.disabled = true;
    (t === 's' ? Promise.resolve(null) : versetDe(x)).then(function (p) {
      if (p) { x.r = p.r; x.ref = p.ref; x.v = p.v; } else if (t !== 's') x.r = x.v = '';
      var y = Object.assign({}, x, { e: etat }), d = etat === 'publie' ? defautA(y) : ''; delete y.corrige; delete y.d; if (d) throw { err: d }; if (t === 's' && etat === 'publie') y.l = y.l.filter(function (k) { return trouveE('q', k) || trouveE('d', k); });
      return demandeA({ quoi: 'ecrire', l: [y] });
    }).then(function () { brouillonA(cleB, null); location.hash = '#/admin/' + t; toast(etat === 'publie' ? 'En ligne pour tous les joueurs.' : 'Brouillon enregistré.'); }).catch(function (e) { b.disabled = false; err.textContent = e.err || selon('Ce livre n’est pas encore sur le téléphone. Vérifiez votre connexion.'); err.scrollIntoView({ block: 'center' }); if (!adm.code) rend(); });
  }
  function change1(etat, mot) { demandeA({ quoi: 'ecrire', l: [{ id: x.id, t: t, e: etat, txt: x.txt, a: x.a, cat: x.cat }] }).then(function () { brouillonA(cleB, null); ferme(); location.hash = '#/admin/' + t; toast(mot); }, function (e) { ferme(); toast(e.err); }); }
  var ajoutA = /^N/.test(x.id || ''), autres = [];
  if (!neuf && ajoutA) autres.push(B('Supprimer', function () { feuille('Supprimer cet élément ?', [h('p', {}, 'Il disparaîtra de l’application. Une trace reste dans votre feuille Google.')], [B('Supprimer', function () { change1('supprime', 'Supprimé.'); }), B('Annuler', ferme, 'second')]); }, 'nu'));
  if (!neuf && !ajoutA) autres.push(orig.e === 'masque' ? B('Remettre dans l’application', function () { change1('supprime', 'Remis dans l’application.'); }, 'nu') : B('Retirer de l’application', function () { change1('masque', 'Retiré de l’application.'); }, 'nu'), orig.corrige ? B('Revenir au texte d’origine', function () { change1('supprime', 'Texte d’origine rétabli.'); }, 'nu') : null);
  var corps = t === 'v' ? [reference] : t === 's' ? [champ('a_txt', 'Titre', x, 'txt', false), champ('a_a', 'Description (facultatif)', x, 'a', false), choix('Catégorie', [['E', 'Enfants'], ['J', 'Jeunes et adultes']], 'cat'), choisitA(x, change)] : [
    choix('Catégorie', [['E', 'Enfants'], ['J', 'Jeunes et adultes']], 'cat'), t === 'q' ? choix('Thème', Object.keys(THEMES).map(function (k) { return [k, THEMES[k]]; }), 'th') : null, t === 'q' ? choix('Difficulté', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], 'niv') : null, t === 'q' ? question : null,
    t === 'd' ? x.ind.map(function (y, i) { return champ('a_i' + i, 'Indice ' + (i + 1) + (i ? '' : ', le plus difficile') + (i === 3 ? ', le plus facile' : ''), x.ind, i, false); }) : null,
    champ('a_a', t === 'd' ? 'Qui parle ? La bonne réponse' : 'Bonne réponse', x, 'a', false), x.x.map(function (y, i) { return champ('a_x' + i, 'Mauvaise réponse ' + (i + 1), x.x, i, false); }), reference];
  if (t !== 's') setTimeout(verifie, 0);
  return [retour('#/admin/' + t, neuf ? F[1] : 'Modifier'), repris ? h('p', { cl: 'note', style: 'margin-bottom:18px' }, 'Votre saisie non enregistrée a été retrouvée. ', h('button', { cl: 'lien2', type: 'button', clic: function () { brouillonA(cleB, null); rend(); } }, 'L’effacer')) : null,
    h('div', { cl: 'pile', style: 'gap:22px' }, corps, err, h('div', { cl: 'pile', style: 'gap:10px' }, B(orig && orig.e === 'publie' ? 'Enregistrer et publier' : 'Publier', function () { envoie1('publie', this); }), t === 'v' || (!neuf && !ajoutA) ? null : B('Garder en brouillon', function () { envoie1('brouillon', this); }, 'second'), autres))];
}
/* Choix des questions d'un questionnaire : on cherche, on touche pour ajouter, l'ordre est celui du choix. */
function choisitA(x, change) {
  var tout = elements('q').concat(elements('d')).filter(function (q) { return q.cat === x.cat && q.e === 'publie'; }), m = {}, c = '', choisis = h('ol', { cl: 'joueurs' }), liste = h('div'), n = h('h2', {}), ch = h('input', { cl: 'champ', type: 'search', id: 'a_ch', placeholder: 'Chercher une question à ajouter', 'aria-label': 'Chercher une question à ajouter', oninput: function () { c = nu(ch.value.trim()); dessine(); } });
  tout.forEach(function (q) { m[q.id] = q; }); function mot(q) { return typo(q.t === 'd' ? 'Devinette : ' + q.a : q.txt.replace('______', '…')); }
  function dessine() {
    n.textContent = pl(x.l.length, 'question choisie', 'questions choisies');
    choisis.replaceChildren.apply(choisis, x.l.map(function (id, i) { return h('li', {}, h('b', {}, m[id] ? mot(m[id]) : 'Question retirée'), h('button', { cl: 'rond', type: 'button', 'aria-label': 'Enlever la question ' + (i + 1), clic: function () { x.l.splice(i, 1); change(); dessine(); } }, ic('croix'))); }));
    var l = tout.filter(function (q) { return x.l.indexOf(q.id) < 0 && (!c || nu([q.txt, q.a, q.ref, THEMES[q.th]].join(' ')).indexOf(c) >= 0); });
    liste.replaceChildren.apply(liste, l.slice(0, 12).map(function (q) { return h('button', { cl: 'ligneA', type: 'button', clic: function () { x.l.push(q.id); change(); dessine(); } }, h('b', {}, mot(q)), h('small', {}, typo(q.t === 'd' ? q.ind[3] : 'Réponse : ' + q.a))); }).concat(l.length > 12 ? h('p', { cl: 'doux petit', style: 'margin-top:8px' }, 'Et ' + (l.length - 12) + ' autres : précisez la recherche.') : []));
  }
  dessine(); return h('div', { cl: 'pile', style: 'gap:12px' }, n, choisis, ch, liste);
}
/* Plusieurs éléments à la fois : des lignes copiées depuis un tableau. */
var COLS = { q: ['Catégorie', 'Difficulté', 'Thème', 'Question', 'Bonne réponse', 'Mauvaise 1', 'Mauvaise 2', 'Mauvaise 3', 'Référence'], d: ['Catégorie', 'Bonne réponse', 'Mauvaise 1', 'Mauvaise 2', 'Mauvaise 3', 'Indice 1', 'Indice 2', 'Indice 3', 'Indice 4', 'Référence'], v: ['Référence'] };
function lisLigneA(t, c) {
  c = c.map(function (s) { return s.trim().replace(/^"(.*)"$/, '$1').replace(/""/g, '"'); }); function cat(s) { s = nu(s || '')[0]; return s === 'e' ? 'E' : s === 'j' || s === 'a' ? 'J' : ''; }
  function th(s) { s = nu(s || ''); return Object.keys(THEMES).filter(function (k) { return nu(k) === s || nu(THEMES[k]) === s || nu(k) + 's' === s; })[0] || ''; }
  return t === 'v' ? { t: 'v', ref: c[0] } : t === 'q' ? { t: 'q', cat: cat(c[0]), niv: +c[1] || 0, th: th(c[2]), txt: c[3], a: c[4], x: c.slice(5, 8), ref: c[8] } : { t: 'd', cat: cat(c[0]), a: c[1], x: c.slice(2, 5), ind: c.slice(5, 9), ref: c[9] };
}
function plusieursA(t) {
  var cols = COLS[t], zone = h('textarea', { cl: 'champ', id: 'a_tab', rows: 8, spellcheck: 'false', oninput: function () { bilan.replaceChildren(); } }), bilan = h('div', { 'aria-live': 'polite', cl: 'pile', style: 'gap:12px' });
  function analyse() {
    var l = zone.value.split(/\r?\n/).filter(function (s) { return s.trim(); }).map(function (s) { return s.split(s.indexOf('\t') >= 0 ? '\t' : ';'); }); if (l.length && t !== 'v' && nu(l[0][0].trim()) === nu(cols[0])) l.shift(); if (l.length && t === 'v' && nu(l[0][0].trim()) === 'reference') l.shift();
    if (!l.length) { bilan.replaceChildren(h('p', { cl: 'alerte' }, 'Collez d’abord vos lignes.')); return; } if (l.length > 500) { bilan.replaceChildren(h('p', { cl: 'alerte' }, 'Collez 500 lignes au plus à la fois.')); return; }
    bilan.replaceChildren(h('p', { cl: 'doux' }, 'Vérification…')); var bons = [], faux = [];
    Promise.all(l.map(function (c, i) { var x = lisLigneA(t, c); return versetDe(x).then(function (p) { if (p) Object.assign(x, p); return [i, x, c.length < cols.length ? cols.length + ' colonnes attendues, ' + c.length + ' trouvées.' : defautA(x)]; }); })).then(function (r) {
      r.forEach(function (y) { if (y[2]) faux.push(y); else bons.push(y[1]); });
      function envoie2(etat) { return function () { var b = this, q = bons.map(function (x) { return Object.assign({}, x, { e: etat }); }); bilan.querySelectorAll('button').forEach(function (k) { k.disabled = true; }); b.textContent = 'Envoi…'; (function lot() { if (!q.length) { location.hash = '#/admin/' + t; toast(pl(bons.length, 'élément enregistré', 'éléments enregistrés') + '.'); return; } demandeA({ quoi: 'ecrire', l: q.slice(0, 50) }).then(function () { q.splice(0, 50); lot(); }, function (e) { bilan.replaceChildren(h('p', { cl: 'alerte' }, e.err + (q.length < bons.length ? ' ' + (bons.length - q.length) + ' éléments sont déjà enregistrés.' : ''))); }); })(); }; }
      bilan.replaceChildren(h('p', {}, h('b', {}, pl(bons.length, 'ligne prête', 'lignes prêtes'))), faux.length ? h('div', {}, h('p', { cl: 'alerte' }, pl(faux.length, 'ligne à corriger', 'lignes à corriger')), h('ul', {}, faux.slice(0, 20).map(function (y) { return h('li', {}, 'Ligne ' + (y[0] + 1) + ' : ' + y[2]); }))) : ''); if (bons.length) bilan.append(B('Publier ' + pl(bons.length, 'ligne'), envoie2('publie')), t === 'v' ? '' : B('Garder en brouillon', envoie2('brouillon'), 'second'));
    }, function () { bilan.replaceChildren(h('p', { cl: 'alerte' }, 'Un livre de la Bible n’a pas pu être ouvert. Vérifiez votre connexion.')); });
  }
  return [retour('#/admin/' + t, 'En ajouter plusieurs'), h('div', { cl: 'pile', style: 'gap:18px' }, h('p', {}, 'Dans Google Sheets ou Excel, une ligne par ' + FAMILLES[t][2] + ', avec ces colonnes dans l’ordre. Copiez les lignes, puis collez-les ici.'), h('ol', { cl: 'colsA' }, cols.map(function (c) { return h('li', {}, c); })), t === 'q' ? h('p', { cl: 'doux petit' }, typo('Catégorie : Enfants ou Jeunes. Difficulté : 1 à 4. Thème : ' + Object.keys(THEMES).join(', ') + '. Pour un verset à compléter, écrivez ______ à la place des mots.')) : null, h('div', {}, h('label', { cl: 'et', for: 'a_tab' }, 'Vos lignes'), zone), B('Vérifier', analyse, 'second'), bilan)];
}

/* ---------- Instant de méditation et de prière, après une partie ---------- */
/* Le verset vient de la partie s'il fait partie des versets à connaître ; sinon il est tiré parmi eux. */
function moment(cles) { var l = D.v.filter(function (v) { return cles.indexOf(v[2]) >= 0; }), v = l.length ? l[Math.floor(Math.random() * l.length)] : D.v[Math.floor(Math.random() * D.v.length)]; return { r: v[0], t: v[1], k: v[2], m: MEDITER[Math.floor(Math.random() * MEDITER.length)], p: PRIER2[Math.floor(Math.random() * PRIER2.length)], pr: (function (q) { return q.length ? q[Math.floor(Math.random() * q.length)] : null; })(prieres().slice(0, 30)) }; }
var PRIER2 = ['Remerciez Dieu pour ce que vous venez d’apprendre.', 'Reprenez ce verset et parlez-en à Dieu, avec vos mots.', 'Priez pour une personne qui traverse un moment difficile.', 'Confiez à Dieu ce qui vous inquiète aujourd’hui.', 'Priez pour vos proches, en les nommant un par un.', 'Demandez à Dieu de vous aider à vivre cette parole cette semaine.'];
function pageMoment(x) { return [h('section', { cl: 'momentP' }, h('blockquote', {}, typo('« ' + x.t + ' »'), h('cite', {}, x.r)), h('h2', {}, 'Méditer'), h('p', {}, typo(x.m)), h('h2', {}, 'Prier'), h('p', {}, x.p), x.pr ? h('details', { style: 'margin-top:10px' }, h('summary', {}, typo('Une prière : ' + x.pr.titre)), h('div', {}, textePriere(x.pr), h('p', { cl: 'signeP' }, signeP(x.pr)))) : null)]; }
var recueil = null, finSilence = 0, batR = null;
function recueille(p) { recueil = moment(p.file.map(function (id) { var e = exercice(id); return e && e.cle; }).filter(Boolean)); finSilence = 0; location.hash = '#/recueil'; }
function silenceP(t) { return h('p', { cl: 'silence num', role: 'timer' }, t); }
function minute(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return s ? 'Silence, ' + Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2) : 'Amen'; }
function ecranRecueil() {
  if (!recueil) recueil = moment([]); clearInterval(batR); var tps = silenceP(finSilence ? minute(finSilence - Date.now()) : '');
  if (finSilence > Date.now()) batR = setInterval(function () { if (!tps.isConnected) { clearInterval(batR); return; } tps.textContent = minute(finSilence - Date.now()); if (Date.now() >= finSilence) { clearInterval(batR); son([392, 523]); vibre(40); } }, 250);
  return [retour('#/', 'Un instant avec Dieu'), pageMoment(recueil), finSilence ? tps : null, h('div', { cl: 'pile', style: 'gap:10px;margin-top:26px' }, B('Terminer', function () { var r = rdv(); if (!r.m) coche('m'); if (!r.p) coche('p'); recueil = null; finSilence = 0; location.hash = '#/'; }), finSilence ? null : B('Garder une minute de silence', function () { finSilence = Date.now() + 60000; rend(true); }, 'second'), h('a', { cl: 'lien2', href: '#/bible/' + recueil.k.replace(/\./g, '/') }, 'Lire le chapitre'))];
}
