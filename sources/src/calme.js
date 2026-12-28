/* ---------- Lecture paisible ----------
   Pendant la lecture et la prière : musique coupée, aucun message de l'application, écran allumé.
   L'APK met en plus le téléphone en « Ne pas déranger » (CalmePlugin.java), un site n'en a pas le droit.
   Ce qui est affiché vient toujours de l'état réel, jamais de l'intention. */
var enCalme = false, etatC = null, verrouC = null, finEcranC = 0, DUREEC = 15 * 6e4;
function lieuCalme() { return /^#\/(bible\/\d+\/\d+|recueil|priere\/|prieres)/.test(location.hash); }
function calme() { return !!S.regl.calme && lieuCalme(); }
/* L'écran s'éteint normalement après un quart d'heure sans aucun geste. */
function eclaire() {
  clearTimeout(finEcranC); if (!enCalme) return;
  finEcranC = setTimeout(function () { ecranC(false); }, DUREEC); if (!verrouC) ecranC(true);
}
function ecranC(on) {
  if (PL.Calme) { verrouC = on ? 1 : null; PL.Calme.ecran({ allume: on }).catch(function () { verrouC = null; }); return; }
  if (!on) { if (verrouC && verrouC.release) verrouC.release(); verrouC = null; return; }
  if (!navigator.wakeLock || document.hidden) return;
  verrouC = 1; navigator.wakeLock.request('screen').then(function (v) { if (!enCalme) { v.release(); verrouC = null; return; } verrouC = v; v.addEventListener('release', function () { if (verrouC === v) verrouC = null; }); ditCalme(); }, function () { verrouC = null; ditCalme(); });
}
function accordeCalme() {
  var on = calme() && !document.hidden; if (on === enCalme) { ditCalme(); return; }
  enCalme = on; musique();
  if (on) { if (bulle) bulle.remove(); eclaire(); } else { clearTimeout(finEcranC); ecranC(false); }
  if (PL.Calme) (on ? PL.Calme.entre() : PL.Calme.sort()).then(function (r) { if (on) etatC = r; ditCalme(); }, function () { etatC = null; ditCalme(); });
  ditCalme();
}
function ditCalme() {
  var z = document.getElementById('calme'); if (!z) return;
  if (!S.regl.calme) { z.replaceChildren(); return; }
  var t = 'Musique coupée' + (verrouC ? ' et écran gardé allumé' : '') + '.';
  if (PL.Calme) {
    if (etatC && etatC.coupe) { z.replaceChildren(h('p', {}, 'Téléphone en « Ne pas déranger ». Il redevient normal quand vous quittez la lecture.')); return; }
    if (etatC && etatC.droit) { z.replaceChildren(h('p', {}, t + ' Le téléphone n’a pas accepté « Ne pas déranger ».'), B('Réessayer', function () { return PL.Calme.entre().then(function (r) { etatC = r; ditCalme(); }); }, 'second')); return; }
    z.replaceChildren(h('p', {}, t + ' Pour couper aussi les notifications du téléphone, donnez l’accès à Quiz biblique.'), B('Donner l’accès', demandeCalme, 'second')); return;
  }
  z.replaceChildren(h('p', {}, t + selon(' Les notifications du téléphone se coupent dans ses réglages.')), B('Comment faire', aideCalme, 'second'));
}
function demandeCalme() {
  feuille('Couper les notifications', [h('p', {}, 'Android ouvre une liste d’applications. Touchez Quiz biblique, activez l’accès, puis revenez ici.'), h('p', { cl: 'doux' }, 'L’application s’en sert seulement pendant la lecture et la prière. Les appels que vous avez autorisés dans « Ne pas déranger » passent toujours.')], [B('Ouvrir les réglages', function () { ferme(); return PL.Calme.demande().catch(function () { toast('Cette page n’existe pas sur ce téléphone. Utilisez le volet des réglages rapides.'); }); }), B('Plus tard', ferme, 'second')]);
}
function aideCalme() {
  var a = /android/i.test(navigator.userAgent), l = ios() ? ['Balayez depuis le coin en haut à droite de l’écran.', 'Touchez Concentration, puis Ne pas déranger.', 'Après la lecture, touchez-le de nouveau.'] : a ? ['Balayez deux fois depuis le haut de l’écran.', 'Touchez Ne pas déranger.', 'Après la lecture, touchez-le de nouveau.'] : ['Ouvrez les réglages rapides ou le centre de notifications de l’ordinateur.', 'Activez Ne pas déranger.', 'Après la lecture, désactivez-le.'];
  feuille('Mettre en « Ne pas déranger »', [h('ol', {}, l.map(function (t) { return h('li', {}, typo(t)); })), a ? h('p', { cl: 'doux' }, NATIF ? 'La dernière version de l’application Android le fait seule pendant la lecture. Téléchargez-la sur le site.' : 'L’application Android le fait seule pendant la lecture. Un site n’en a pas le droit.') : null], [B('Compris', ferme)]);
}
function interCalme() {
  var b = h('button', { cl: 'inter', type: 'button', role: 'switch', 'aria-checked': String(!!S.regl.calme), clic: function () { S.regl.calme = !S.regl.calme; if (!garde()) S.regl.calme = !S.regl.calme; b.setAttribute('aria-checked', String(!!S.regl.calme)); accordeCalme(); } }, 'Lecture paisible', h('i'));
  return b;
}
function blocCalme() { setTimeout(accordeCalme, 0); return h('div', { cl: 'paix' }, interCalme(), h('div', { id: 'calme', role: 'status' })); }
addEventListener('hashchange', function () { setTimeout(accordeCalme, 0); });
document.addEventListener('visibilitychange', function () { accordeCalme(); });
['pointerdown', 'scroll', 'keydown'].forEach(function (e) { addEventListener(e, function () { if (enCalme) eclaire(); }, { passive: true, capture: true }); });
