/**
 * Salles.gs : serveur de l'application (à ajouter aux fichiers existants, sans rien remplacer).
 *   1. le jeu en groupe ; 2. le contenu ajouté par l'administrateur ; 3. les prières des pasteurs ; 4. la progression chiffrée ;
 *   5. le défi de lecture en 365 jours : compteur commun et groupes de lecture.
 *
 * JEU EN GROUPE
 * Le téléphone du modérateur dirige la partie : il choisit les questions et applique les règles.
 * Ce fichier ne fait que transmettre : qui est entré, ce que chacun doit voir, qui a répondu quoi.
 * De ces parties, rien n'est écrit dans la feuille Google. Tout est gardé en mémoire temporaire, 6 heures au plus.
 */
var SALLE = { DUREE: 21600, MAX: 40, GRACE: 2500, ESSAIS: 30, CREATIONS: 30 };

function doPost(e) {
  var r;
  try { r = salle_(JSON.parse(e.postData.contents)); } catch (err) { r = { err: 'Demande non reconnue.' }; }
  r.now = Date.now();
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function salle_(o) {
  var c = CacheService.getScriptCache(), code = String(o.code || '');
  if (o.a === 'contenu') return contenu_(o);
  if (o.a === 'admin') return admin_(c, o);
  if (o.a === 'pasteur') return pasteur_(c, o);
  if (o.a === 'prie') return prie_(c, o);
  if (o.a === 'progres') return progres_(c, o);
  if (o.a === 'defi') return defi_(c, o);
  if (o.a === 'creer') return salleVerrou_(function () { return salleCree_(c, o); });
  if (!/^\d{4}$/.test(code)) return { err: 'Le code a 4 chiffres.' };
  if (o.a === 'entrer') return salleVerrou_(function () { return salleEntre_(c, code, o); });
  if (o.a === 'etat') return salleEtat_(c, code, o);
  if (o.a === 'repondre') return salleRepond_(c, code, o);
  if (o.a === 'partir') return salleVerrou_(function () {
    var M = salleLis_(c, code, 'm'), j = M && M.J[o.i];
    if (j && j.p && j.p === o.pid) { j.x = 1; j.p = ''; salleMets_(c, code, 'm', M); }
    return { ok: true };
  });
  // Ce qui suit est réservé au modérateur, reconnu par sa clé secrète.
  var S = salleLis_(c, code, 'm');
  if (!S) return { perdue: true };
  if (!o.hote || S.hote !== o.hote) return { err: 'Vous n’êtes pas le modérateur de cette partie.', refuse: true };
  if (o.a === 'hote') return salleHote_(c, code, o, S);
  if (o.a === 'fermer') return salleVerrou_(function () {
    c.removeAll([salleCle_(code, 'm'), salleCle_(code, 'v'), salleCle_(code, 'e')].concat(S.J.map(function (j, i) { return salleCle_(code, 'r' + i); })));
    c.put(salleCle_(code, 'f'), '1', 900);
    return { ok: true };
  });
  if (o.a === 'retirer' || o.a === 'liberer') return salleVerrou_(function () {
    var M = salleLis_(c, code, 'm'), j = M && M.J[o.i];
    if (j) { j.p = ''; if (o.a === 'retirer') j.x = 1; else j.l = 1; salleMets_(c, code, 'm', M); }
    return { ok: true };
  });
  return { err: 'Demande non reconnue.' };
}

function salleCle_(code, quoi) { return 'S|' + code + '|' + quoi; }
function salleLis_(c, code, quoi) { var t = c.get(salleCle_(code, quoi)); return t ? JSON.parse(t) : null; }
function salleMets_(c, code, quoi, o) { c.put(salleCle_(code, quoi), JSON.stringify(o), SALLE.DUREE); }
function salleVerrou_(f) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(8000)) return { err: 'Beaucoup de monde en même temps. Nouvel essai…', occupe: true };
  try { return f(); } finally { l.releaseLock(); }
}
function salleNom_(x) { return String(x || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim(); }
function salleCleNom_(x) { return x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '') || x.toLowerCase(); }
function salleMdp_(x) { return String(x || '').trim().toLowerCase().slice(0, 30); }

/** Avec « code » et « noms », rouvre une partie que la mémoire de Google aurait perdue. */
function salleCree_(c, o) {
  var mdp = salleMdp_(o.mdp), code = '', i, n = Number(c.get('S|creations') || 0);
  if (!/^[\w-]{24,64}$/.test(String(o.hote))) return { err: 'Demande non reconnue.' };
  if (mdp.length < 4) return { err: 'Le mot de passe a au moins 4 caractères.' };
  if (n >= SALLE.CREATIONS) return { err: 'Trop de parties créées à la fois. Réessayez dans une minute.' };
  if (/^\d{4}$/.test(String(o.code)) && !c.get(salleCle_(o.code, 'm'))) code = String(o.code);
  for (i = 0; !code && i < 40; i++) { code = String(1000 + Math.floor(Math.random() * 9000)); if (c.get(salleCle_(code, 'm')) || c.get(salleCle_(code, 'f'))) code = ''; }
  if (!code) return { err: 'Aucun code libre pour le moment. Réessayez.' };
  c.put('S|creations', String(n + 1), 60);
  var J = (Array.isArray(o.noms) ? o.noms : []).slice(0, 200).map(function (x) { x = salleNom_(x); return x ? { n: x, p: '', l: 2 } : { n: '', p: '', x: 1 }; });
  c.remove(salleCle_(code, 'v'));
  salleMets_(c, code, 'm', { hote: o.hote, mdp: mdp, J: J });
  return { ok: true, code: code };
}

