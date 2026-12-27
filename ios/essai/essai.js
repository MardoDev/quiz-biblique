/* Parcours automatique dans l'iPhone simulé (jamais livré) : montre les écrans et écrit un rapport. */
(function () {
  var R = JSON.parse(sessionStorage.getItem('rapport') || '{"e":[]}'), F = window.Capacitor.Plugins.Filesystem, D = function (t) { return new Promise(function (r) { setTimeout(r, t); }); };
  function note(k, v) { R[k] = v; sessionStorage.setItem('rapport', JSON.stringify(R)); return F.writeFile({ path: 'rapport.json', data: JSON.stringify(R), directory: 'DOCUMENTS', encoding: 'utf8' }).catch(function (e) { R.e.push('rapport ' + e.message); }); }
  function clic(t) { var b = [].slice.call(document.querySelectorAll('.voile button,main button,main a')).find(function (x) { return (x.getAttribute('aria-label') || x.textContent).trim().indexOf(t) === 0; }); if (!b) R.e.push('absent : ' + t); else b.click(); return D(500); }
  function va(h) { location.hash = h; return D(700); }
  /* Chaque étape reste affichée le temps d'une photo prise par la machine. */
  function photo(n) { return F.writeFile({ path: 'photo.txt', data: n, directory: 'DOCUMENTS', encoding: 'utf8' }).then(function () { return D(5000); }); }
  addEventListener('error', function (e) { R.e.push('JS ' + e.message); });
  if (!sessionStorage.getItem('pret')) { sessionStorage.setItem('pret', '1'); localStorage.setItem('quiz-biblique', JSON.stringify({ v: 1, cat: 'J', inst: { d: 99999, vu: 1, ok: 0 }, regl: { son: true, vib: true, commun: false } })); location.reload(); return; }
  var L; var A = window.Audio; window.Audio = function () { var a = new A(); L = a.preload && L || a; (window.__a = window.__a || []).push(a); return a; };
  function airJoue() { var a = (window.__a || []).find(function (x) { return x.id === 'musique'; }); return a ? { joue: !a.paused, temps: a.currentTime, duree: a.duration } : null; }
  D(2500).then(async function () {
    await note('natif', window.Capacitor.getPlatform()); R.ecran = [innerWidth, innerHeight, devicePixelRatio]; R.chiffre = !!(window.crypto && crypto.subtle); R.compresse = !!window.CompressionStream; R.haut = getComputedStyle(document.querySelector('.page')).paddingTop; R.deborde = [];
    var large = function (n) { if (document.documentElement.scrollWidth > innerWidth) R.deborde.push(n); };
    large('accueil'); await photo('1-accueil');
    document.dispatchEvent(new PointerEvent('pointerup')); await D(1800); await note('musique', airJoue());
    document.getElementById('ici').click(); await D(1200); large('question'); await photo('2-question');
    var r = document.querySelector('.rep'); if (r) r.click(); else R.e.push('pas de réponse à toucher'); await D(900); await photo('3-reponse');
    await va('#/bible/43/3'); await D(1200); R.versets = document.querySelectorAll('main [id], main p').length; large('bible'); await photo('4-bible');
    await va('#/musique'); await D(600); var f = document.querySelector('main input[type=file]'), b = await (await fetch('musique/veillee.mp3')).blob(), t = new DataTransfer(); t.items.add(new File([b], 'Mon_instrumental.mp3', { type: 'audio/mpeg' })); f.files = t.files; var t0 = Date.now(); f.dispatchEvent(new Event('change')); while (!document.querySelector('.airL') && Date.now() - t0 < 40000) await D(250); R.ajouteMs = Date.now() - t0; R.annonce = document.getElementById('annonce').textContent; await D(3500);
    var bdd = await new Promise(function (o) { var q = indexedDB.open('quiz-biblique-musique'); q.onsuccess = function () { var n = [].slice.call(q.result.objectStoreNames); q.result.close(); o(n); }; q.onerror = function () { o('erreur ' + q.error); }; setTimeout(function () { o('muet'); }, 8000); });
    await note('ajoute', { base: bdd, liste: document.querySelectorAll('.airL').length, message: (document.querySelector('.voile') || {}).innerText || '', son: airJoue() }); large('musique'); await photo('5-musique');
    await va('#/v/43.3.16'); await D(1000); await clic('Faire ma carte'); await D(2500); await clic('Enregistrer'); await D(2500); R.carte = document.body.innerText.slice(-160); large('carte'); await photo('6-carte');
    try { var q = await F.readdir({ path: 'Quiz biblique', directory: 'DOCUMENTS' }); R.images = q.files.map(function (x) { return [x.name, x.size]; }); } catch (e) { R.images = 'erreur ' + e.message; }
    try { var s = await fetch('https://script.google.com/macros/s/AKfycbyLZuM5TCplbz47sKNplRrJ8XrqL1wuAk8aFw41jtM0IASRLiMXtDJBZb9sahY4wbrpeQ/exec?api=partages'); R.serveur = await s.json(); } catch (e) { R.serveur = 'erreur ' + e.message; }
    await va('#/groupe'); large('groupe'); await photo('7-groupe'); await va('#/reglages'); large('reglages'); R.apk = /APK/.test(document.body.innerText); R.installer = /Installer l/.test(document.body.innerText); await photo('8-reglages');
    await va('#/rendezvous'); await photo('9-rendezvous'); R.signature = !!document.querySelector('.signature img') || (await va('#/reglages'), !!document.querySelector('.signature img').naturalWidth); await note('fin', true);
  }).catch(function (e) { R.e.push('arrêt ' + e.message); note('fin', false); });
})();
