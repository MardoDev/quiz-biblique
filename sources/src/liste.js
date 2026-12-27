/* ---------- Liste des questions et réponses, pour le modérateur ----------
   Même contenu que les parties en groupe. Fermée à qui joue dans une partie. */
var listeF = { cat: '', t: '', n: 0, mot: '', cache: false }, PASQ = 30;
function joueurG() { return !!salle && salle.r !== 'h'; }
function refuseG(titre) { return [retour('#/groupe', titre), h('p', {}, typo('Vous jouez dans la partie ' + salle.code + '. Les réponses s’ouvriront quand elle sera finie, ou quand vous l’aurez quittée.')), h('div', { style: 'margin-top:18px' }, B('Revenir à la partie', function () { location.hash = '#/salle'; }))]; }
function trieesL() {
  var m = nu(listeF.mot.trim()).split(/\s+/).filter(Boolean), l = [];
  if (listeF.t !== 'I') Object.keys(D.q).forEach(function (id) { var x = D.q[id]; if (x[0] === listeF.cat && (!listeF.t || x[2] === listeF.t) && (!listeF.n || x[1] === listeF.n)) l.push(id); });
  if (listeF.t === 'I' || (!listeF.t && !listeF.n)) Object.keys(D.i).forEach(function (id) { if (D.i[id][0] === listeF.cat) l.push(id); });
  if (m.length) l = l.filter(function (id) { var t = nu(((D.q[id] || D.i[id]).slice(1, 10)).join(' ') + ' ' + id); return m.every(function (x) { return t.indexOf(x) >= 0; }); });
  return l.sort(function (a, b) { return (D.q[a] ? D.q[a][1] : 9) - (D.q[b] ? D.q[b][1] : 9); });
}
function ficheL(id) {
  var e = exercice(id), q = D.q[id], voit = !listeF.cache, bas = h('div');
  function bas1() { bas.replaceChildren(voit ? h('p', { cl: 'juste' }, h('span', { cl: 'vh' }, 'Réponse : '), ic('coche'), ' ' + typo(e.a)) : h('button', { cl: 'lien2', type: 'button', clic: function () { voit = true; bas1(); } }, 'Voir la réponse')); if (voit) bas.append(h('details', {}, h('summary', {}, 'Autres choix et verset'), h('div', {}, h('ul', {}, e.x.map(function (x) { return h('li', {}, typo(x)); })), e.v && e.v[1] ? h('blockquote', { cl: 'citeG' }, typo(e.v[1]), h('cite', {}, e.v[0])) : h('p', { cl: 'doux' }, 'À lire : ' + ((e.v && e.v[0]) || (q ? q[8] : D.i[id][9])))))); }
  bas1();
  return h('li', {}, h('small', { cl: 'doux' }, (q ? (THEMES[q[2]] || q[2]) + ', niveau ' + q[1] : 'Devinette à indices') + (poses[id] ? ', déjà posée' : '')), h('b', {}, typo(e.q)), e.ind ? h('ol', { cl: 'indices' }, e.ind.map(function (x, i) { return h('li', {}, h('b', {}, String(4 - i)), typo(x)); })) : null, bas);
}
function listeQ() {
  listeF.cat = listeF.cat || (salle && salle.G && salle.G.cat) || S.cat || 'J'; var max = PASQ, ids, ul = h('ul', { cl: 'listeQ' }), nb = h('p', { cl: 'doux', role: 'status' }), pied = h('div'), att = 0;
  function suite(de) { ids.slice(de, max).forEach(function (id) { ul.append(ficheL(id)); }); pied.replaceChildren(ids.length > max ? B('Afficher la suite', function () { var d = max; max += PASQ; suite(d); }, 'second') : ''); }
  function refait() { ids = trieesL(); max = PASQ; ul.replaceChildren(); nb.textContent = ids.length ? pl(ids.length, 'question') : 'Aucune question. Essayez un autre mot ou un autre thème.'; suite(0); }
  function menu(lib, k, l) { var s = h('select', { cl: 'champ', id: 'l_' + k, onchange: function () { listeF[k] = k === 'n' ? +s.value : s.value; refait(); } }, l.map(function (o) { return h('option', { value: String(o[0]) }, o[1]); })); s.value = String(listeF[k]); return h('div', {}, h('label', { cl: 'et', for: 'l_' + k }, lib), s); }
  var mot = h('input', { cl: 'champ', id: 'l_mot', type: 'search', value: listeF.mot, autocomplete: 'off', placeholder: 'Mot, personnage ou livre', oninput: function () { listeF.mot = mot.value; clearTimeout(att); att = setTimeout(refait, 250); } });
  var cache = h('button', { cl: 'inter', type: 'button', role: 'switch', 'aria-checked': String(listeF.cache), clic: function () { listeF.cache = !listeF.cache; cache.setAttribute('aria-checked', String(listeF.cache)); refait(); } }, 'Cacher les réponses', h('i'));
  refait();
  return h('div', { cl: 'pile', style: 'gap:16px' }, h('div', { cl: 'filtresL' }, menu('Questions', 'cat', [['E', 'Enfants'], ['J', 'Jeunes et adultes']]), menu('Thème', 't', [['', 'Tous']].concat(Object.keys(THEMES).map(function (k) { return [k, THEMES[k]]; }), [['I', 'Devinettes à indices']])), menu('Niveau', 'n', [[0, 'Tous'], [1, '1'], [2, '2'], [3, '3'], [4, '4']])), h('div', {}, h('label', { cl: 'et', for: 'l_mot' }, 'Chercher'), mot), cache, nb, ul, pied);
}
function ecranQuestions() { return joueurG() ? refuseG('Questions et réponses') : [retour('#/groupe', 'Questions et réponses'), listeQ()]; }
/* Pendant la partie : par-dessus l'écran du modérateur, sans l'arrêter. */
function feuilleL() { if (salle && salle.G) listeF.cat = salle.G.cat || listeF.cat; feuille('Questions et réponses', [h('div', { cl: 'listeF' }, listeQ())], [B('Revenir à la partie', ferme)]); }
