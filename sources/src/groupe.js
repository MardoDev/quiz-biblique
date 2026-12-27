/* ---------- Jeu en groupe : celui qui crée la partie la modère, les autres entrent avec le code et le mot de passe ---------- */
/* Le téléphone du modérateur choisit les questions et applique les règles ; le serveur ne fait que transmettre. */
var CLES = 'quiz-biblique-salle', salle = lisSalle(), vg = null, recu = null, repG = {}, decal = null, trajet = 1e9, choisi = null, erreursG = 0, occupeG = false, signeG = '', minG = null, enCoursG = false, batG = null, depuis = 0, trouveA = 0, quoiG = '', veille = null;
function lisSalle() { try { return JSON.parse(localStorage.getItem(CLES)); } catch (e) { return null; } }
function gardeSalle() { try { if (salle) localStorage.setItem(CLES, JSON.stringify(salle)); else localStorage.removeItem(CLES); } catch (e) {} }
function secretG() { var a = new Uint8Array(20); crypto.getRandomValues(a); return [].map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
function heure() { return Date.now() + (decal || 0); }
function appelle(o) {
  var t0 = Date.now(), c = window.AbortController ? new AbortController() : null, m = setTimeout(function () { if (c) c.abort(); }, 15000);
  return fetch(COMPTE, { method: 'POST', body: JSON.stringify(o), signal: c ? c.signal : undefined }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (r) {
    clearTimeout(m); var t1 = Date.now();
    // L'horloge du serveur fait foi : on retient la mesure faite avec le moins d'attente.
    if (r.now) { if (decal === null || t1 - t0 < trajet) { trajet = t1 - t0; decal = r.now - (t0 + t1) / 2; } else trajet += 20; }
    return r;
  }, function (e) { clearTimeout(m); throw e; });
}
/* Le serveur peut être occupé quand tout le monde entre en même temps : on réessaie. */
function insiste(o, n) { return appelle(o).then(function (r) { if (r.occupe && n > 0) return pause(600 + Math.random() * 1200).then(function () { return insiste(o, n - 1); }); return r; }, function (e) { if (n > 0) return pause(900).then(function () { return insiste(o, n - 1); }); throw e; }); }
function pause(ms) { return new Promise(function (f) { setTimeout(f, ms); }); }
var PANNE = 'Le serveur ne répond pas. Vérifiez votre connexion, puis réessayez.';

/* ---------- Questions du modérateur : jamais posées d'abord, puis les plus anciennes ---------- */
var poses = (function () { try { return JSON.parse(localStorage.getItem(CLES + '-poses')) || {}; } catch (e) { return {}; } })();
function tire(cat, niv, type, exclus) {
  var ids = niv === 'F' ? Object.keys(D.i) : Object.keys(D.q).filter(function (k) { return D.q[k][0] === cat; }), min = 1e15, l = [];
  ids.forEach(function (k) {
    if (exclus && exclus.indexOf(k) >= 0) return;
    var c = (poses[k] || 0) * 1000 + (niv === 'F' ? (D.i[k][0] === cat ? 0 : 500) : Math.abs(D.q[k][1] - niv) * 100 + (D.q[k][2] === type ? 1 : 0));
    if (c < min) { min = c; l = []; } if (c === min) l.push(k);
  });
  if (!l.length) return null;
  return prepare(l[Math.floor(Math.random() * l.length)]);
}
function prepare(id) {
  var e = exercice(id), ch = melange([e.a].concat(e.x));
  poses[id] = Math.floor(Date.now() / 1000); try { localStorage.setItem(CLES + '-poses', JSON.stringify(poses)); } catch (x) {}
  return { id: id, type: e.t, n: D.i[id] ? 'F' : D.q[id][1], q: e.q, choix: ch, b: ch.indexOf(e.a), r: e.v[0], v: e.v[1] || '', k: e.cle || '', ind: e.ind || null };
}

/* ---------- Entrée ---------- */
function gere(f, t) { adulte(f, t || 'Dans une partie en groupe, le prénom choisi est visible des autres joueurs. Un adulte doit répondre pour continuer.'); }
function champG(id, lib, p, aide) { return h('div', {}, h('label', { cl: 'et', for: id }, lib), h('input', Object.assign({ cl: 'champ', id: id }, p)), aide ? h('p', { cl: 'doux petit', style: 'margin-top:6px' }, typo(aide)) : null); }
function ecranGroupe(p) {
  var c = /^\d{4}$/.test(p[1] || '') ? p[1] : '', reprise = salle && jeu('jouer', 'Reprendre la partie ' + salle.code, salle.r === 'h' ? 'Vous en êtes le modérateur.' : 'Vous jouez sous le nom « ' + salle.nom + ' ».', function () { location.hash = '#/salle'; }, '', false, true);
  if (p[1] === 'creer') return ecranCreer();
  if (c || p[1] === 'entrer') return ecranEntrer(c, reprise);
  return [retour(S.cat ? '#/jouer' : '#/', 'Jeu en groupe'), h('p', {}, 'Chacun joue sur son téléphone, tous sur la même question. Les erreurs éliminent, jusqu’à la finale à trois.'),
    h('div', { cl: 'jeux' }, reprise || null, jeu('groupe', 'Créer une partie', 'Vous êtes le modérateur : vous invitez, vous lancez les questions et vous voyez les réponses.', '#/groupe/creer', '', false, !reprise), jeu('entrer', 'Rejoindre une partie', 'Avec le code et le mot de passe envoyés par le modérateur.', '#/groupe/entrer')),
    h('h2', { cl: 'titre2' }, 'Sans téléphone pour les joueurs'), h('div', { cl: 'jeux' }, jeu('voix', 'Lire les questions', 'À voix haute, une par une, avec la réponse sous vos yeux.', '#/alavoix'), jeu('pile', 'Liste des questions et réponses', 'Toutes les questions, avec la réponse et le verset, par thème et par niveau.', '#/questions'), jeu('livre', 'Lecteurs de la Bible', 'Un verset connu tiré au hasard, à lire ou à retrouver.', '#/lecteurs'))];
}
var MOTS = ['agneau', 'arche', 'berger', 'blé', 'cèdre', 'colombe', 'désert', 'étoile', 'figuier', 'harpe', 'jardin', 'jourdain', 'lampe', 'lion', 'lumière', 'manne', 'moisson', 'olivier', 'palmier', 'pêcheur', 'perle', 'rocher', 'semeur', 'source', 'temple', 'trompette', 'vigne', 'voile'].map(nu);
var reglG = { cat: '', aff: 'complet', dur: 20, ind: 7, cible: 12, auto: true, qz: '' };
function choixG(titre, opts, cle, colonne) { var f = h('fieldset', {}, h('legend', {}, titre), h('div', { cl: 'seg' + (colonne ? ' colonne' : '') }, opts.map(function (o) { return h('button', { type: 'button', 'aria-pressed': String(reglG[cle] === o[0]), clic: function () { reglG[cle] = o[0]; [].forEach.call(f.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', 'false'); }); this.setAttribute('aria-pressed', 'true'); } }, o[1]); }))); return f; }
function ecranCreer() {
  reglG.cat = reglG.cat || S.cat || 'J'; if (!D.s[reglG.qz]) reglG.qz = '';
  var err = h('p', { cl: 'alerte', role: 'alert' }), ok = h('button', { cl: 'b', type: 'submit' }, 'Créer la partie'), mdp = champG('mdp', 'Mot de passe', { value: MOTS[Math.floor(Math.random() * MOTS.length)] + (10 + Math.floor(Math.random() * 90)), maxlength: 30, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' }, 'Vous pouvez le changer. Le code à 4 chiffres est donné à l’étape suivante.');
  var f = h('form', { cl: 'pile', style: 'gap:24px', onsubmit: function (e) {
    e.preventDefault(); var m = mdp.querySelector('input').value.trim(); if (m.length < 4) { err.textContent = 'Le mot de passe a au moins 4 caractères.'; return; }
    gere(function () {
      ok.disabled = true; ok.textContent = 'Création…'; err.textContent = ''; var cle = secretG();
      function non(t) { ok.disabled = false; ok.textContent = 'Créer la partie'; err.textContent = t; }
      quitteAvant().then(function () { return insiste({ a: 'creer', hote: cle, mdp: m }, 3); }).then(function (r) { if (r.err || !r.code) { non(r.err || PANNE); return; } salle = { r: 'h', code: r.code, mdp: m, hote: cle, G: REGLES.nouvelle(reglG), pub: 0, qz: reglG.qz ? D.s[reglG.qz].l.some(function (id) { return poses[id]; }) ? melange(D.s[reglG.qz].l) : D.s[reglG.qz].l.slice() : [], cles: [] }; entreSalle(); }, function () { non(PANNE); });
    }, 'Vous allez ouvrir une partie à d’autres joueurs. Un adulte doit répondre pour continuer.');
  } }, mdp, choixG('Questions', [['E', 'Enfants'], ['J', 'Jeunes et adultes']], 'cat'),
    Object.keys(D.s).length ? choixG('Commencer par un questionnaire', [['', 'Aucun']].concat(Object.keys(D.s).slice(0, 12).map(function (k) { return [k, typo(D.s[k].txt)]; })), 'qz', true) : null,
    choixG('Sur les téléphones des joueurs', [['complet', 'La question et les réponses'], ['choix', 'Les réponses : vous lisez la question'], ['lettres', 'A, B, C, D : vous lisez tout']], 'aff', true),
    choixG('Temps par question', [[15, '15 s'], [20, '20 s'], [30, '30 s'], [45, '45 s']], 'dur'), choixG('Questions suivantes', [[true, 'Automatiques'], [false, 'Quand je touche']], 'auto'), err, ok);
  return [retour('#/groupe', 'Créer une partie'), salle ? h('p', { cl: 'note', style: 'margin-bottom:20px' }, 'Vous quitterez la partie ' + salle.code + (salle.r === 'h' ? ', qui sera fermée.' : '.')) : null, f];
}
function ecranEntrer(code, reprise) {
  var err = h('p', { cl: 'alerte', role: 'alert' }), ok = h('button', { cl: 'b', type: 'submit' }, 'Entrer dans la partie'), c = champG('code', 'Code', { value: code, inputmode: 'numeric', maxlength: 4, autocomplete: 'off' }), m = champG('mdp', 'Mot de passe', { maxlength: 30, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' }), n = champG('prenom', 'Votre prénom', { value: S.nom.slice(0, 20), maxlength: 20, autocomplete: 'given-name' }, 'Les autres joueurs le verront. Un surnom convient aussi.');
  function v(x) { return x.querySelector('input').value.trim(); }
  return [retour('#/groupe', 'Rejoindre une partie'), reprise ? h('div', { cl: 'jeux', style: 'margin:0 0 24px' }, reprise) : null, h('form', { cl: 'pile', style: 'gap:20px', onsubmit: function (e) {
    e.preventDefault(); if (!/^\d{4}$/.test(v(c))) { err.textContent = 'Le code a 4 chiffres.'; return; } if (!v(m) || !v(n)) { err.textContent = !v(m) ? 'Écrivez le mot de passe.' : 'Écrivez votre prénom.'; return; }
    gere(function () {
      ok.disabled = true; ok.textContent = 'Entrée…'; err.textContent = ''; var o = { a: 'entrer', code: v(c), mdp: v(m), nom: v(n), pid: salle && salle.r === 'j' && salle.code === v(c) ? salle.pid : secretG() };
      function non(t) { ok.disabled = false; ok.textContent = 'Entrer dans la partie'; err.textContent = t; }
      quitteAvant(o.code).then(function () { return insiste(o, 5); }).then(function (r) { if (r.err || r.i === undefined) { non(r.err || PANNE); return; } salle = { r: 'j', code: o.code, mdp: o.mdp, nom: r.nom, pid: o.pid, i: r.i }; entreSalle(); }, function () { non(PANNE); });
    });
  } }, c, m, n, err, ok)];
}
/* On ne joue qu'une partie à la fois : la précédente est quittée proprement. */
function quitteAvant(code) { if (!salle || (salle.r === 'j' && salle.code === code)) return Promise.resolve(); var s = salle; oublie(); return appelle(s.r === 'h' ? { a: 'fermer', code: s.code, hote: s.hote } : { a: 'partir', code: s.code, i: s.i, pid: s.pid }).catch(function () {}); }
function oublie() { salle = null; vg = null; recu = null; repG = {}; choisi = null; erreursG = 0; occupeG = false; signeG = ''; gardeSalle(); clearTimeout(minG); enCoursG = false; }
function entreSalle() { vg = null; recu = null; repG = {}; choisi = null; erreursG = 0; signeG = ''; gardeSalle(); location.hash = '#/salle'; }

/* ---------- Boucle : un appel après l'autre ---------- */
function ici() { return location.hash === '#/salle'; }
function boucleG() {
  clearTimeout(minG); if (!salle || enCoursG || !ici()) return; enCoursG = true; var s = salle;
  (s.r === 'h' ? tourHote() : tourJoueur()).then(function () { erreursG = 0; }, function () { erreursG++; }).then(function () {
    if (salle !== s) return; enCoursG = false; dessineG(); if (!s.fini) minG = setTimeout(boucleG, rythme());
  });
}
/* Moins d'appels quand rien ne presse : Google limite les demandes simultanées. */
function rythme() {
  var b = 1200, l = 300, p = phase();
  if (salle.r === 'h') { if (salle.G.v !== salle.pub) return 50; if (p === 'reponse' || p === 'bilan' || p === 'podium' || p === 'recueil') b = 3000; }
  else { b = 2000; l = 700; if (p === 'salon') b = 2600; else if (p === 'podium') b = 4000; else if (p === 'recueil') b = 6000; else if (vg && vg.Q && !vg.Q.ind && (p === 'pret' || p === 'ouvert')) { b = Math.max(1000, Math.min(6000, vg.Q.fin - heure() + 400)); l = 2200; } }
  return (erreursG ? Math.min(8000, b * Math.pow(1.6, erreursG)) : b) + Math.random() * l;
}
function phase() { if (!vg) return ''; if (vg.ph !== 'question') return vg.ph; var t = heure(); return t < vg.Q.debut ? 'pret' : t < vg.Q.fin ? 'ouvert' : 'ferme'; }
function tourHote() {
  var s = salle, G = s.G, v = G.v, o = { a: 'hote', code: s.code, hote: s.hote };
  if (s.pub !== v) o.etat = { n: G.n, ph: G.ph, debut: G.Q ? G.Q.debut : 0, fin: G.Q ? G.Q.fin : 0, vue: REGLES.vue(G), P: REGLES.moi(G) };
  return appelle(o).then(function (r) {
    if (salle !== s) return;
    if (r.perdue) return insiste({ a: 'creer', hote: s.hote, mdp: s.mdp, code: s.code, noms: s.noms || [] }, 2).then(function (x) { if (x.err) throw 0; s.pub = 0; if (x.code !== s.code) { s.code = x.code; toast('Le code a changé : ' + x.code + '. Envoyez-le de nouveau.'); } gardeSalle(); });
    if (r.err) throw 0;
    if (o.etat) s.pub = v;
    accueille(r.J); Object.keys(r.R).forEach(function (i) { if (r.R[i].n === G.n && !repG[i]) repG[i] = r.R[i]; }); gardeSalle();
  });
}
/* Entrées, départs et noms libérés, dans l'ordre où le serveur les a reçus. */
function accueille(J) {
  var G = salle.G, change = false; salle.noms = J.map(function (j) { return j.x ? '' : j.nom; });
  J.forEach(function (j) {
    var k = G.J.findIndex(function (x) { return x.p === j.i; }), x = G.J[k];
    if (!x) { if (j.x) return; G.J.push({ p: j.i, nom: j.nom, vie: G.ph === 'salon' ? 'jeu' : 'sorti', pts: 0, err: 0, t: 0, fp: 0, tard: G.ph !== 'salon' }); change = true; }
    else if (j.x && !x.parti) { if (G.ph === 'salon') G.J.splice(k, 1); else x.parti = true; change = true; }
    else if (!!j.libre !== !!x.libre) { x.libre = !!j.libre; change = true; }
  });
  if (change) { G.v++; montre(); }
}
function montre() { vg = REGLES.vue(salle.G); }
function tourJoueur() {
  var s = salle; return appelle({ a: 'etat', code: s.code, i: s.i, pid: s.pid }).then(function (r) {
    if (salle !== s) return; if (r.err) throw 0;
    if (r.ferme) { if (vg && (vg.ph === 'podium' || vg.ph === 'recueil')) { s.fini = 1; return; } oublie(); location.hash = '#/groupe'; toast('Le modérateur a fermé la partie.'); return; }
    if (r.sorti) { oublie(); location.hash = '#/groupe'; toast('Le modérateur vous a retiré de la partie, ou votre nom a été libéré.'); return; }
    // La mémoire de Google a perdu la partie : dès que le modérateur l'a rouverte, on y revient sous le même nom.
    if (r.perdue) return appelle({ a: 'entrer', code: s.code, mdp: s.mdp, nom: s.nom, pid: s.pid }).then(function (x) { if (x.i === undefined) { if (++erreursG > 40) { oublie(); location.hash = '#/groupe'; toast('Cette partie n’existe plus.'); } throw 0; } s.i = x.i; gardeSalle(); });
    // Une réponse lente ne doit pas ramener un écran plus ancien.
    if (r.vue && vg && vg.v > r.vue.v && !(vg.v - r.vue.v > 50)) return;
    if (r.vue && vg && r.vue.ph !== vg.ph) { var d = r.moi && r.moi.der; if (r.vue.ph === 'reponse') { son(d && d.ok ? [660, 880] : [220, 180]); vibre(d && d.ok ? 15 : [40, 50, 40]); } else if (r.vue.ph === 'podium') son([523, 659, 784]); }
    recu = r; vg = r.vue; if (vg) vg.total = r.total;
  });
}

/* ---------- Actions du modérateur ---------- */
function agis(quoi, arg) {
  var G = salle.G, e = ''; if (occupeG) return;
  if (quoi === 'reveler') {
    if (G.ph !== 'question') return; occupeG = true; dessineG(); var s = salle, n = G.n;
    // Un dernier passage au serveur pour ne perdre aucune réponse.
    insiste({ a: 'hote', code: s.code, hote: s.hote }, 3).then(function (r) { if (r.R) Object.keys(r.R).forEach(function (i) { if (r.R[i].n === n && !repG[i]) repG[i] = r.R[i]; }); else throw 0; }).then(function () { if (salle !== s || G.n !== n || G.ph !== 'question') return; REGLES.resous(G, repG); G.v++; if (G.res.justes.length) son([660, 880]); }, function () { toast(PANNE); }).then(function () { if (salle !== s) return; occupeG = false; depuis = Date.now(); fait(); });
    return;
  }
  if (quoi === 'commencer') { G.J = G.J.filter(function (j) { return !j.parti; }); e = REGLES.commence(G); if (!e) pose(); }
  else if (quoi === 'suivant') { if (G.ph === 'reponse' && G.suite === 'podium') { G.ph = 'podium'; G.Q = null; G.msg = ''; son([523, 659, 784]); } else if (G.ph === 'reponse' && G.suite === 'bilan') { G.ph = 'bilan'; G.Q = null; } else pose(); }
  else if (quoi === 'prier') { G.ph = 'recueil'; G.mom = moment(salle.cles || []); G.sil = 0; }
  else if (quoi === 'silence') G.sil = heure() + 60000;
  else if (quoi === 'remplacer') { if (G.st === 'finale') G.dev--; pose(); }
  else if (quoi === 'auto' || quoi === 'strict') G[quoi] = !G[quoi];
  else if (quoi === 'retirer' || quoi === 'liberer') { appelle({ a: quoi, code: salle.code, hote: salle.hote, i: arg }).then(function (r) { if (r.err) toast(r.err); clearTimeout(minG); boucleG(); }, function () { toast(PANNE); }); return; }
  if (e) { toast(e); return; }
  G.v++; fait();
}
/* Les questions du questionnaire choisi passent d'abord, dans l'ordre ; ses devinettes servent à la finale. */
function pose() {
  var G = salle.G, niv = REGLES.niveau(G), l = salle.qz || [], k = l.findIndex(function (id) { return niv === 'F' ? D.i[id] : D.q[id]; }), q = k >= 0 ? prepare(l.splice(k, 1)[0]) : tire(G.cat, niv, G.Q && G.Q.type); if (q.k) (salle.cles = salle.cles || []).push(q.k); repG = {}; REGLES.pose(G, q, heure()); }
function fait() { montre(); gardeSalle(); dessineG(); clearTimeout(minG); boucleG(); }
/* Rythme automatique : le téléphone du modérateur, resté ouvert, fait avancer la partie. */
function pilote() {
  var G = salle.G, q = G.ph + G.n + G.suite, t = heure(); if (q !== quoiG) { quoiG = q; depuis = Date.now(); trouveA = 0; }
  if (!G.auto || occupeG || voile) return;
  if (G.ph === 'question') {
    var c = REGLES.concernes(G).filter(function (j) { return !j.parti; }); if (G.st === 'finale' && !trouveA && c.some(function (j) { return repG[j.p] && repG[j.p].c === G.Q.b; })) trouveA = Date.now();
    if (t > G.Q.fin + REGLES.GRACE || (t > G.Q.debut + 1500 && c.length && c.every(function (j) { return repG[j.p]; })) || (trouveA && Date.now() - trouveA > 3000)) agis('reveler');
  } else if ((G.ph === 'reponse' && Date.now() - depuis > 8000) || (G.ph === 'bilan' && Date.now() - depuis > 9000)) agis('suivant');
}

/* ---------- Écran de la partie ---------- */
function ecranSalle() {
  if (!salle) { location.replace('#/groupe'); return h('div'); }
  if (salle.r === 'h') montre();
  clearInterval(batG); batG = setInterval(ticG, 200); signeG = signatureG(); setTimeout(boucleG, 0); eveille(); return vueSalle();
}
function vueSalle() { return h('main', { cl: 'partie salle' }, salle.r === 'h' ? vueHote() : vueJoueur()); }
/* L'écran reste allumé pendant la partie. */
function eveille() { if (veille || !navigator.wakeLock || document.hidden) return; navigator.wakeLock.request('screen').then(function (w) { veille = w; w.addEventListener('release', function () { veille = null; }); if (!ici()) w.release(); }, function () {}); }
function ticG() {
  if (!ici() || !salle) { clearInterval(batG); clearTimeout(minG); enCoursG = false; if (veille) veille.release(); return; }
  dessineG(); if (!salle) return; animeG(); if (salle.r === 'h') pilote();
}
function signatureG() {
  var x = [phase(), vg && vg.v, erreursG > 2, occupeG, zoneG(), choisi && choisi.n + choisi.etat, recu && recu.total, recu && recu.rep, salle.code]; if (salle.r === 'h') x.push(Object.keys(repG).length, salle.G.J.length); else x.push(!!(recu && recu.moi)); return JSON.stringify(x);
}
function dessineG() {
  if (!salle || !ici()) return; var s = signatureG(); if (s === signeG) return; signeG = s;
  var y = scrollY, a = document.activeElement, id = a && a.id, avantG = app.dataset.phase, p = phase(); if (voile) { signeG = ''; return; }
  var ouverts = [].map.call(app.querySelectorAll('details'), function (d) { return d.open; }); app.replaceChildren(vueSalle()); [].forEach.call(app.querySelectorAll('details'), function (d, i) { d.open = !!ouverts[i]; });
  scrollTo(0, p === avantG ? y : 0); app.dataset.phase = p; if (id && document.getElementById(id)) document.getElementById(id).focus({ preventScroll: true }); animeG();
}
function zoneG() { return vg && vg.Q && vg.Q.ind ? vg.ph !== 'question' ? 3 : Math.max(-1, Math.min(3, Math.floor((heure() - vg.Q.debut) / (vg.Q.pas * 1000)))) : 0; }
function animeG() {
  if (vg && vg.ph === 'recueil' && vg.sil) { var si = app.querySelector('.silence'), mot = minute(vg.sil - heure()); if (si && si.textContent !== mot) { si.textContent = mot; if (mot === 'Amen') { son([392, 523]); vibre(40); } } return; }
  if (!vg || !vg.Q) return; var t = heure(), c = app.querySelector('.compte'), l = app.querySelector('.sablier'), n = app.querySelector('.temps'), r = Math.max(0, vg.Q.fin - t), tot = vg.Q.fin - vg.Q.debut;
  if (c) c.textContent = Math.max(1, Math.ceil((vg.Q.debut - t) / 1000));
  if (l) { l.firstChild.style.transform = 'scaleX(' + Math.min(1, r / tot) + ')'; l.classList.toggle('fin', r < 5000); }
  if (n) { n.textContent = Math.min(Math.ceil(tot / 1000), Math.ceil(r / 1000)) + ' s'; n.classList.toggle('fin', r < 5000); }
}
function teteG(titre, sous, temps) { return h('header', {}, h('button', { cl: 'rond', type: 'button', 'aria-label': 'Quitter la partie', clic: quitteSalle }, ic('croix')), h('div', { cl: 'qui' }, h('b', {}, titre), h('small', {}, sous)), temps ? h('span', { cl: 'temps num', role: 'timer', 'aria-label': 'Secondes restantes' }) : null); }
function sablierG() { return h('div', { cl: 'sablier', 'aria-hidden': 'true' }, h('i')); }
function manche() { return vg.st === 'finale' ? vg.ph === 'bilan' ? 'Finale' : 'Finale, devinette ' + vg.dev : vg.st === 'barrage' ? 'Barrage' : 'Tour ' + vg.tour + (vg.ph === 'bilan' ? '' : ', question ' + vg.k + ' sur ' + vg.nbq); }
function lenteur() { return erreursG > 2 ? h('p', { cl: 'alerte', role: 'status' }, 'Connexion lente : nouvelle tentative en cours.') : null; }
function indicesG(z) { return h('ol', { cl: 'indices' }, vg.Q.ind.filter(function (x, i) { return i <= z; }).map(function (x, i) { return h('li', {}, h('b', { title: 'Points si vous trouvez à cet indice' }, String(4 - i)), typo(x)); })); }
function questionG(q) { return enonce(q.replace(/^Complétez ce verset \((.+?)\) : /, 'Complétez ($1) : ')); }
function reponsesG(o) {
  var Q = vg.Q; return h('div', { cl: 'choix' }, [0, 1, 2, 3].map(function (i) {
    var c = 'rep', b = o.b === undefined ? Q.b : o.b; if (b === i && (vg.ph === 'reponse' || o.montre)) c += ' juste'; else if (o.pris === i) c += vg.ph === 'reponse' ? ' faux' : ' pris'; else if (vg.ph === 'reponse') c += ' eteint';
    return h(o.clic ? 'button' : 'div', { cl: c, type: o.clic ? 'button' : null, id: o.clic ? 'rep' + i : null, disabled: o.clic ? o.bloque : null, clic: o.clic ? function () { o.clic(i); } : null }, h('i', { 'aria-hidden': o.vides ? null : 'true' }, LETTRES[i]), h('span', {}, typo((o.choix || Q.choix)[i])), o.nb ? h('span', { cl: 'nb num', 'aria-label': pl(o.nb[i], 'réponse') }, String(o.nb[i])) : null);
  }));
}
function tableauG(cl) { var f = vg.st === 'finale'; return h('ol', { cl: 'classement' }, cl.map(function (j) { return h('li', { cl: j.vie === 'jeu' ? '' : 'dehors' }, h('b', {}, j.nom), h('span', { cl: 'num' }, f && j.vie === 'jeu' ? pl(j.fp, 'point') + ' en finale' : pl(j.pts, 'point'))); })); }
function podiumG(cl) { return h('ol', { cl: 'podium' }, cl.map(function (j, i) { return h('li', { cl: 'p' + (i + 1) }, h('b', {}, j.nom), h('span', {}, ['1re place', '2e place', '3e place'][i])); })); }
function versetG() { return vg.Q.r ? vg.Q.v ? h('blockquote', { cl: 'citeG' }, typo(vg.Q.v), h('cite', {}, vg.Q.r)) : h('p', { cl: 'doux' }, 'À lire : ' + vg.Q.r) : null; }

/* ---------- Participant ---------- */
function vueJoueur() {
  var moi = recu && recu.moi, p = phase(), points = moi ? vg.st === 'finale' && moi.vie === 'jeu' ? pl(moi.fp, 'point') + ' sur ' + vg.cible : pl(moi.pts, 'point') : 'Partie ' + salle.code;
  function centre() { return [teteG(salle.nom, points), h('div', { cl: 'centre' }, [].slice.call(arguments)), lenteur()]; }
  if (!vg || !moi || p === 'salon') return centre(flamme(), h('h1', {}, vg || recu ? 'Vous êtes dans la partie' : 'Connexion à la partie…'), h('p', {}, 'Gardez l’application ouverte. Le modérateur va lancer la ' + (vg && p !== 'salon' ? 'suite.' : 'première question.')), recu ? h('p', { cl: 'doux' }, pl(recu.total, 'joueur') + ' pour le moment') : null);
  if (p === 'bilan') return centre(h('h1', {}, moi.vie === 'jeu' ? 'Vous êtes toujours en jeu' : moi.vie === 'barrage' ? 'Barrage : tout reste possible' : 'Continuez pour le plaisir'), h('p', {}, typo(vg.msg)), vg.cl ? tableauG(vg.cl) : null);
  if (p === 'podium') return [teteG(salle.nom, points), h('div', { cl: 'centre' }, h('h1', {}, moi.tard || !moi.rang ? 'La partie est terminée' : moi.rang === 1 ? 'Vous avez gagné !' : 'Vous êtes ' + moi.rang + 'e'), podiumG(vg.cl)), B('Terminer', finJoueur)];
  if (p === 'recueil') return [teteG(salle.nom, 'Un instant avec Dieu'), h('div', { cl: 'centre' }, pageMoment(vg.mom), vg.sil ? silenceP('') : null), B('Terminer', finJoueur)];
  if (p === 'pret') return centre(h('p', { cl: 'consigne' }, manche()), h('div', { cl: 'compte num' }), h('p', {}, 'Préparez-vous'));
  if (p === 'reponse') {
    var d = moi.der, sorti = vg.res.sortis.indexOf(moi.nom) >= 0, bon = d && d.ok, titre = vg.st === 'finale' ? vg.res.gagnant ? vg.res.gagnant === moi.nom ? 'Vous gagnez ' + pl(vg.res.gain, 'point') : vg.res.gagnant + ' gagne ' + pl(vg.res.gain, 'point') : 'Personne n’a trouvé' : !d ? 'Pas de réponse' : bon ? 'Bonne réponse' : 'Ce n’est pas ça';
    return [teteG(salle.nom, points), h('h1', { cl: bon ? 'vertT' : '' }, titre), sorti ? h('p', { cl: 'note', style: 'margin-top:12px' }, 'Vous êtes éliminé. Continuez à répondre pour le plaisir.') : moi.vie === 'jeu' && moi.err && vg.st === 'tour' ? h('p', { cl: 'note', style: 'margin-top:12px' }, 'Attention : encore une erreur dans ce tour et vous sortez.') : null, h('div', { style: 'margin-top:18px' }, questionG(vg.Q.q)), reponsesG({ pris: d ? d.c : -1 }), h('div', { style: 'margin-top:18px' }, versetG()), lenteur()];
  }
  var joue = vg.st === 'finale' ? moi.vie === 'jeu' : vg.st === 'barrage' ? moi.vie !== 'jeu' : true, compte = vg.st === 'barrage' ? moi.vie === 'barrage' : moi.vie === 'jeu', mien = choisi && choisi.n === vg.n ? choisi.c : recu.rep, mot = '';
  if (!joue) mot = vg.st === 'finale' ? 'Les finalistes jouent. Cherchez avec eux.' : 'Vous êtes déjà qualifié pour la finale.';
  else if (mien >= 0) mot = choisi && choisi.n === vg.n && choisi.etat === 'envoi' ? 'Envoi de la réponse…' : choisi && choisi.n === vg.n && choisi.etat === 'echec' ? choisi.err : 'Réponse enregistrée.';
  else if (p === 'ferme') mot = 'Temps écoulé.'; else if (!compte) mot = 'Vous jouez hors classement.';
  return [teteG(salle.nom, points, true), sablierG(), h('p', { cl: 'consigne' }, manche()), vg.aff === 'complet' ? questionG(vg.Q.q) : h('h1', { cl: 'q long' }, 'Écoutez le modérateur, puis touchez votre réponse.'), vg.Q.ind && vg.Q.ind.length ? indicesG(zoneG()) : null,
    reponsesG({ pris: mien, bloque: !joue || mien >= 0 || p !== 'ouvert', clic: envoieG, vides: vg.aff === 'lettres' }), h('p', { cl: 'mot', role: 'status' }, mot), lenteur()];
}
function envoieG(i) {
  if (phase() !== 'ouvert' || (choisi && choisi.n === vg.n)) return;
  var s = salle, c = choisi = { n: vg.n, c: i, etat: 'envoi' }, ms = Math.round(heure() - vg.Q.debut), essai = 0; vibre(20); dessineG();
  (function envoi() {
    appelle({ a: 'repondre', code: s.code, i: s.i, pid: s.pid, n: c.n, c: i, ms: ms }).then(function (r) { if (r.err) { c.etat = 'echec'; c.err = 'Réponse non comptée. ' + r.err; } else { c.etat = 'ok'; c.c = r.c; } dessineG(); }, function () { if (++essai < 6) setTimeout(envoi, 300 * essai + Math.random() * 400); else { c.etat = 'echec'; c.err = 'Réponse non envoyée : vérifiez votre connexion.'; dessineG(); } });
  })();
}
function finJoueur() { var s = salle; if (!s.fini) appelle({ a: 'partir', code: s.code, i: s.i, pid: s.pid }).catch(function () {}); oublie(); location.hash = '#/groupe'; }

/* ---------- Modérateur ---------- */
function invitation() { partage('Rejoignez ma partie de Quiz biblique !\nCode : ' + salle.code + '\nMot de passe : ' + salle.mdp + '\nOuvrez le lien, puis écrivez le mot de passe et votre prénom.', (adresse() || SITE) + '#/groupe/' + salle.code); }
function vueHote() {
  var G = salle.G, p = phase(), q = G.Q, c = REGLES.concernes(G), rep = c.filter(function (j) { return repG[j.p]; }).length, presents = G.J.filter(function (j) { return !j.parti; }), haut, corps, act = [];
  function bouton(t, a, cl, off) { return B(t, function () { agis(a); }, cl, { id: 'b_' + a, disabled: occupeG || !!off }); }
  haut = teteG(p === 'salon' ? 'Votre partie' : p === 'podium' ? 'Podium' : p === 'recueil' ? 'Un instant avec Dieu' : manche(), p === 'salon' || p === 'podium' || p === 'recueil' ? 'Code ' + salle.code : pl(REGLES.enVie(G).length, 'joueur') + ' en jeu sur ' + G.J.length + ', code ' + salle.code, p === 'ouvert' || p === 'pret');
  if (p === 'salon') {
    corps = [h('dl', { cl: 'sesame' }, h('div', {}, h('dt', {}, 'Code'), h('dd', { cl: 'num' }, salle.code)), h('div', {}, h('dt', {}, 'Mot de passe'), h('dd', {}, salle.mdp))), B([ic('partage'), 'Envoyer l’invitation'], invitation, 'second'),
      h('h2', { cl: 'titre2' }, presents.length ? pl(presents.length, 'joueur') : 'Personne pour le moment'), presents.length ? h('ul', { cl: 'joueurs' }, presents.map(function (j) { return h('li', {}, h('b', {}, j.nom), h('button', { cl: 'rond', type: 'button', 'aria-label': 'Retirer ' + j.nom, clic: function () { agis('retirer', j.p); } }, ic('croix'))); })) : h('p', { cl: 'doux', style: 'margin-top:8px' }, 'Les joueurs apparaissent ici dès qu’ils entrent. Il en faut au moins deux, quatre ou plus pour les tours avant la finale.')];
    act.push(bouton('Commencer', 'commencer', '', presents.length < 2));
    return [haut, corps, h('div', { cl: 'actions' }, act, B('Questions et réponses', feuilleL, 'nu')), lenteur()];
  }
  if (p === 'podium') return [haut, h('div', { cl: 'centre' }, podiumG(vg.cl)), h('div', { cl: 'actions' }, bouton([ic('coeur'), 'Méditer et prier ensemble'], 'prier'), B('Fermer la partie', function () { fermeSalle(); }, 'second'), h('p', { cl: 'doux petit' }, 'Les prénoms seront effacés du serveur.'))];
  if (p === 'recueil') return [haut, h('div', { cl: 'centre' }, pageMoment(G.mom), G.sil ? silenceP('') : null), h('div', { cl: 'actions' }, G.sil ? null : bouton('Une minute de silence pour tous', 'silence', 'second'), B('Fermer la partie', function () { fermeSalle(); }))];
  if (p === 'bilan') {
    corps = [h('h1', { cl: 'q' }, typo(G.msg)), tableauG(vg.cl), G.st === 'tour' && G.tour > 3 && !G.strict ? h('p', { cl: 'doux' }, typo('La partie s’allonge ? Activez « Une erreur élimine ».')) : null];
    act.push(bouton(G.st === 'finale' ? 'Lancer la finale' : G.st === 'barrage' ? 'Lancer le barrage' : 'Commencer le tour ' + G.tour, 'suivant'));
  } else {
    corps = [p === 'reponse' ? null : sablierG(), questionG(q.q), q.ind ? indicesG(3) : null, reponsesG({ montre: true, b: q.b, choix: q.choix, nb: p === 'reponse' ? G.res.nb : null })];
    if (p === 'reponse') {
      corps.push(h('div', { style: 'margin-top:18px' }, versetG()), h('p', { cl: 'mot' }, (G.res.gagnant ? G.res.gagnant + ' marque ' + pl(G.res.gain, 'point') + '. ' : '') + (G.res.justes.length ? 'Ont trouvé : ' + G.res.justes.join(', ') + '.' : 'Personne n’a trouvé.') + (G.res.sortis.length ? ' Éliminés : ' + G.res.sortis.join(', ') + '.' : '')));
      act.push(bouton(G.suite === 'podium' ? 'Afficher le podium' : G.suite === 'bilan' ? 'Voir le bilan' : 'Question suivante', 'suivant'));
    } else {
      corps.push(h('p', { cl: 'mot', role: 'status' }, p === 'pret' ? 'La question s’affiche dans un instant chez les joueurs.' : rep + ' sur ' + c.length + (rep > 1 ? ' ont répondu.' : ' a répondu.')));
      act.push(bouton(p === 'ferme' ? 'Montrer la réponse' : 'Arrêter et montrer la réponse', 'reveler', '', p === 'pret'), bouton('Changer de question', 'remplacer', 'nu', p === 'ferme'));
    }
  }
  var ETAT = { jeu: 'En jeu', barrage: 'Barrage', sorti: 'Éliminé' };
  function inverse(t, k) { return h('button', { cl: 'inter', type: 'button', role: 'switch', id: 'c_' + k, 'aria-checked': String(!!G[k]), clic: function () { agis(k); } }, t, h('i')); }
  return [haut, corps, h('div', { cl: 'actions' }, act), lenteur(), h('div', { style: 'margin-top:20px' }, inverse('Avancer automatiquement', 'auto'), inverse('Une erreur élimine, dès le tour 3', 'strict'), B('Questions et réponses', feuilleL, 'nu')),
    h('details', {}, h('summary', {}, 'Joueurs et points'), h('div', {}, h('ul', { cl: 'joueurs' }, G.J.slice().sort(function (a, b) { return (a.vie === 'sorti') - (b.vie === 'sorti') || b.fp - a.fp || b.pts - a.pts; }).map(function (j) {
      return h('li', {}, h('b', {}, j.nom), h('small', {}, (j.parti ? 'Parti' : j.tard ? 'Arrivé après le début' : ETAT[j.vie] + (j.vie === 'jeu' && j.err ? ', 1 erreur' : '')) + ', ' + pl(j.pts, 'point')), j.parti ? null : j.libre ? h('small', {}, 'Nom libéré') : h('button', { cl: 'lien2', type: 'button', 'aria-label': 'Libérer le nom de ' + j.nom, clic: function () { agis('liberer', j.p); } }, 'Libérer'));
    })), h('p', { cl: 'doux petit' }, typo('« Libérer » permet à un joueur de revenir avec un autre téléphone, sous le même nom.')))) ];
}
function fermeSalle() { var s = salle; oublie(); location.hash = '#/groupe'; insiste({ a: 'fermer', code: s.code, hote: s.hote }, 3).catch(function () {}); }
function quitteSalle() {
  if (!salle) { location.hash = '#/groupe'; return; }
  if (salle.r === 'h') feuille('Quitter votre partie ?', [h('p', {}, 'Sans vous, la partie s’arrête. Vous pouvez la mettre en pause et la reprendre, ou la fermer pour tout le monde.')], [B('Mettre en pause', function () { ferme(); location.hash = '#/groupe'; }), B('Fermer la partie', function () { ferme(); fermeSalle(); }, 'second'), B('Continuer à jouer', ferme, 'nu')]);
  else feuille('Quitter la partie ?', [h('p', {}, 'Les autres continueront sans vous.')], [B('Quitter', function () { ferme(); finJoueur(); }), B('Continuer à jouer', ferme, 'second')]);
}
document.addEventListener('visibilitychange', function () { if (!document.hidden && ici() && salle) { eveille(); clearTimeout(minG); boucleG(); } });

/* ---------- Sans téléphone pour les joueurs ---------- */
var lect = { cat: '', niv: 0, L: [], i: -1, cache: false, vu: false };
/* Difficulté croissante : un niveau de plus toutes les cinq questions. */
function litSuivante() { if (lect.i < lect.L.length - 1) lect.i++; else { var d = lect.L[lect.L.length - 1], q = tire(lect.cat, lect.niv || Math.min(4, 1 + Math.floor(lect.L.length / 5)), d && d.type, lect.L.map(function (x) { return x.id; })); if (!q) { toast('Toutes les questions ont été lues.'); return; } lect.L.push(q); lect.i = lect.L.length - 1; } lect.vu = false; rend(); }
function ecranVoix() {
  if (joueurG()) return refuseG('Lire les questions');
  lect.cat = lect.cat || S.cat || 'J'; var q = lect.L[lect.i], voit = !lect.cache || lect.vu;
  function choix(t, l, k) { return h('fieldset', {}, h('legend', {}, t), h('div', { cl: 'seg' + (l.length > 4 ? ' trois3' : '') }, l.map(function (o) { return h('button', { type: 'button', 'aria-pressed': String(lect[k] === o[0]), clic: function () { if (k === 'cat' && lect.cat !== o[0]) { lect.L = []; lect.i = -1; } lect[k] = o[0]; lect.vu = false; rend(true); } }, o[1]); }))); }
  return [retour('#/groupe', 'Lire les questions'), q ? h('section', { cl: 'voix' }, h('p', { cl: 'consigne' }, 'Question ' + (lect.i + 1) + (q.n === 'F' ? ', devinette' : ', niveau ' + q.n)), questionG(q.q), q.ind ? h('ol', { cl: 'indices' }, q.ind.map(function (x, i) { return h('li', {}, h('b', {}, String(4 - i)), typo(x)); })) : null,
    h('div', { cl: 'choix' }, q.choix.map(function (c, i) { return h('div', { cl: 'rep' + (voit && i === q.b ? ' juste' : '') }, h('i', {}, LETTRES[i]), h('span', {}, typo(c))); })), voit ? q.v ? h('blockquote', { cl: 'citeG' }, typo(q.v), h('cite', {}, q.r)) : h('p', { cl: 'doux' }, 'À lire : ' + q.r) : null) : h('p', {}, 'Lisez à voix haute : personne n’a besoin de se connecter.'),
    h('div', { cl: 'pile', style: 'gap:10px;margin:20px 0 26px' }, lect.cache && q && !lect.vu ? B('Montrer la réponse', function () { lect.vu = true; rend(true); }) : null, B(q ? 'Question suivante' : 'Première question', litSuivante, lect.cache && q && !lect.vu ? 'second' : ''), lect.i > 0 ? B('Question précédente', function () { lect.i--; rend(); }, 'nu') : null),
    h('div', { cl: 'pile', style: 'gap:22px' }, choix('Réponse', [[false, 'Toujours visible'], [true, 'Cachée d’abord']], 'cache'), choix('Difficulté', [[0, 'Montante'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], ['F', 'Indices']], 'niv'), choix('Questions', [['E', 'Enfants'], ['J', 'Jeunes et adultes']], 'cat'))];
}
var tirageG = { sac: [], i: -1, n: 0, mode: 'tout', vu: false };
function tireVerset() { var a = tirageG.i; if (!tirageG.sac.length) tirageG.sac = melange(D.v.map(function (x, i) { return i; }).filter(function (i) { return i !== a; })); tirageG.i = tirageG.sac.pop(); tirageG.n++; tirageG.vu = false; son([440, 660]); rend(); }
function ecranLecteurs() {
  var x = D.v[tirageG.i], m = tirageG.mode, cacheR = m === 'texte' && !tirageG.vu, cacheT = m === 'ref' && !tirageG.vu;
  return [retour('#/groupe', 'Lecteurs de la Bible'), x ? h('section', { cl: 'tirage' }, h('h2', {}, cacheR ? 'Où se trouve ce verset ?' : x[0]), cacheT ? h('p', { cl: 'doux' }, 'Cherchez-le dans la Bible, puis lisez-le.') : h('blockquote', {}, typo(x[1]))) : h('p', {}, 'Un verset connu est tiré au hasard : le lecteur le lit à voix haute, ou le retrouve dans sa Bible.'),
    h('div', { cl: 'pile', style: 'gap:10px;margin:22px 0 26px' }, cacheR || cacheT ? x && B('Montrer ' + (cacheR ? 'la référence' : 'le verset'), function () { tirageG.vu = true; rend(true); }) : null, B(x ? 'Tirer un autre verset' : 'Tirer un verset', tireVerset, x && (cacheR || cacheT) ? 'second' : ''), x ? h('a', { cl: 'lien2', href: '#/bible/' + x[2].replace(/\./g, '/'), hidden: cacheR }, 'Lire le chapitre') : null),
    h('fieldset', {}, h('legend', {}, 'Afficher'), h('div', { cl: 'seg colonne' }, [['tout', 'Le verset et sa référence'], ['ref', 'La référence seule'], ['texte', 'Le verset seul']].map(function (o) { return h('button', { type: 'button', 'aria-pressed': String(m === o[0]), clic: function () { tirageG.mode = o[0]; tirageG.vu = false; rend(true); } }, o[1]); })))];
}
