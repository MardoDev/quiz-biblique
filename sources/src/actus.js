/* ---------- Actualités chrétiennes : titres et liens, chaque article se lit chez son éditeur ---------- */
var CLEACT = 'quiz-biblique-actus', actus = null, chargeA = null, filtreA = '', regionA = '', francaisA = false;
var FAMACT = [['', 'Toutes'], ['Catholique', 'Catholiques'], ['Protestant', 'Protestantes'], ['Évangélique', 'Évangéliques'], ['Orthodoxe', 'Orthodoxes']];
var REGIONA = [['', 'Toutes'], ['Afrique', 'Afrique'], ['Amériques', 'Amériques'], ['Asie', 'Asie'], ['Moyen-Orient', 'Moyen-Orient'], ['Europe', 'Europe'], ['Monde', 'Plusieurs continents']], LANGUEA = { en: 'en anglais', es: 'en espagnol' };
function litActus() { if (!actus) try { actus = JSON.parse(localStorage.getItem(CLEACT)); } catch (e) {} return actus; }
function bonneActu(x) { return x && typeof x.t === 'string' && /^https:\/\//.test(x.u) && !isNaN(new Date(x.d)); }
function vaActus() {
  if (chargeA) return chargeA;
  return chargeA = fetch((NATIF ? SITE : '') + 'actualites.json?' + Math.floor(Date.now() / 6e5), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (o) { o.l = o.l.filter(bonneActu); if (!o.l.length) throw 0; o.vu = Date.now(); actus = o; try { localStorage.setItem(CLEACT, JSON.stringify(o)); } catch (e) {} chargeA = null; return o; }, function () { chargeA = null; throw { err: 'Les actualités n’ont pas pu être chargées. Vérifiez Internet, puis réessayez.' }; });
}
function ilya(d) { var m = Math.max(0, Math.round((Date.now() - new Date(d)) / 6e4)); return m < 60 ? 'à l’instant' : m < 1440 ? 'il y a ' + pl(Math.round(m / 60), 'heure') : 'il y a ' + pl(Math.round(m / 1440), 'jour'); }
function ecranActus() {
  var err = h('p', { cl: 'erreur', role: 'alert' }), liste = h('div', {}), quand = h('p', { cl: 'doux petit' }), filtre = h('div', { cl: 'puces', style: 'margin:14px 0 6px', role: 'group', 'aria-label': 'Famille d’Églises' });
  var choixR = h('select', { cl: 'champ', id: 'regionA', onchange: function () { regionA = choixR.value; dessine(); } }, REGIONA.map(function (r) { return h('option', { value: r[0] }, r[1]); })), reg = h('div', { style: 'margin-top:10px' }, h('label', { cl: 'et', for: 'regionA' }, 'Région du monde'), choixR); choixR.value = regionA;
  var fr = h('button', { cl: 'inter', type: 'button', role: 'switch', 'aria-checked': String(francaisA), clic: function () { francaisA = !francaisA; fr.setAttribute('aria-checked', String(francaisA)); dessine(); } }, 'En français seulement', h('i'));
  function dessine() {
    var a = litActus();
    filtre.replaceChildren.apply(filtre, a ? FAMACT.map(function (f) { return h('button', { type: 'button', 'aria-pressed': String(filtreA === f[0]), clic: function () { filtreA = f[0]; dessine(); } }, f[1]); }) : []);
    var l = a ? a.l.filter(function (x) { return (!filtreA || x.o.indexOf(filtreA) === 0) && (!regionA || x.r === regionA) && (!francaisA || !x.g || x.g === 'fr'); }) : [];
    reg.hidden = fr.hidden = !(a && a.l.some(function (x) { return x.r; }));
    liste.replaceChildren.apply(liste, l.map(function (x) { return h('a', { cl: 'actu', href: x.u, target: '_blank', rel: 'noopener noreferrer', clic: function (e) { if (!navigator.onLine) { e.preventDefault(); toast('Il faut Internet pour ouvrir cet article.'); } } }, h('b', x.g && x.g !== 'fr' ? { lang: x.g } : {}, x.g && x.g !== 'fr' ? x.t : typo(x.t)), h('small', {}, x.m + (LANGUEA[x.g] ? ', ' + LANGUEA[x.g] : '') + ', ' + ilya(x.d))); }));
    if (a && !l.length) liste.append(h('p', { cl: 'doux' }, 'Aucun article récent avec ces choix.'));
    quand.textContent = a ? 'Liste mise à jour ' + ilya(a.le) + '.' : '';
  }
  function va() { err.textContent = ''; if (!litActus()) liste.replaceChildren(h('p', { cl: 'doux' }, 'Chargement des actualités…')); return vaActus().then(function () { if (liste.isConnected) dessine(); return true; }, function (e) { if (!litActus()) liste.replaceChildren(); err.textContent = e.err; return false; }); }
  dessine(); if (!litActus() || Date.now() - actus.vu > 18e5) setTimeout(va, 0);
  return [retour('#/', 'Actualités chrétiennes'), h('p', { cl: 'doux' }, 'Nouvelles des Églises dans le monde. Chaque titre s’ouvre sur le site du média.'), filtre, reg, fr, err, liste,
    h('div', { cl: 'pile', style: 'margin-top:20px;gap:12px' }, quand, B([ic('refaire'), 'Actualiser'], function () { return va().then(function (ok) { toast(ok ? 'Actualités à jour.' : 'Pas de nouvelle liste pour le moment.'); }); }, 'second'),
      h('p', { cl: 'doux petit' }, 'Les titres arrivent automatiquement de seize médias catholiques, protestants, évangéliques et orthodoxes : Vatican News, ACI Afrique, Regards protestants, Réforme, Evangeliques.info, Christianisme Aujourd’hui, Orthodoxie.com, Présence, Terre Sainte Magazine, L’Œuvre d’Orient, Licas News, ACI Prensa, Morning Star News, Christianity Today, Anglican Communion News et Orthodox Times. Ils n’engagent que leurs auteurs, et leur choix ne représente pas toutes les Églises.'))];
}
/* ---------- Contact ---------- */
var CONTACT = { tel: '+242 06 602 17 33', mail: 'ndoloamour2000@gmail.com', git: 'https://github.com/MardoDev', tube: 'https://www.youtube.com/@mardodev2.0' };
function copieT(t, dit) { if (!navigator.clipboard) { toast('La copie n’est pas possible ici.'); return; } return navigator.clipboard.writeText(t).then(function () { toast(dit); }, function () { toast('La copie n’a pas abouti.'); }); }
function ecranContact() {
  function ligne(t, v, u, a, dit) { return h('section', { cl: 'contact' }, h('h2', {}, t), h('p', { style: 'overflow-wrap:anywhere' }, v), h('div', { cl: 'voisins' }, h('a', { cl: 'b', href: u, target: /^https/.test(u) ? '_blank' : null, rel: 'noopener noreferrer', style: 'text-decoration:none', clic: function (e) { if (NATIF && S.cat === 'E') { e.preventDefault(); adulte(function () { location.href = u; }); } } }, a), dit ? B('Copier', function () { return copieT(v, dit); }, 'second') : null)); }
  return [retour('#/reglages', 'Nous contacter'), h('p', {}, 'Une idée, un conseil, une erreur dans une question ? Écrivez-nous.'),
    ligne('E-mail', CONTACT.mail, 'mailto:' + CONTACT.mail + '?subject=' + encodeURIComponent('Quiz biblique : proposition'), 'Écrire', 'Adresse copiée.'),
    ligne('Téléphone', CONTACT.tel, 'tel:' + CONTACT.tel.replace(/ /g, ''), 'Appeler', 'Numéro copié.'),
    CONTACT.tube ? ligne('YouTube', 'Notre chaîne', CONTACT.tube, 'Voir la chaîne') : null,
    ligne('GitHub', 'github.com/MardoDev', CONTACT.git, 'Ouvrir le profil'),
    h('p', { cl: 'doux petit' }, 'Le code et l’adresse du site sont publics. N’envoyez pas de mot de passe ni de code personnel.')];
}
/* ---------- Nouvelle version ----------
   majEtat : '' ou 'prete'. poseMaj lance la version déjà téléchargée ; le bouton dit la vérité si elle ne démarre pas. */
var majEtat = '', poseMaj = null, NOUV = __NOUV__, majTxt = null, CLEV = 'quiz-biblique-version';
function majPreteA(f) {
  poseMaj = f; if (majEtat) return; majEtat = 'prete';
  fetch((NATIF ? SITE : '') + 'nouveautes.json?' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (o) { majTxt = o.l; }, function () {}).then(function () {
    if (location.hash.length < 3 && !voile && S.cat) rend(true); else if (libre()) toast('Une nouvelle version est prête.', 'Mettre à jour', faitMaj);
  });
}
function faitMaj() {
  if (!poseMaj) return; if (bulle) bulle.remove();
  return new Promise(function (ok) { poseMaj(); setTimeout(ok, 12000); }).then(function () { toast('La mise à jour n’a pas abouti. Fermez l’application, puis rouvrez-la.'); });
}
function versionVue() { try { return localStorage.getItem(CLEV) || ''; } catch (e) { return VERSION; } }
function noteVersion() { try { localStorage.setItem(CLEV, VERSION); } catch (e) {} }
function bandeau() {
  if (majEtat) return h('section', { cl: 'bandeau', 'aria-label': 'Mise à jour' }, h('b', {}, 'Nouvelle version disponible'), majTxt ? h('ul', {}, majTxt.slice(0, 3).map(function (t) { return h('li', {}, typo(t)); })) : h('p', {}, 'Votre progression est gardée.'), B('Mettre à jour', faitMaj));
  if (versionVue() === VERSION) return null;
  if (!Object.keys(S.jours).length && !S.pts) { noteVersion(); return null; }
  var b = h('section', { cl: 'bandeau', 'aria-label': 'Nouveautés' }, h('b', {}, 'Application mise à jour'), h('ul', {}, NOUV.l.map(function (t) { return h('li', {}, typo(t)); })), changeT ? B('Revenir au thème sombre', function () { S.regl.theme = 'sombre'; changeT = false; garde(); apparence(); noteVersion(); b.remove(); }) : null, B('Compris', function () { noteVersion(); b.remove(); }, 'second'));
  return b;
}
/* Réglages : chercher tout de suite, avec une vraie réponse. */
function chercheVersion() {
  if (majEtat) return faitMaj();
  if (!navigator.onLine) { toast('Il faut Internet pour chercher une mise à jour.'); return; }
  var rien = function () { if (!majEtat) toast('Vous avez la dernière version.'); }, rate = function () { toast('La recherche n’a pas abouti. Réessayez plus tard.'); };
  if (NATIF && PL.Maj) return PL.Maj.cherche().then(function (r) { if (r.etat === 'prete') majPreteA(function () { PL.Maj.applique(); }); else if (r.etat === 'apk') toast('Une nouvelle version ' + (ORDI ? 'pour ordinateur' : 'Android') + ' est à télécharger sur le site.'); else rien(); }, rate);
  if (NATIF || !navigator.serviceWorker) { toast('Les mises à jour arrivent par le magasin d’applications.'); return; }
  return navigator.serviceWorker.getRegistration().then(function (g) { if (!g) throw 0; return g.update().then(function () { var w = g.installing || g.waiting; if (!w) { rien(); return; } if (w.state === 'installed') return; return new Promise(function (ok) { w.addEventListener('statechange', function () { ok(); }); }); }); }).catch(rate);
}
/* Avis du téléphone, même application fermée quand le navigateur le permet. L'interrupteur montre l'autorisation réelle. */
function avisPossible() { return !NATIF && !window.APERCU && 'Notification' in window && 'serviceWorker' in navigator; }
function avisActif() { return avisPossible() && Notification.permission === 'granted' && S.regl.avis !== false; }
function veilleMaj() { return navigator.serviceWorker.ready.then(function (g) { if (!g.periodicSync) return; return avisActif() ? g.periodicSync.register('maj', { minInterval: 432e5 }) : g.periodicSync.unregister('maj'); }).catch(function () {}); }
/* APK : l'état vient du téléphone, il s'affiche dès qu'il est connu. */
function interAvisN() {
  function dit(r) { b.disabled = false; b.setAttribute('aria-checked', String(!!r.actif)); return r; }
  var b = h('button', { cl: 'inter', type: 'button', role: 'switch', 'aria-checked': 'false', disabled: true, clic: function () {
    var on = b.getAttribute('aria-checked') !== 'true'; b.disabled = true;
    (on ? PL.Avis.active() : PL.Avis.coupe()).then(dit).then(function (r) { if (on && !r.actif) toast('Android bloque les notifications. Autorisez-les dans les réglages du téléphone.'); }, function () { b.disabled = false; toast('Le réglage n’a pas pu être changé.'); });
  } }, 'M’avertir des nouvelles versions', h('i', {}));
  PL.Avis.etat().then(dit, function () {}); return b;
}
function interAvis() {
  if (PL.Avis) return interAvisN();
  if (!avisPossible()) return null;
  var b = h('button', { cl: 'inter', type: 'button', role: 'switch', 'aria-checked': String(avisActif()), clic: function () {
    if (avisActif()) { S.regl.avis = false; garde(); b.setAttribute('aria-checked', 'false'); veilleMaj(); return; }
    b.disabled = true; Promise.resolve(Notification.requestPermission()).then(function (r) { b.disabled = false; if (r === 'granted') { S.regl.avis = true; garde(); veilleMaj(); } else toast(r === 'denied' ? 'Les notifications sont bloquées pour ce site. Autorisez-les dans les réglages du navigateur.' : 'Notifications non autorisées.'); b.setAttribute('aria-checked', String(avisActif())); });
  } }, 'M’avertir des nouvelles versions', h('i', {}));
  return b;
}