function salleEntre_(c, code, o) {
  var e = Number(c.get(salleCle_(code, 'e')) || 0), M = salleLis_(c, code, 'm'), nom = salleNom_(o.nom), i, j;
  if (e >= SALLE.ESSAIS) return { err: 'Trop d’essais pour ce code. Attendez quelques minutes.' };
  if (!/^[\w-]{16,64}$/.test(String(o.pid))) return { err: 'Rouvrez l’application.' };
  if (!M || M.mdp !== salleMdp_(o.mdp)) {
    if (M) c.put(salleCle_(code, 'e'), String(e + 1), 300);
    return { err: 'Code ou mot de passe incorrect.' };
  }
  if (!nom) return { err: 'Écrivez votre prénom.' };
  for (i = 0; i < M.J.length; i++) if (M.J[i].p === o.pid) return { ok: true, i: i, nom: M.J[i].n };
  for (i = 0; i < M.J.length; i++) {
    j = M.J[i];
    if (j.x || salleCleNom_(j.n) !== salleCleNom_(nom)) continue;
    if (!j.l) return { err: 'Ce nom est déjà pris. Ajoutez une initiale. Si c’est vous, demandez au modérateur de libérer votre nom.' };
    j.p = o.pid; delete j.l; salleMets_(c, code, 'm', M);
    return { ok: true, i: i, nom: j.n };
  }
  if (M.J.filter(function (x) { return !x.x; }).length >= SALLE.MAX) return { err: 'La partie est complète (' + SALLE.MAX + ' joueurs).' };
  if (M.J.length >= 200) return { err: 'Trop d’entrées et de sorties. Le modérateur doit créer une nouvelle partie.' };
  M.J.push({ n: nom, p: o.pid }); salleMets_(c, code, 'm', M);
  return { ok: true, i: M.J.length - 1, nom: nom };
}

/** Le modérateur dépose ce que chacun doit voir, puis relit les entrées et les réponses. */
function salleHote_(c, code, o, M) {
  if (o.etat) {
    var t = JSON.stringify(o.etat);
    if (t.length > 90000) return { err: 'Partie trop lourde.' };
    c.put(salleCle_(code, 'v'), t, SALLE.DUREE);
  }
  var cles = M.J.map(function (j, i) { return salleCle_(code, 'r' + i); }), r = cles.length ? c.getAll(cles) : {}, R = {};
  cles.forEach(function (k, i) { if (r[k]) R[i] = JSON.parse(r[k]); });
  return { J: M.J.map(function (j, i) { return j.x ? { i: i, x: 1 } : { i: i, nom: j.n, libre: j.l ? 1 : 0 }; }), R: R };
}

function salleEtat_(c, code, o) {
  var i = Number(o.i), km = salleCle_(code, 'm'), kv = salleCle_(code, 'v'), kr = salleCle_(code, 'r' + i), kf = salleCle_(code, 'f'), t = c.getAll([km, kv, kr, kf]);
  if (!t[km]) return t[kf] ? { ferme: true } : { perdue: true };
  var M = JSON.parse(t[km]), j = M.J[i];
  // Partie rouverte : chacun reprend sa place avec le code et le mot de passe.
  if (j && j.l === 2) return { perdue: true };
  if (!j || !j.p || j.p !== o.pid) return { sorti: true };
  var n = M.J.filter(function (x) { return !x.x; }).length, V = t[kv] ? JSON.parse(t[kv]) : null;
  if (!V) return { total: n, vue: null };
  var q = V.vue.Q, r = t[kr] ? JSON.parse(t[kr]) : null;
  // Un indice d'avance seulement : la suite ne quitte pas le serveur avant l'heure.
  if (V.ph === 'question' && q && q.ind) q.ind = q.ind.slice(0, Math.max(1, Math.floor((Date.now() - V.debut) / (q.pas * 1000)) + 2));
  return { total: n, vue: V.vue, moi: V.P[i] || null, rep: r && r.n === V.n ? r.c : -1 };
}

/** La première réponse est définitive. ms : temps mesuré par le téléphone, contrôlé ici. */
function salleRepond_(c, code, o) {
  var i = Number(o.i), t = Date.now(), km = salleCle_(code, 'm'), kv = salleCle_(code, 'v'), kr = salleCle_(code, 'r' + i), a = c.getAll([km, kv, kr]), x = Number(o.c), ms = Number(o.ms);
  if (!a[km] || !a[kv]) return { err: 'La partie est introuvable.' };
  var j = JSON.parse(a[km]).J[i], V = JSON.parse(a[kv]), d = a[kr] ? JSON.parse(a[kr]) : null;
  if (!j || !j.p || j.p !== o.pid) return { err: 'Vous n’êtes pas dans cette partie.' };
  if (V.ph !== 'question' || V.n !== Number(o.n)) return { err: 'La question est terminée.' };
  if ([0, 1, 2, 3].indexOf(x) < 0) return { err: 'Réponse non reconnue.' };
  if (d && d.n === V.n) return { ok: true, c: d.c };
  if (t < V.debut - 500) return { err: 'Attendez le départ.' };
  if (t > V.fin + SALLE.GRACE) return { err: 'Temps écoulé.' };
  var reel = Math.max(0, t - V.debut);
  if (!isFinite(ms)) ms = reel;
  ms = Math.min(Math.max(ms, reel - 8000, 0), reel, V.fin - V.debut - 1);
  c.put(kr, JSON.stringify({ n: V.n, c: x, ms: Math.round(ms) }), 3600);
  return { ok: true, c: x };
}

