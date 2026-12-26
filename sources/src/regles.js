/* ---------- Règles du jeu en groupe : tours, barrage, finale. Aucun affichage ici ---------- */
var REGLES = (function () {
/* S.ph : salon -> question -> reponse -> (bilan) -> question ... -> podium. S.st : tour, barrage, finale. */
var PREPARATION_MS = 5000;   // compte à rebours avant l'affichage de la question
var GRACE_MS = 2500;         // délai accepté pour les connexions lentes
var MAX_DEVINETTES = 15;     // la finale s'arrête au plus tard ici
var MAX_BARRAGES = 3;
var NIVEAUX = { 1: [1, 1, 2], 2: [2, 2], 3: [3, 3] }; // ensuite [3, 4]

function nouvellePartie_(o) {
  return {
    cat: o.cat === 'J' ? 'J' : 'E',
    aff: ['complet', 'choix', 'lettres'].indexOf(o.aff) >= 0 ? o.aff : 'complet',
    auto: !!o.auto, strict: false,
    dur: borne_(o.dur, 5, 120, 20), ind: borne_(o.ind, 3, 30, 7), cible: borne_(o.cible, 4, 40, 12),
    ph: 'salon', st: 'tour', tour: 1, k: 0, n: 0, dev: 0, barr: 0, places: 0,
    J: [], Q: null, res: null, suite: 'question', msg: '', v: 1
  };
}

function borne_(x, min, max, defaut) {
  x = Number(x);
  return isFinite(x) && x > 0 ? Math.max(min, Math.min(max, Math.round(x))) : defaut;
}

function enVie_(S) { return S.J.filter(function (j) { return j.vie === 'jeu'; }); }

/** Joueurs dont la réponse compte pour la question en cours. */
function concernes_(S) {
  return S.J.filter(function (j) { return j.vie === (S.st === 'barrage' ? 'barrage' : 'jeu'); });
}

function commence_(S) {
  if (S.J.length < 2) return 'Il faut au moins deux joueurs.';
  if (S.J.length <= 3) { S.st = 'finale'; S.msg = 'Trois joueurs ou moins : on passe directement à la finale.'; }
  return '';
}

function niveau_(S) {
  if (S.st === 'finale') return 'F';
  if (S.st === 'barrage') return 3;
  return (NIVEAUX[S.tour] || [3, 4])[S.k];
}

function dureeMs_(S) { return (S.st === 'finale' ? S.ind * 4 : S.dur) * 1000; }

/** q : {id, q, choix[4], b (indice de la bonne réponse), r, ind[4] pour la finale} */
function poseQuestion_(S, q, maintenant) {
  S.n++; if (S.st === 'finale') S.dev++;
  S.Q = q; S.Q.debut = maintenant + PREPARATION_MS; S.Q.fin = S.Q.debut + dureeMs_(S);
  S.ph = 'question'; S.res = null; S.msg = '';
}

/** rep : { pid: {c: choix, ms: durée} } */
function resous_(S, rep) {
  var b = S.Q.b, nb = [0, 0, 0, 0], justes = [], sortis = [], conc = concernes_(S);
  S.J.forEach(function (j) {
    var a = rep[j.p];
    j.der = a ? { c: a.c, ok: a.c === b, ms: a.ms } : null;
    if (a) nb[a.c]++;
  });
  conc.forEach(function (j) { if (j.der && j.der.ok) justes.push(j); });
  justes.sort(function (x, y) { return x.der.ms - y.der.ms; });
  S.res = { nb: nb, justes: justes.map(function (j) { return j.nom; }), sortis: [], gain: 0, gagnant: '', st: S.st, tour: S.tour, k: S.k };
  S.ph = 'reponse'; S.suite = 'question'; S.msg = '';

  if (S.st === 'finale') resousFinale_(S, justes);
  else {
    justes.forEach(function (j) { j.pts++; j.t += j.der.ms; });
    if (S.st === 'barrage') resousBarrage_(S, justes); else sortis = resousTour_(S, conc);
  }
  S.res.sortis = sortis.map(function (j) { return j.nom; });
}

function resousTour_(S, conc) {
  var max = (S.tour === 1 || (S.strict && S.tour > 2)) ? 1 : 2, sortis = [];
  conc.forEach(function (j) {
    if (j.der && j.der.ok) return;
    if (++j.err >= max) { j.vie = 'sorti'; sortis.push(j); }
  });
  var reste = enVie_(S).length;
  if (reste === 3) versFinale_(S);
  else if (reste < 3) {
    S.places = 3 - reste;
    if (sortis.length <= S.places) { sortis.forEach(function (j) { j.vie = 'jeu'; }); sortis = []; versFinale_(S); }
    else {
      sortis.forEach(function (j) { j.vie = 'barrage'; });
      S.st = 'barrage'; S.barr = 0; S.suite = 'bilan';
      S.msg = 'Barrage : ' + sortis.length + ' joueurs pour ' + S.places + (S.places > 1 ? ' places' : ' place') + ' en finale. Les plus rapides à bien répondre passent.';
      sortis = [];
    }
  } else if (++S.k >= (NIVEAUX[S.tour] || [3, 4]).length) {
    S.suite = 'bilan'; S.msg = 'Fin du tour ' + S.tour + '. ' + reste + ' joueurs continuent.';
    S.tour++; S.k = 0; S.J.forEach(function (j) { j.err = 0; });
  }
  return sortis;
}

function resousBarrage_(S, justes) {
  justes.slice(0, S.places).forEach(function (j) { j.vie = 'jeu'; S.places--; });
  S.barr++;
  var pool = S.J.filter(function (j) { return j.vie === 'barrage'; });
  if (S.places > 0 && (pool.length <= S.places || S.barr >= MAX_BARRAGES)) {
    pool.sort(compare_).slice(0, S.places).forEach(function (j) { j.vie = 'jeu'; });
    S.places = 0;
  }
  if (S.places === 0) {
    S.J.forEach(function (j) { if (j.vie === 'barrage') j.vie = 'sorti'; });
    versFinale_(S);
  } else S.msg = 'Le barrage continue : encore ' + S.places + (S.places > 1 ? ' places.' : ' place.');
}

function versFinale_(S) {
  S.st = 'finale'; S.suite = 'bilan';
  S.msg = 'Finalistes : ' + enVie_(S).map(function (j) { return j.nom; }).join(', ') + '. Le premier à ' + S.cible + ' points gagne.';
}

function resousFinale_(S, justes) {
  if (justes.length) {
    var g = justes[0], zone = Math.min(3, Math.floor(g.der.ms / (S.ind * 1000)));
    S.res.gain = 4 - zone; S.res.gagnant = g.nom; g.fp += S.res.gain;
    if (g.fp >= S.cible) S.suite = 'podium';
  }
  if (S.dev >= MAX_DEVINETTES) S.suite = 'podium';
}

/** Points de finale, puis points des tours, puis rapidité. */
function compare_(x, y) { return y.fp - x.fp || y.pts - x.pts || x.t - y.t; }

function classement_(S) {
  var rang = { jeu: 0, barrage: 1, sorti: 2 };
  return S.J.filter(function (j) { return !j.tard; }).sort(function (x, y) { return rang[x.vie] - rang[y.vie] || compare_(x, y); });
}

/* Ce que tous voient. La bonne réponse et la référence n'y sont qu'à la révélation. */
function vue_(S) {
  var q = S.Q, cache = S.ph === 'question', o = {
    v: S.v, cat: S.cat, ph: S.ph, st: S.st, tour: S.tour, k: S.k + 1, nbq: (NIVEAUX[S.tour] || [3, 4]).length,
    n: S.n, dev: S.dev, aff: S.aff, msg: S.msg, cible: S.cible, total: S.J.length, reste: enVie_(S).length, suite: S.suite
  };
  if (q && (cache || S.ph === 'reponse')) {
    o.Q = { debut: q.debut, fin: q.fin, pas: S.ind, q: cache && S.aff !== 'complet' ? '' : q.q, choix: cache && S.aff === 'lettres' ? ['', '', '', ''] : q.choix };
    if (q.ind) o.Q.ind = cache && S.aff !== 'complet' ? [] : q.ind;
    if (!cache) { o.Q.b = q.b; o.Q.r = q.r; o.Q.v = q.v; }
  }
  // La manche suivante est déjà décidée : la réponse s'affiche avec la manche de sa question.
  if (S.ph === 'reponse') { o.res = S.res; o.st = S.res.st; o.tour = S.res.tour; o.k = S.res.k + 1; o.nbq = (NIVEAUX[o.tour] || [3, 4]).length; }
  if (S.ph === 'recueil') { o.mom = S.mom; o.sil = S.sil || 0; }
  if (S.ph === 'bilan' || S.ph === 'podium' || S.st === 'finale') o.cl = classement_(S).slice(0, S.ph === 'podium' ? 3 : 10).map(function (j) { return { nom: j.nom, pts: j.pts, fp: j.fp, vie: j.vie }; });
  return o;
}

/* Ce que chacun voit sur lui-même, rangé par numéro d'entrée. */
function moi_(S) {
  var P = {}, cl = S.ph === 'podium' ? classement_(S) : null;
  S.J.forEach(function (j) { P[j.p] = { nom: j.nom, vie: j.vie, pts: j.pts, fp: j.fp, err: j.err, tard: !!j.tard, der: S.ph === 'reponse' ? j.der || null : null, rang: cl ? cl.indexOf(j) + 1 : 0 }; });
  return P;
}

return { GRACE: GRACE_MS, nouvelle: nouvellePartie_, commence: commence_, niveau: niveau_, pose: poseQuestion_, resous: resous_, concernes: concernes_, enVie: enVie_, vue: vue_, moi: moi_ };
})();
