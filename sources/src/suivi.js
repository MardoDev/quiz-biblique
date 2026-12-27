/* ---------- Progression qui suit la personne ----------
   Un code personnel de 12 caractères relie les appareils, sans compte ni adresse e-mail.
   La progression est chiffrée sur le téléphone avec ce code : le serveur ne garde que du texte illisible,
   rangé sous un numéro calculé à partir du code. Ni l'administrateur ni Google ne peuvent la lire. */
var CLES2 = 'quiz-biblique-suivi', LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', HORS = ['v', 'regl', 'cours', 'file', 'deb', 'inst'];
var suivi = lisSuivi(), secretS = null, enCoursS = null, attenteS = null, etatS = '', finS = 0;
function lisSuivi() { try { var o = JSON.parse(localStorage.getItem(CLES2)); return o && codeBon(o.code) ? o : null; } catch (e) { return null; } }
function gardeSuivi() { try { if (suivi) localStorage.setItem(CLES2, JSON.stringify(suivi)); else localStorage.removeItem(CLES2); } catch (e) {} }
function codeBon(c) { return new RegExp('^[' + LETTRES + ']{12}$').test(c || ''); }
function netCode(t) { return String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function beauCode(c) { return c.replace(/(.{4})(?=.)/g, '$1-'); }
function suiviPossible() { return !window.APERCU && !!(window.crypto && crypto.subtle && window.TextEncoder); }
/* 256 est un multiple de 32 : chaque lettre a la même chance. */
function nouveauCode() { return [].map.call(crypto.getRandomValues(new Uint8Array(12)), function (x) { return LETTRES[x % 32]; }).join(''); }
function secret(code) {
  if (secretS && secretS.code === code) return Promise.resolve(secretS);
  var u = new TextEncoder();
  return crypto.subtle.importKey('raw', u.encode(code), 'PBKDF2', false, ['deriveBits']).then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: u.encode('quiz-biblique/suivi/1'), iterations: 200000 }, k, 512); }).then(function (b) {
    return crypto.subtle.importKey('raw', b.slice(32), 'AES-GCM', false, ['encrypt', 'decrypt']).then(function (k) { return secretS = { code: code, cle: k, id: [].map.call(new Uint8Array(b.slice(0, 32)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('') }; });
  });
}
function versB64(o) { var t = '', i; for (i = 0; i < o.length; i += 8192) t += String.fromCharCode.apply(null, o.subarray(i, i + 8192)); return btoa(t); }
function deB64(t) { return Uint8Array.from(atob(t), function (c) { return c.charCodeAt(0); }); }
function passe(o, flux) { return new Response(new Blob([o]).stream().pipeThrough(flux)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
/* Premier octet : 1 si le contenu est compressé. */
function chiffre(s, texte) {
  var o = new TextEncoder().encode(texte), z = !!window.CompressionStream, iv = crypto.getRandomValues(new Uint8Array(12));
  return (z ? passe(o, new CompressionStream('gzip')) : Promise.resolve(o)).then(function (c) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, s.cle, c); }).then(function (c) { var r = new Uint8Array(13 + c.byteLength); r[0] = z ? 1 : 0; r.set(iv, 1); r.set(new Uint8Array(c), 13); return versB64(r); });
}
function dechiffre(s, t) {
  var o = deB64(t);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.slice(1, 13) }, s.cle, o.slice(13)).then(function (c) { c = new Uint8Array(c); if (!o[0]) return c; if (!window.DecompressionStream) throw { err: 'Mettez à jour votre navigateur pour lire cette progression.' }; return passe(c, new DecompressionStream('gzip')); }).then(function (c) { return JSON.parse(new TextDecoder().decode(c)); });
}
/* Ce qui voyage : tout sauf les réglages de l'appareil et la partie en cours. */
function extrait() { var o = {}; Object.keys(NEUF).forEach(function (k) { if (HORS.indexOf(k) < 0) o[k] = S[k]; }); return copie(o); }

/* ---------- Réunir deux appareils ----------
   b : dernière version commune ; l : cet appareil ; r : l'autre. Ce qui a été gagné des deux côtés s'ajoute.
   Au premier lien entre deux appareils, il n'y a pas de version commune : on garde le meilleur des deux, sans additionner. */