/* ---------- Contenu ajouté par l'administrateur ---------- */
/*
 * L'onglet « Contenu » de la feuille Google garde une ligne par élément.
 * L'administrateur se fait reconnaître avec le code du modérateur (menu Quiz biblique de la feuille).
 * Seuls les éléments « publié » et « masqué » partent vers l'application ; les brouillons restent ici.
 */
var F_CONTENU = 'Contenu', ENTETE_C = ['N°', 'Type', 'État', 'Catégorie', 'Niveau', 'Thème', 'Question ou titre', 'Bonne réponse ou description', 'Mauvaise 1', 'Mauvaise 2', 'Mauvaise 3', 'Indice 1 (4 points)', 'Indice 2 (3 points)', 'Indice 3 (2 points)', 'Indice 4 (1 point)', 'Référence', 'Repère', 'Verset', 'Questions choisies', 'Modifié le'];
var TYPES_C = { q: 'Question', d: 'Devinette', v: 'Verset', s: 'Questionnaire' }, ETATS_C = { publie: 'publié', brouillon: 'brouillon', masque: 'masqué', supprime: 'supprimé' };
var THEMES_C = ['Question', 'Devinette', 'Histoire', 'Parabole', 'Âge', 'Verset', 'Foi'];

/** Ce que l'application vient chercher. Avec la même version, la réponse est presque vide. */
function contenu_(o) {
  var c = CacheService.getScriptCache(), v = c.get('C|v') || PropertiesService.getScriptProperties().getProperty('CONTENU_V') || '0', n = Number(c.get('C|n') || 0), t = '', i, m;
  if (String(o.v) === v) return { v: v, pareil: true };
  if (n && c.get('C|v')) {
    var cles = []; for (i = 0; i < n; i++) cles.push('C|' + i);
    m = c.getAll(cles); if (cles.every(function (k) { return m[k]; })) return { v: v, l: JSON.parse(cles.map(function (k) { return m[k]; }).join('')) };
  }
  return contenuPrepare_(c, contenuLis_());
}
function contenuPrepare_(c, L) {
  var v = PropertiesService.getScriptProperties().getProperty('CONTENU_V') || '0', l = L.filter(function (x) { return x.e === 'publie' || x.e === 'masque'; }).map(function (x) { return x.e === 'masque' ? { id: x.id, t: x.t, e: x.e } : x; }).concat(prieresPubliques_()), t = JSON.stringify(l), o = {}, n = 0;
  // Une case de mémoire est limitée à 100 Ko : on découpe.
  for (var i = 0; i < t.length; i += 30000) o['C|' + n++] = t.substr(i, 30000);
  o['C|n'] = String(n); o['C|v'] = v; c.putAll(o, 21600);
  return { v: v, l: l };
}

function contenuFeuille_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), f = ss.getSheetByName(F_CONTENU);
  if (!f) {
    f = ss.insertSheet(F_CONTENU);
    f.getRange(1, 1, 1, ENTETE_C.length).setValues([ENTETE_C]).setFontWeight('bold').setBackground('#000000').setFontColor('#F2B705');
    f.setFrozenRows(1);
  }
  return f;
}
function contenuCle_(o, valeur) { for (var k in o) if (o[k] === valeur) return k; return ''; }
function contenuLis_() {
  var f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(F_CONTENU), n = f ? f.getLastRow() - 1 : 0;
  if (n < 1) return [];
  return f.getRange(2, 1, n, ENTETE_C.length).getDisplayValues().map(function (l) {
    var x = { id: l[0], t: contenuCle_(TYPES_C, l[1]), e: contenuCle_(ETATS_C, l[2]) || 'brouillon', cat: l[3] === 'Enfants' ? 'E' : 'J', niv: Number(l[4]) || 1, th: l[5], txt: l[6], a: l[7], x: [l[8], l[9], l[10]], ind: [l[11], l[12], l[13], l[14]], ref: l[15], r: l[16], v: l[17], l: l[18] ? l[18].split(' ') : [], d: l[19] };
    // Une ligne modifiée à la main et devenue incomplète n'est pas publiée.
    if (x.e === 'publie' && contenuDefaut_(x)) x.e = 'brouillon';
    return x;
  }).filter(function (x) { return x.id && x.t; });
}
function contenuLigne_(x) {
  var i = x.ind || [], m = x.x || [], court = x.e === 'masque' || x.e === 'supprime';
  return [x.id, TYPES_C[x.t], ETATS_C[x.e], court && !x.txt ? '' : x.cat === 'E' ? 'Enfants' : 'Jeunes', x.niv || '', x.th, x.txt, x.a, m[0], m[1], m[2], i[0], i[1], i[2], i[3], x.ref, x.r, x.v, (x.l || []).join(' '), Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd HH:mm')].map(function (v) {
    // Un texte qui commence par = serait pris pour une formule.
    return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').replace(/^[\s=]+/, '').trim().slice(0, 3000);
  });
}