function pareil(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function somme(b, l, r, neuf) { return neuf ? Math.max(l, r) : Math.max(0, l + r - (b || 0)); }
function texteDeux(k, l, r) {
  if (k === 'notes') return l.indexOf(r) >= 0 ? l : r.indexOf(l) >= 0 ? r : l + '\n' + r;
  if (k === 'rdv') return (l + r).split('').filter(function (c, i, t) { return t.indexOf(c) === i; }).join('');
  return k === 'defi' || k === 'lac' ? (r.length > l.length ? r : l) : l || r;
}
function reunit(b, l, r, neuf, k, prof) {
  if (pareil(l, r)) return l;
  if (pareil(l, b)) return r;
  if (pareil(r, b)) return l;
  if (l === undefined || l === null) return r; if (r === undefined || r === null) return l;
  if (typeof l !== typeof r || Array.isArray(l) !== Array.isArray(r)) return l;
  if (typeof l === 'number') return ['pts', 'motg', 'q', 'jours', 'part', 'lire'].indexOf(k) >= 0 ? somme(b, l, r, neuf) : k === 'but' ? l : Math.max(l, r);
  if (typeof l === 'string') return texteDeux(k, l, r);
  if (typeof l !== 'object') return l;
  if (k === 'revue' && Array.isArray(l)) return r[1] > l[1] ? r : l;
  if (k === 'mot' && !prof) return r.d !== l.d ? (r.d > l.d ? r : l) : r.fini > l.fini || (r.fini === l.fini && r.l.length > l.l.length) ? r : l;
  if (k === 'an' && !prof) { if (!l.d) return b && b.d ? l : r; if (!r.d) return b && b.d ? r : l; if (l.d !== r.d) return l; return Object.assign({}, r, l, { f: ' ' + (String(l.f || '') + String(r.f || '')).split(' ').filter(function (c, i, t) { return c && t.indexOf(c) === i; }).join(' ') + ' ', q: Object.assign({}, r.q, l.q) }); }
  if (k === 'plan' && !prof && l.id && l.id === r.id) return Object.assign({}, l, { faits: ' ' + (String(l.faits || '') + String(r.faits || '')).split(' ').filter(function (c, i, t) { return c && t.indexOf(c) === i; }).join(' ') + ' ' });
  if ((k === 'plan' || k === 'libre' || k === 'carte') && !prof) return Object.keys(l).length ? l : r;
  if (Array.isArray(l)) {
    if (k === 'q') return [0, 1].map(function (i) { return somme(b && b[i], l[i] || 0, r[i] || 0, neuf); });
    b = b || []; var ot = b.filter(function (x) { return l.indexOf(x) < 0 || r.indexOf(x) < 0; });
    return l.concat(r).filter(function (x, i, t) { return t.indexOf(x) === i && ot.indexOf(x) < 0; });
  }
  var o = {}; b = b || {};
  Object.keys(Object.assign({}, r, l)).forEach(function (c) { var x = reunit(b[c], l[c], r[c], neuf, k, (prof || 0) + 1); if (x !== undefined) o[c] = x; });
  return o;
}
function reunitTout(b, l, r, neuf) { var o = {}; Object.keys(l).forEach(function (k) { o[k] = r[k] === undefined ? l[k] : reunit(b ? b[k] : NEUF[k], l[k], r[k], neuf, k, 0); }); return o; }
function recoit(b, r, neuf) { S = fusion(Object.assign({}, S, reunitTout(b, extrait(), r, neuf))); garde(); }

/* ---------- Échanges ---------- */
function demandeS(o) { var c = window.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, 25000); return fetch(COMPTE, { method: 'POST', body: JSON.stringify(Object.assign({ a: 'progres' }, o)), signal: c ? c.signal : undefined }).then(function (r) { return r.json(); }).catch(function () { throw { err: 'Pas de réponse. Vérifiez Internet, puis réessayez.', reseau: true }; }).then(function (r) { clearTimeout(t); if (/4 chiffres/.test(r.err)) throw { err: 'Cette fonction sera bientôt disponible. Réessayez plus tard.' }; if (r.err) throw r; return r; }); }
/* Une seule synchronisation à la fois. Elle lit d'abord, réunit, puis envoie s'il y a du nouveau. */
function synchronise(vite) {
  if (!suivi || !suiviPossible()) return Promise.resolve();
  if (enCoursS) return enCoursS;
  clearTimeout(attenteS); attenteS = null; var moi = suivi, tours = 0, change = false;
  function vivant() { if (suivi !== moi) throw { err: '', arret: true }; }
  function prend(s, r) { return dechiffre(s, r.d).then(function (o) { vivant(); recoit(moi.base ? JSON.parse(moi.base) : null, o, !moi.base); moi.base = JSON.stringify(o); moi.v = r.v; change = true; gardeSuivi(); }); }
  function envoieS(s) {
    var x = JSON.stringify(extrait()); if (x === moi.base) return;
    if (++tours > 4) throw { err: 'Un autre appareil enregistre en même temps. Nouvel essai bientôt.' };
    return chiffre(s, x).then(function (d) { return demandeS({ quoi: 'ecrire', id: s.id, v: moi.v, d: d }); }).then(function (r) { vivant(); if (r.conflit) return prend(s, r).then(function () { return envoieS(s); }); moi.base = x; moi.v = r.v; gardeSuivi(); });
  }
  etatS = 'cours'; ditS();
  enCoursS = secret(moi.code).then(function (s) { return demandeS({ quoi: 'lire', id: s.id, v: moi.v }).then(function (r) { vivant(); if (r.absent && moi.v) { suivi = null; gardeSuivi(); throw { err: 'La copie en ligne a été supprimée. Votre progression reste sur cet appareil.', absent: true }; } if (r.d) return prend(s, r); }).then(function () { return envoieS(s); }); }).then(function () { moi.t = Date.now(); gardeSuivi(); etatS = ''; }, function (e) { etatS = e && e.err || 'La synchronisation n’a pas abouti.'; if (e && e.absent) toast(etatS); else if (suivi) bientot(120000); if (vite && !(e && e.arret)) throw { err: etatS }; }).finally(function () { enCoursS = null; finS = Date.now(); ditS(); if (change) { apparence(); if (!voile && /^(#\/?|#\/(jouer|progres|recompenses|coach|suivi))?$/.test(location.hash)) rend(true); } });
  return enCoursS;
}
/* Après un changement, on attend un peu : une partie entière part en une seule fois. */
function bientot(ms) { if (!suivi || attenteS || !suiviPossible()) return; attenteS = setTimeout(function () { attenteS = null; if (salle || location.hash === '#/partie' || document.hidden) { bientot(30000); return; } if (suivi && navigator.onLine && JSON.stringify(extrait()) !== suivi.base) synchronise(); }, ms); }
function auRetour() { if (suivi && !document.hidden && navigator.onLine && !salle && Date.now() - finS > 120000) synchronise(); }
function ditS() { var e = document.getElementById('etatS'); if (e) e.textContent = phraseS(); }
function phraseS() { if (etatS === 'cours') return 'Synchronisation…'; if (etatS) return etatS; if (!suivi || !suivi.t) return ''; var m = Math.round((Date.now() - suivi.t) / 60000); return 'À jour. Dernière synchronisation ' + (m < 1 ? 'à l’instant' : m < 60 ? 'il y a ' + pl(m, 'minute') : 'le ' + new Date(suivi.t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })) + '.'; }
function relie(code, neuf) {
  suivi = { code: code, v: 0, base: '', t: 0 }; var moi = suivi;
  return (neuf ? Promise.resolve() : secret(code).then(function (s) { return demandeS({ quoi: 'lire', id: s.id, v: 0 }); }).then(function (r) { if (r.absent) throw { err: 'Ce code n’existe pas. Vérifiez chaque caractère.' }; })).then(function () { gardeSuivi(); return synchronise(true); }).catch(function (e) { if (suivi === moi && !moi.v) { suivi = null; gardeSuivi(); } throw e; });
}
function lienSuivi() { return SITE + '#/suivi/' + suivi.code; }

/* ---------- Écran ---------- */
function ecranSuivi(p) {
  var tete = retour(S.cat ? '#/progres' : '#/', 'Ma progression partout'), err = h('p', { cl: 'alerte', role: 'alert' });
  if (!suiviPossible()) return [tete, h('p', {}, 'Ce navigateur ne permet pas de protéger la progression. Mettez-le à jour, ou utilisez « Enregistrer ma progression » dans les réglages.')];
  function pendant(b, f) { b.disabled = true; err.textContent = ''; f().then(function () { apparence(); if (/^#\/suivi/.test(location.hash) && location.hash !== '#/suivi') history.replaceState(null, '', '#/suivi'); rend(); }, function (e) { b.disabled = false; err.textContent = e && e.err || 'Cela n’a pas abouti.'; }); }
  if (suivi) return [tete, h('div', { cl: 'pile', style: 'gap:22px' }, h('p', {}, 'Votre progression se synchronise toute seule entre vos appareils, dès qu’il y a Internet.'), h('p', { id: 'etatS', cl: 'doux', role: 'status' }, phraseS()),
    h('dl', { cl: 'sesame', style: 'margin:0;display:block' }, h('div', {}, h('dt', {}, 'Votre code personnel'), h('dd', { style: 'font-size:clamp(1.5rem,7.4vw,2.1rem)' }, beauCode(suivi.code)))),
    h('p', {}, 'Notez-le. Sur un autre appareil, ouvrez Progrès, « Ma progression partout », et écrivez ce code. Si vous le perdez, personne ne peut le retrouver.'),
    h('div', { cl: 'pile', style: 'gap:10px' }, B([ic('partage'), 'M’envoyer le lien'], function () { adulte(function () { partage('Mon lien personnel pour retrouver ma progression dans Quiz biblique. À garder pour moi.\nCode : ' + beauCode(suivi.code), lienSuivi()); }); }), B([ic('refaire'), 'Synchroniser maintenant'], function () { synchronise(); }, 'second')),
    h('p', { cl: 'doux petit' }, typo('Toute personne qui a ce code peut voir et modifier cette progression. Vos instrumentaux et vos réglages restent sur chaque appareil.')),
    h('div', { cl: 'pile', style: 'gap:4px' }, B('Arrêter sur cet appareil', function () { feuille('Arrêter sur cet appareil ?', [h('p', {}, 'La progression reste ici et en ligne, mais ne se synchronise plus. Gardez le code ' + beauCode(suivi.code) + ' pour reprendre.')], [B('Arrêter', function () { suivi = null; etatS = ''; gardeSuivi(); rend(true); }), B('Annuler', ferme, 'second')]); }, 'nu'),
      B('Supprimer la copie en ligne', function () { feuille('Supprimer la copie en ligne ?', [h('p', {}, 'Vos appareils gardent leur progression, mais ne seront plus reliés. On ne peut pas revenir en arrière.')], [B('Supprimer', function () { var b = this; b.disabled = true; secret(suivi.code).then(function (s) { return demandeS({ quoi: 'efface', id: s.id }); }).then(function () { suivi = null; etatS = ''; gardeSuivi(); rend(true); toast('Copie en ligne supprimée.'); }, function (e) { ferme(); toast(e.err || 'Cela n’a pas abouti.'); }); }), B('Annuler', ferme, 'second')]); }, 'nu')))];
  var recu = netCode(p[1]), c = h('input', { cl: 'champ', id: 'codeS', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 16, placeholder: 'ABCD-EFGH-JKLM', value: codeBon(recu) ? beauCode(recu) : '' });
  var ok = h('button', { cl: codeBon(recu) ? 'b' : 'b second', type: 'submit' }, 'Retrouver ma progression'), actif = B('Activer', function () { adulte(function () { pendant(actif, function () { return relie(nouveauCode(), true); }); }, 'La progression sera enregistrée en ligne, chiffrée. Un adulte doit répondre pour continuer.'); });
  var saisie = h('form', { cl: 'pile', style: 'gap:12px', onsubmit: function (e) { e.preventDefault(); var v = netCode(c.value); if (!codeBon(v)) { err.textContent = 'Le code a 12 caractères, sans O, I, 0 ni 1.'; return; } pendant(ok, function () { return relie(v); }); } }, h('h2', {}, 'J’ai déjà un code'), h('div', {}, h('label', { cl: 'et', for: 'codeS' }, 'Votre code personnel'), c), S.pts ? h('p', { cl: 'doux petit' }, 'Ce que vous avez déjà fait ici sera réuni avec l’autre appareil.') : null, ok);
  var debut = h('section', { cl: 'pile', style: 'gap:12px' }, h('h2', {}, 'C’est la première fois'), h('p', {}, 'Un code personnel est créé pour vous, sans compte ni e-mail. Ensuite, tout se fait tout seul.'), actif);
  return [tete, h('div', { cl: 'pile', style: 'gap:26px' }, h('p', {}, 'Retrouvez vos points, vos étapes, vos lectures et vos notes sur tous vos appareils.'), err, codeBon(recu) || !S.cat ? [saisie, S.cat ? debut : null] : [debut, saisie], h('p', { cl: 'doux petit' }, typo('Votre progression est chiffrée avant de quitter l’appareil. Elle est gardée chez Google sous une forme que personne ne peut lire sans votre code.')))];
}
if (suiviPossible()) { setTimeout(auRetour, 2500); document.addEventListener('visibilitychange', auRetour); addEventListener('online', auRetour); }