/** Renvoie ce qui manque, ou '' si l'élément est complet. */
function contenuDefaut_(x) {
  function vide(t) { return !String(t || '').trim(); }
  if (!TYPES_C[x.t]) return 'Type inconnu.';
  if (x.t !== 'v' && x.cat !== 'E' && x.cat !== 'J') return 'Choisissez la catégorie.';
  if (x.t === 's') return vide(x.txt) ? 'Donnez un titre.' : !x.l || x.l.length < 3 ? 'Choisissez au moins trois questions.' : x.l.length > 60 ? 'Un questionnaire a 60 questions au plus.' : '';
  if (!/^([1-9]|[1-5]\d|6[0-6])\.[1-9]\d{0,2}\.[1-9]\d{0,2}$/.test(String(x.r)) || vide(x.ref) || vide(x.v)) return 'Indiquez une référence biblique valable.';
  if (x.t === 'v') return '';
  if (vide(x.a)) return 'Écrivez la bonne réponse.';
  var ch = [x.a].concat(x.x || []).map(function (t) { return String(t || '').trim().toLowerCase(); });
  if (ch.length !== 4 || ch.some(function (t) { return !t; })) return 'Écrivez les trois mauvaises réponses.';
  if (ch.some(function (t, i) { return ch.indexOf(t) !== i; })) return 'Les quatre réponses doivent être différentes.';
  if (x.t === 'd') return !x.ind || x.ind.length !== 4 || x.ind.some(vide) ? 'Écrivez les quatre indices.' : '';
  if (vide(x.txt)) return 'Écrivez la question.';
  if (THEMES_C.indexOf(x.th) < 0) return 'Choisissez le thème.';
  return [1, 2, 3, 4].indexOf(Number(x.niv)) < 0 ? 'Choisissez la difficulté.' : '';
}

function admin_(c, o) {
  var juste = PropertiesService.getScriptProperties().getProperty('CODE_MODERATEUR'), n = Number(c.get('C|essais') || 0);
  if (!juste) return { err: 'Aucun code n’est encore créé. Dans la feuille Google : menu Quiz biblique, puis Installer.' };
  if (n >= 10) return { err: 'Trop d’essais. Attendez dix minutes.', refuse: true };
  if (String(o.code || '').trim().toUpperCase() !== juste) { c.put('C|essais', String(n + 1), 600); return { err: 'Code incorrect.', refuse: true }; }
  if (o.quoi === 'liste') return adminListe_();
  if (o.quoi === 'pasteur' || o.quoi === 'priere') return salleVerrou_(function () { return adminPasteurs_(c, o); });
  if (o.quoi !== 'ecrire' || !Array.isArray(o.l) || !o.l.length || o.l.length > 100) return { err: 'Demande non reconnue.' };
  return salleVerrou_(function () { return contenuEcrit_(c, o.l); });
}

/** Tout est vérifié avant d'écrire : soit tout passe, soit rien. */
function contenuEcrit_(c, l) {
  var L = contenuLis_(), rang = {}, max = 0, faits = [], i, x, e, neufs = [];
  L.forEach(function (x, i) { rang[x.id] = x; max = Math.max(max, Number((/^N[QDVS](\d+)$/.exec(x.id) || [])[1] || 0)); });
  for (i = 0; i < l.length; i++) {
    x = l[i] || {};
    if (!TYPES_C[x.t] || !ETATS_C[x.e]) return { err: 'Élément non reconnu.', rang: i };
    if (x.id && !/^(N[QDVS]\d{1,6}|[EJ][1-4]-\d{2,3}|F[EJ]-\d{2})$/.test(x.id)) return { err: 'Numéro non reconnu.', rang: i };
    if (/^N/.test(x.id || '') && !rang[x.id]) return { err: 'Cet élément n’existe plus.', rang: i };
    if (!x.id && (x.e === 'masque' || x.e === 'supprime')) return { err: 'Élément non reconnu.', rang: i };
    if (x.e === 'publie' && (e = contenuDefaut_(x))) return { err: e, rang: i };
    if (x.e === 'brouillon' && !x.txt && !x.a && !x.ref) return { err: 'Ce brouillon est vide.', rang: i };
    if (x.t === 's' && (x.l || []).some(function (k) { return !/^[A-Z]+\d*-?\d+$/.test(k); })) return { err: 'Question choisie non reconnue.', rang: i };
  }
  var f = contenuFeuille_(), ids = f.getLastRow() > 1 ? f.getRange(2, 1, f.getLastRow() - 1, 1).getDisplayValues().map(function (r) { return r[0]; }) : [];
  l.forEach(function (x) {
    var id = x.id || 'N' + x.t.toUpperCase() + (++max), y = {}, k; for (k in x) y[k] = x[k]; y.id = id;
    var ligne = contenuLigne_(y), r = ids.indexOf(id); faits.push(id);
    if (r >= 0) f.getRange(r + 2, 1, 1, ENTETE_C.length).setNumberFormat('@').setValues([ligne]); else { ids.push(id); neufs.push(ligne); }
  });
  if (neufs.length) f.getRange(f.getLastRow() + 1, 1, neufs.length, ENTETE_C.length).setNumberFormat('@').setValues(neufs);
  SpreadsheetApp.flush();
  var p = PropertiesService.getScriptProperties(); p.setProperty('CONTENU_V', String(Number(p.getProperty('CONTENU_V') || 0) + 1));
  L = contenuLis_(); contenuPrepare_(c, L);
  var R = adminListe_(); R.faits = faits; return R;
}

/* ---------- Pasteurs et prières ---------- */
/*
 * L'administrateur invite un pasteur : une ligne dans l'onglet « Pasteurs », avec un code personnel.
 * Le pasteur écrit ses prières, onglet « Prières ». Il ne voit et ne modifie que les siennes.
 * Selon le réglage du pasteur, une prière paraît aussitôt ou attend l'accord de l'administrateur.
 */
var F_PASTEURS = 'Pasteurs', ENTETE_PA = ['N°', 'Nom', 'Église', 'Code personnel', 'État', 'Parution', 'Ajouté le'];
var F_PRIERES = 'Prières', ENTETE_PR = ['N°', 'État', 'Pasteur', 'Signature', 'Église', 'Titre', 'Prière', 'Thème', 'Référence', 'Repère', 'Verset', 'Paraît le', 'Priée', 'Mot de l’administrateur', 'Modifiée le'];
var ETATS_PR = { publie: 'publiée', attente: 'à valider', brouillon: 'brouillon', supprime: 'supprimée' };
var THEMES_PR = ['Adoration', 'Reconnaissance', 'Pardon', 'Famille', 'Enfants', 'Santé', 'Paix', 'Travail et études', 'Église', 'Épreuve'];

function tableLis_(nom, large) { var f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nom), n = f ? f.getLastRow() - 1 : 0; return n > 0 ? f.getRange(2, 1, n, large).getDisplayValues() : []; }
function tableFeuille_(nom, entete) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), f = ss.getSheetByName(nom);
  if (!f) { f = ss.insertSheet(nom); f.getRange(1, 1, 1, entete.length).setValues([entete]).setFontWeight('bold').setBackground('#000000').setFontColor('#F2B705'); f.setFrozenRows(1); }
  return f;
}
function tableEcrit_(nom, entete, rang, ligne) {
  var f = tableFeuille_(nom, entete); f.getRange((rang < 0 ? f.getLastRow() : rang + 1) + 1, 1, 1, entete.length).setNumberFormat('@').setValues([ligne.map(function (v) { return String(v === undefined || v === null ? '' : v).replace(/^[\s=]+/, '').trim().slice(0, 3000); })]);
}
function jourUtc_() { return Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd HH:mm'); }
function pasteursLis_() { return tableLis_(F_PASTEURS, ENTETE_PA.length).map(function (l, i) { return { id: l[0], nom: l[1], eglise: l[2], code: l[3], actif: l[4] === 'actif', direct: l[5] === 'directe', d: l[6], rang: i }; }).filter(function (p) { return p.id; }); }
function prieresLis_() {
  return tableLis_(F_PRIERES, ENTETE_PR.length).map(function (l, i) { return { id: l[0], t: 'p', e: contenuCle_(ETATS_PR, l[1]) || 'brouillon', pa: l[2], nom: l[3], eglise: l[4], titre: l[5], txt: l[6], th: l[7], ref: l[8], r: l[9], v: l[10], du: l[11], n: Number(l[12]) || 0, mot: l[13], d: l[14], rang: i }; }).filter(function (x) { return x.id; });
}
function priereEcrit_(x) { tableEcrit_(F_PRIERES, ENTETE_PR, x.rang === undefined ? -1 : x.rang, [x.id, ETATS_PR[x.e], x.pa, x.nom, x.eglise, x.titre, x.txt, x.th, x.ref, x.r, x.v, x.du, x.n || 0, x.mot, Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd HH:mm:ss')]); }
/** Ce que l'application reçoit : ni brouillon, ni mot de l'administrateur. */
function prieresPubliques_() { return prieresLis_().filter(function (x) { return x.e === 'publie'; }).map(function (x) { return { id: x.id, t: 'p', e: 'publie', nom: x.nom, eglise: x.eglise, titre: x.titre, txt: x.txt, th: x.th, ref: x.ref, r: x.r, v: x.v, du: x.du }; }); }
function contenuChange_(c) { SpreadsheetApp.flush(); var p = PropertiesService.getScriptProperties(); p.setProperty('CONTENU_V', String(Number(p.getProperty('CONTENU_V') || 0) + 1)); contenuPrepare_(c, contenuLis_()); }
function numeroSuivant_(l, lettre) { return lettre + (l.reduce(function (m, x) { return Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0); }, 0) + 1); }
function priereDefaut_(x) {
  if (!String(x.titre || '').trim()) return 'Donnez un titre.';
  if (String(x.txt || '').trim().length < 20) return 'Écrivez la prière.';
  if (String(x.txt).length > 2500) return 'La prière est trop longue : 2 500 caractères au plus.';
  if (THEMES_PR.indexOf(x.th) < 0) return 'Choisissez le thème.';
  if (x.ref && !(/^([1-9]|[1-5]\d|6[0-6])\.[1-9]\d{0,2}\.[1-9]\d{0,2}$/.test(String(x.r)) && x.v)) return 'Référence biblique non reconnue.';
  return x.du && !/^20\d\d-[01]\d-[0-3]\d$/.test(x.du) ? 'Date non reconnue.' : '';
}

/** Actions de l'administrateur sur les pasteurs et leurs prières. */
function adminPasteurs_(c, o) {
  var L = pasteursLis_(), x = o.x || {}, p = L.filter(function (y) { return y.id === x.id; })[0], brut, i, code = '';
  if (o.quoi === 'pasteur') {
    var nom = String(x.nom || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (x.id && !p) return { err: 'Ce pasteur n’existe plus.' };
    if (nom.length < 2) return { err: 'Écrivez le nom du pasteur.' };
    if (!p || x.neuf) { brut = Utilities.getUuid().replace(/-/g, ''); for (i = 0; i < 10; i++) code += 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'.charAt(parseInt(brut.substr(i * 2, 2), 16) % 31); code = 'P-' + code; } else code = p.code;
    tableEcrit_(F_PASTEURS, ENTETE_PA, p ? p.rang : -1, [p ? p.id : numeroSuivant_(L, 'PA'), nom, String(x.eglise || '').replace(/\s+/g, ' ').trim().slice(0, 80), code, x.actif === false ? 'arrêté' : 'actif', x.direct ? 'directe' : 'à valider', p ? p.d : jourUtc_()]);
    SpreadsheetApp.flush();
  } else {
    var r = prieresLis_().filter(function (y) { return y.id === x.id; })[0];
    if (!r || ['publie', 'brouillon', 'supprime'].indexOf(x.e) < 0) return { err: 'Cette prière n’existe plus.' };
    // Relue pendant que le pasteur la modifiait : on ne publie pas un texte que l'administrateur n'a pas vu.
    if (x.e === 'publie' && x.d !== r.d) return { err: 'Cette prière vient d’être modifiée. Relisez-la.', relire: true };
    if (x.e === 'publie' && priereDefaut_(r)) return { err: priereDefaut_(r) };
    r.e = x.e; r.mot = x.e === 'publie' ? '' : String(x.mot || '').slice(0, 300); if (x.e === 'publie' && !r.du) r.du = jourUtc_().slice(0, 10);
    priereEcrit_(r); contenuChange_(c);
  }
  return adminListe_();
}
function adminListe_() { return { v: PropertiesService.getScriptProperties().getProperty('CONTENU_V') || '0', l: contenuLis_(), P: pasteursLis_(), R: prieresLis_().filter(function (x) { return x.e !== 'supprime' && x.e !== 'brouillon'; }) }; }

/** Espace du pasteur, reconnu par son code personnel. */
function pasteur_(c, o) {
  var n = Number(c.get('C|essaisP') || 0), code = String(o.code || '').trim().toUpperCase(), p;
  if (n >= 30) return { err: 'Trop d’essais. Attendez dix minutes.', refuse: true };
  p = /^P-[A-Z0-9]{10}$/.test(code) && pasteursLis_().filter(function (y) { return y.code === code; })[0];
  if (!p) { c.put('C|essaisP', String(n + 1), 600); return { err: 'Code incorrect.', refuse: true }; }
  if (!p.actif) return { err: 'Cet accès a été arrêté. Contactez l’administrateur.', refuse: true };
  function rend() { return { moi: { nom: p.nom, eglise: p.eglise, direct: p.direct }, R: prieresLis_().filter(function (x) { return x.pa === p.id && x.e !== 'supprime'; }) }; }
  if (o.quoi === 'liste') return rend();
  if (o.quoi !== 'ecrire') return { err: 'Demande non reconnue.' };
  return salleVerrou_(function () {
    var x = o.x || {}, L = prieresLis_(), r = x.id ? L.filter(function (y) { return y.id === x.id && y.pa === p.id && y.e !== 'supprime'; })[0] : null, avant = r && r.e, e;
    if (x.id && !r) return { err: 'Cette prière n’existe plus.' };
    if (x.e === 'supprime') { if (!r) return { err: 'Cette prière n’existe plus.' }; r.e = 'supprime'; }
    else {
      e = x.e === 'propose' ? priereDefaut_(x) : String(x.titre || x.txt || '').trim() ? '' : 'Ce brouillon est vide.'; if (e) return { err: e };
      if (!r && L.filter(function (y) { return y.pa === p.id && y.e !== 'supprime'; }).length >= 400) return { err: 'Vous avez déjà 400 prières. Supprimez-en d’abord.' };
      r = { id: r ? r.id : numeroSuivant_(L, 'NP'), rang: r ? r.rang : undefined, n: r ? r.n : 0, pa: p.id, nom: p.nom, eglise: p.eglise, titre: String(x.titre || '').slice(0, 80), txt: String(x.txt || '').slice(0, 2500), th: x.th, ref: String(x.ref || '').slice(0, 60), r: x.r, v: x.v, du: /^20\d\d-[01]\d-[0-3]\d$/.test(x.du) ? x.du : '', mot: '', e: x.e === 'propose' ? p.direct ? 'publie' : 'attente' : 'brouillon' };
      if (r.e === 'publie' && !r.du) r.du = jourUtc_().slice(0, 10);
    }
    priereEcrit_(r); if (r.e === 'publie' || avant === 'publie') contenuChange_(c); else SpreadsheetApp.flush();
    var f = rend(); f.etat = r.e; return f;
  });
}

/** « J'ai prié » : seul le numéro de la prière arrive ici. Sans numéro, on lit seulement les totaux. */
function prie_(c, o) {
  function totaux(L) { var m = {}; L.forEach(function (x) { if (x.e === 'publie') m[x.id] = x.n; }); c.put('C|prie', JSON.stringify(m), 300); return { n: m }; }
  if (!o.id) { var t = c.get('C|prie'); return t ? { n: JSON.parse(t) } : totaux(prieresLis_()); }
  return salleVerrou_(function () {
    var L = prieresLis_(), x = L.filter(function (y) { return y.id === o.id && y.e === 'publie'; })[0], recent = Number(c.get('C|prieMin') || 0);
    // Une limite par minute évite qu'un script gonfle le compteur.
    if (x && recent < 120) { c.put('C|prieMin', String(recent + 1), 60); x.n++; tableFeuille_(F_PRIERES, ENTETE_PR).getRange(x.rang + 2, 13).setValue(String(x.n)); }
    return totaux(L);
  });
}

/* ==================================================================================================
 * 4. LA PROGRESSION QUI SUIT LA PERSONNE
 * Le téléphone chiffre la progression avec un code personnel que ce serveur ne reçoit jamais.
 * Ici, on ne garde que du texte illisible, rangé sous un numéro. Onglet « Progressions ».
 */
var F_PROG = 'Progressions', ENTETE_PG = ['Numéro', 'Version', 'Dernière utilisation', 'Texte chiffré 1', 'Texte chiffré 2', 'Texte chiffré 3', 'Texte chiffré 4'];
var PROG = { BLOC: 45000, MAX: 180000, LIGNES: 8000, OUBLI: 730, CREATIONS: 120, ECRITURES: 12 };

function progLignes_() { var f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(F_PROG), n = f ? f.getLastRow() - 1 : 0; return n > 0 ? f.getRange(2, 1, n, 3).getValues() : []; }
function progRang_(L, id) { for (var i = 0; i < L.length; i++) if (String(L[i][0]) === id) return i; return -1; }
function progTexte_(rang) { return tableFeuille_(F_PROG, ENTETE_PG).getRange(rang + 2, 4, 1, 4).getValues()[0].join(''); }

function progres_(c, o) {
  var id = String(o.id || ''), v = Number(o.v) || 0, cle = 'G|' + id, memo;
  if (!/^[0-9a-f]{64}$/.test(id)) return { err: 'Demande non reconnue.' };
  if (o.quoi === 'lire') {
    memo = c.get(cle); if (v && memo === String(v)) return { v: v };
    var L = progLignes_(), r = progRang_(L, id); if (r < 0) return { absent: true };
    memo = Number(L[r][1]); c.put(cle, String(memo), 21600);
    if (v === memo) return { v: v };
    // Relu sous verrou : le texte et sa version doivent aller ensemble.
    return salleVerrou_(function () { var K = progLignes_(), q = progRang_(K, id); return q < 0 ? { absent: true } : { v: Number(K[q][1]), d: progTexte_(q) }; });
  }
  if (o.quoi === 'efface') return salleVerrou_(function () {
    var L = progLignes_(), r = progRang_(L, id);
    if (r >= 0) { tableFeuille_(F_PROG, ENTETE_PG).getRange(r + 2, 1, 1, 7).setValues([['', '', '', '', '', '', '']]); SpreadsheetApp.flush(); }
    c.remove(cle); return { ok: true };
  });
  if (o.quoi !== 'ecrire') return { err: 'Demande non reconnue.' };
  var d = String(o.d || '');
  if (d.length > PROG.MAX) return { err: 'Cette progression est trop grande pour être enregistrée en ligne.' };
  if (!/^[A-Za-z0-9+\/]{40,}={0,2}$/.test(d)) return { err: 'Demande non reconnue.' };
  var n = Number(c.get('GN|' + id) || 0); if (n >= PROG.ECRITURES) return { err: 'Trop d’enregistrements à la fois. Nouvel essai bientôt.' };
  c.put('GN|' + id, String(n + 1), 60);
  return salleVerrou_(function () {
    var L = progLignes_(), r = progRang_(L, id), jours = Math.floor(Date.now() / 864e5), neuf = r < 0, i, m, f;
    if (neuf && v) return { absent: true };
    if (!neuf && Number(L[r][1]) !== v) return { conflit: true, v: Number(L[r][1]), d: progTexte_(r) };
    f = tableFeuille_(F_PROG, ENTETE_PG);
    if (neuf) {
      m = Number(c.get('GC') || 0); if (m >= PROG.CREATIONS) return { err: 'Beaucoup de demandes en ce moment. Réessayez dans dix minutes.' };
      c.put('GC', String(m + 1), 600);
      // Une place libre, ou celle d'une progression oubliée depuis deux ans.
      for (i = 0; i < L.length && r < 0; i++) if (!L[i][0] || jours - Number(L[i][2]) > PROG.OUBLI) r = i;
      if (r < 0) { if (L.length >= PROG.LIGNES) return { err: 'Il n’y a plus de place pour de nouvelles progressions.' }; r = L.length; }
    }
    var t = [0, 1, 2, 3].map(function (k) { return d.slice(k * PROG.BLOC, (k + 1) * PROG.BLOC); });
    // Le format texte évite que Google Sheets prenne un contenu commençant par « + » pour une formule.
    f.getRange(r + 2, 1, 1, 7).setNumberFormat('@').setValues([[id, String(v + 1), String(jours)].concat(t)]); SpreadsheetApp.flush();
    c.put(cle, String(v + 1), 21600); return { v: v + 1 };
  });
}

/* ==================================================================================================
 * 5. LE DÉFI : LA BIBLE EN 365 JOURS
 * Une ligne par participant, sous un numéro tiré au hasard : jour du départ, chapitres et jours lus.
 * Le prénom n'est gardé que pour les personnes entrées dans un groupe, et seuls ses membres le voient.
 * Onglets « Défi » et « Groupes ».
 */
var F_DEFI = 'Défi', ENTETE_DE = ['Numéro', 'Départ', 'Chapitres lus', 'Jours complets', 'Dernier passage', 'Groupe', 'Prénom'];
var F_GROUPES = 'Groupes', ENTETE_GR = ['Code', 'Nom', 'Créé le', 'Responsable'];
var DEFI = { LIGNES: 9000, OUBLI: 400, GROUPE: 60, CREATIONS: 60, ECRITURES: 12, LETTRES: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' };

function defiLis_() { return tableLis_(F_DEFI, ENTETE_DE.length); }
function defiRang_(L, id) { for (var i = 0; i < L.length; i++) if (L[i][0] === id) return i; return -1; }
function defiGroupe_(code) { var L = tableLis_(F_GROUPES, ENTETE_GR.length); for (var i = 0; i < L.length; i++) if (L[i][0] === code) return { rang: i, nom: L[i][1], chef: L[i][3] }; return null; }
function defiTotal_(c, L) {
  var t = L ? null : c.get('DT'); if (t) return JSON.parse(t);
  L = L || defiLis_(); t = { p: 0, c: 0 };
  L.forEach(function (l) { if (l[0]) { t.p++; t.c += Number(l[2]) || 0; } });
  c.put('DT', JSON.stringify(t), 300); return t;
}
/** Ce que voit un membre : jamais les numéros des autres, qui servent de clé. */
function defiMembres_(L, code, id, g) {
  return { code: code, nom: g.nom, chef: g.chef === id, l: L.filter(function (l) { return l[0] && l[5] === code; }).map(function (l) { return { nom: l[6], n: Number(l[2]) || 0, j: Number(l[3]) || 0, moi: l[0] === id ? 1 : 0, r: defiRepere_(l[0]) }; }) };
}
/** Un repère court, qui désigne un membre sans révéler son numéro. */
function defiRepere_(id) { var h = 7; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 2147483647; return h.toString(36); }
function defiEcrit_(L, r, l) { L[r] = l; tableEcrit_(F_DEFI, ENTETE_DE, r, l); }

function defi_(c, o) {
  var id = String(o.id || '');
  if (o.quoi === 'total') return { t: defiTotal_(c) };
  if (!/^[0-9a-f]{32}$/.test(id)) return { err: 'Demande non reconnue.' };
  var k = Number(c.get('DN|' + id) || 0); if (k >= DEFI.ECRITURES) return { err: 'Trop de demandes à la fois. Réessayez dans une minute.' };
  c.put('DN|' + id, String(k + 1), 60);
  return salleVerrou_(function () {
    var L = defiLis_(), r = defiRang_(L, id), jour = Math.floor(Date.now() / 864e5), code, g, i, n, nom;
    if (o.quoi === 'efface') { if (r >= 0) { defiEcrit_(L, r, ['', '', '', '', '', '', '']); SpreadsheetApp.flush(); } return { ok: true, t: defiTotal_(c, L) }; }
    var d = Math.floor(Number(o.d)), ch = Math.floor(Number(o.n)), js = Math.floor(Number(o.j));
    if (!(d > 20000 && Math.abs(d - jour) < 800 && ch >= 0 && ch <= 1189 && js >= 0 && js <= 365)) return { err: 'Demande non reconnue.' };
    if (r < 0) {
      n = Number(c.get('DC') || 0); if (n >= DEFI.CREATIONS * 5) return { err: 'Beaucoup de demandes en ce moment. Réessayez dans dix minutes.' };
      c.put('DC', String(n + 1), 600);
      for (i = 0; i < L.length && r < 0; i++) if (!L[i][0] || jour - Number(L[i][4]) > DEFI.OUBLI) r = i;
      if (r < 0) { if (L.length >= DEFI.LIGNES) return { err: 'Il n’y a plus de place pour de nouveaux participants.' }; r = L.length; }
      L[r] = [id, '', '', '', '', '', ''];
    }
    var l = [id, String(d), String(ch), String(js), String(jour), L[r][5] || '', L[r][6] || ''];
    if (o.quoi === 'creer' || o.quoi === 'entrer') { nom = salleNom_(o.nom); if (!nom) return { err: 'Écrivez votre prénom.' }; }
    if (o.quoi === 'creer') {
      var titre = String(o.titre || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); if (!titre) return { err: 'Donnez un nom au groupe.' };
      n = Number(c.get('DG') || 0); if (n >= DEFI.CREATIONS) return { err: 'Beaucoup de demandes en ce moment. Réessayez dans dix minutes.' }; c.put('DG', String(n + 1), 600);
      do { code = ''; for (i = 0; i < 6; i++) code += DEFI.LETTRES.charAt(Math.floor(Math.random() * 32)); } while (defiGroupe_(code));
      tableEcrit_(F_GROUPES, ENTETE_GR, -1, [code, titre, jourUtc_(), id]); l[5] = code; l[6] = nom;
    } else if (o.quoi === 'entrer') {
      code = String(o.code || '').toUpperCase(); n = Number(c.get('DE') || 0); if (n >= 200) return { err: 'Beaucoup de demandes en ce moment. Réessayez dans dix minutes.' };
      if (!/^[A-Z2-9]{6}$/.test(code) || !defiGroupe_(code)) { c.put('DE', String(n + 1), 600); return { err: 'Ce code de groupe n’existe pas. Vérifiez chaque caractère.' }; }
      var autres = L.filter(function (x) { return x[0] && x[0] !== id && x[5] === code; });
      if (autres.length >= DEFI.GROUPE) return { err: 'Ce groupe est complet.' };
      if (autres.some(function (x) { return salleCleNom_(x[6]) === salleCleNom_(nom); })) return { err: 'Ce prénom est déjà pris dans le groupe. Ajoutez une initiale.' };
      l[5] = code; l[6] = nom;
    } else if (o.quoi === 'quitter') { l[5] = ''; l[6] = ''; }
    else if (o.quoi === 'retirer') {
      g = l[5] && defiGroupe_(l[5]); if (!g || g.chef !== id) return { err: 'Seul le responsable du groupe peut retirer un membre.' };
      for (i = 0; i < L.length; i++) if (L[i][5] === l[5] && L[i][0] !== id && defiRepere_(L[i][0]) === o.r) defiEcrit_(L, i, L[i].slice(0, 5).concat(['', '']));
    } else if (o.quoi !== 'maj') return { err: 'Demande non reconnue.' };
    if (l.join('|') !== (L[r] || []).join('|')) { defiEcrit_(L, r, l); SpreadsheetApp.flush(); }
    g = l[5] ? defiGroupe_(l[5]) : null;
    return { ok: true, t: defiTotal_(c, L), g: g ? defiMembres_(L, l[5], id, g) : null };
  });
}
