// Essai de la mise à jour automatique sur un téléphone Android simulé (version de débogage, embarquée comme version 1).
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const ICI = new URL('.', import.meta.url).pathname, ID = 'io.github.mardodev.quizbiblique', fautes = [];
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', timeout: 60000, maxBuffer: 5e7 });
const d = (t) => new Promise((r) => setTimeout(r, t));
const ok = (v, m) => { console.log(v ? 'ok   ' : 'FAUTE', m); if (!v) fautes.push(m); };
mkdirSync(ICI + 'sortie', { recursive: true });
const photo = (n) => writeFileSync(`${ICI}sortie/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 5e7, timeout: 60000 }));

let version = 'bonne';
createServer((q, r) => { const f = `${ICI}versions/${version}/${q.url.split('?')[0]}`; if (!existsSync(f)) { r.writeHead(404).end(); return; } r.end(readFileSync(f)); }).listen(8000);

/** Exécute du code dans la page, par le port de débogage de la WebView. */
async function js(code, attente = 40000) {
  const fin = Date.now() + attente;
  for (;;) {
    try {
      const pid = adb('shell', 'pidof', ID).trim();
      adb('forward', 'tcp:9222', `localabstract:webview_devtools_remote_${pid}`);
      const page = (await (await fetch('http://127.0.0.1:9222/json', { signal: AbortSignal.timeout(4000) })).json()).find((x) => x.type === 'page');
      const w = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((o, n) => { w.onopen = o; w.onerror = () => n(Error('ws')); });
      const rep = await new Promise((o, n) => { w.onmessage = (m) => o(JSON.parse(m.data)); setTimeout(() => n(Error('muet')), 60000); w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: code, awaitPromise: true, returnByValue: true } })); });
      w.close();
      if (rep.result.exceptionDetails) throw Error(rep.result.exceptionDetails.exception?.description || rep.result.exceptionDetails.text);
      return rep.result.result.value;
    } catch (e) { if (Date.now() > fin) throw e; await d(700); }
  }
}
async function attend(code, t = 60000) { const fin = Date.now() + t; for (;;) { try { const v = await js(code, 5000); if (v) return v; } catch { /* page en cours de chargement */ } if (Date.now() > fin) return null; await d(1000); } }
const lance = async (site) => { adb('shell', 'am', 'force-stop', ID); await d(800); adb('shell', 'am', 'start', '-W', '-n', `${ID}/.MainActivity`, ...(site ? ['--es', 'site', site] : [])); };
const prefs = () => adb('shell', 'run-as', ID, 'cat', 'shared_prefs/maj.xml');
const nombre = (n) => +(prefs().match(new RegExp(`name="${n}" value="(\\d+)"`)) || [])[1] || 0;
const cherche = () => js("Capacitor.Plugins.Maj.cherche().then(function(r){return r.etat},function(){return 'refus'})", 90000);

const LOCAL = 'http://10.0.2.2:8000/';
try {
  // 1. Vraie mise à jour depuis le site public : la version embarquée est volontairement ancienne.
  const site = JSON.parse(JSON.parse(await (await fetch('https://mardodev.github.io/quiz-biblique/maj.json')).text()).d);
  await lance(); ok(await attend("!!document.querySelector('#app *') && window.ANCIEN === 1"), "l'application embarquée démarre"); photo('1-embarquee');
  await js("localStorage.setItem('temoin','garde')");
  const bouton = "[...document.querySelectorAll('button')].find(function (b) { return b.textContent === 'Mettre à jour'; })";
  ok(await attend(`!!${bouton}`, 120000), 'la nouvelle version est proposée'); photo('1b-proposee'); await js(`${bouton}.click()`).catch(() => {});
  ok(await attend('window.ANCIEN === undefined && !!document.querySelector("#app *")', 60000), 'le bouton « Mettre à jour » lance la version du site');
  await d(2500); ok(nombre('actif') === site.n && /name="confirme" value="true"/.test(prefs()), `version ${site.v} active et confirmée`); photo('2-a-jour');
  ok(await js("localStorage.getItem('temoin')") === 'garde', 'la progression du téléphone est gardée');
  let bons = 0; for (const f of ['app.js', 'app.css', 'bible/66.json', 'musique/matin.mp3']) { const b = execFileSync('adb', ['exec-out', 'run-as', ID, 'cat', `files/maj/${site.n}/${f}`], { maxBuffer: 5e7 }); if (createHash('sha256').update(b).digest('hex') === site.f[f][0]) bons++; }
  ok(bons === 4, 'fichiers identiques au site');
  adb('shell', 'svc', 'wifi', 'disable'); adb('shell', 'svc', 'data', 'disable'); await lance(); ok(await attend('window.ANCIEN === undefined && !!document.querySelector("#app *")'), 'sans Internet, la nouvelle version démarre'); photo('3-hors-ligne');
  ok(await js("fetch('bible/43.json').then(function(r){return r.ok})"), 'la Bible se lit sans Internet');
  adb('shell', 'svc', 'wifi', 'enable'); adb('shell', 'svc', 'data', 'enable'); await d(6000);

  // 2. Versions d'essai, depuis un serveur simulé.
  adb('shell', 'pm', 'clear', ID); await lance(LOCAL); await attend("!!document.querySelector('#app *')");
  ok(await cherche() === 'prete', 'version 2 téléchargée'); await js('Capacitor.Plugins.Maj.applique()').catch(() => {}); ok(await attend('window.V === 2', 60000), 'version 2 en place'); await d(2000);
  version = 'modifiee'; ok(await cherche() === 'refus', 'un fichier modifié est refusé');
  version = 'malsignee'; ok(await cherche() === 'refus', 'une liste mal signée est refusée');
  version = 'bonne'; ok(await cherche() === 'rien', 'la même version n’est pas reprise');
  await lance(LOCAL); ok(await attend('window.V === 2'), 'version 2 toujours là après un redémarrage'); await d(1500);

  // Avis de nouvelle version, application en arrière-plan.
  ok((await js("Capacitor.Plugins.Avis.etat()")).actif === false, 'l’avis est éteint tant que la personne ne l’active pas');
  adb('shell', 'pm', 'grant', ID, 'android.permission.POST_NOTIFICATIONS'); ok((await js("Capacitor.Plugins.Avis.active()")).actif === true, 'avis activé'); await d(3000);
  const avis = () => adb('shell', 'dumpsys', 'notification', '--noredact').includes('Nouvelle version du Quiz biblique'); const tache = async () => { adb('shell', 'cmd', 'jobscheduler', 'run', '-f', ID, '41'); await d(5000); };
  await tache(); ok(!avis(), 'aucun avis quand la version est à jour');
  version = 'cassee'; adb('shell', 'input', 'keyevent', 'HOME'); await d(1000); await tache(); ok(avis(), 'avis reçu quand le site change'); adb('shell', 'cmd', 'statusbar', 'expand-notifications'); await d(1500); photo('8-avis'); adb('shell', 'cmd', 'statusbar', 'collapse');
  ok((await js("Capacitor.Plugins.Avis.coupe()")).actif === false && /unknown/.test(adb('shell', `cmd jobscheduler get-job-state ${ID} 41 2>&1; true`)), 'avis coupé, plus de tâche'); adb('shell', 'am', 'start', '-W', '-n', `${ID}/.MainActivity`); await d(1500);

  // Lecture paisible : « Ne pas déranger » suit la lecture et revient toujours.
  const zen = () => adb('shell', 'settings', 'get', 'global', 'zen_mode').trim(), calme = (m) => js(`Capacitor.Plugins.Calme.${m}()`);
  let e = await calme('entre'); ok(!e.droit && !e.coupe && zen() === '0', 'sans l’accès, rien n’est coupé et l’application le sait');
  adb('shell', 'cmd', 'notification', 'allow_dnd', ID); e = await calme('entre'); ok(e.droit && e.coupe && zen() !== '0', 'notifications coupées pendant la lecture'); photo('9-calme');
  adb('shell', 'input', 'keyevent', 'HOME'); await d(1500); ok(zen() === '0', 'rendu dès que l’application n’est plus à l’écran');
  adb('shell', 'am', 'start', '-W', '-n', `${ID}/.MainActivity`); await d(1500); ok(zen() !== '0', 'repris au retour'); await calme('sort'); await d(800); ok(zen() === '0', 'rendu à la fin de la lecture');
  await calme('entre'); await d(500); adb('shell', 'run-as', ID, 'kill', '-9', adb('shell', 'pidof', ID).trim()); await d(1500); await lance(LOCAL); await attend('window.V === 2'); await d(1000); ok(zen() === '0', 'rendu après un arrêt brutal');
  adb('shell', 'cmd', 'notification', 'set_dnd', 'priority'); await d(500); await calme('entre'); await calme('sort'); await d(800); ok(zen() !== '0', 'le « Ne pas déranger » de la personne est gardé'); adb('shell', 'cmd', 'notification', 'set_dnd', 'off');
  adb('shell', 'cmd', 'notification', 'disallow_dnd', ID); await d(500); await lance(LOCAL); await attend('window.V === 2'); await d(1500);
  version = 'cassee'; ok(await cherche() === 'prete', 'version cassée, mais bien signée, téléchargée');
  await js('Capacitor.Plugins.Maj.applique()').catch(() => {}); ok(await attend('window.V === 3', 15000), 'version cassée lancée');
  ok(await attend('window.V === 2', 60000), 'retour automatique à la version 2'); photo('4-retour');
  ok(await cherche() === 'rien', 'la version cassée n’est pas reprise');

  console.log(prefs());
  // 3. L'APK public, tel que les gens l'installent : il doit passer seul à la version du site.
  adb('uninstall', ID); adb('install', new URL('../../docs/telecharger/quiz-biblique.apk', import.meta.url).pathname); adb('logcat', '-c');
  adb('shell', 'am', 'start', '-W', '-n', `${ID}/.MainActivity`); await d(1500); photo('5-apk-public-ouverture'); await d(28000); photo('6-apk-public-apres');
  const trace = adb('logcat', '-d', '-s', 'QuizMaj'); console.log(trace); const dedans = JSON.parse(JSON.parse(execFileSync('unzip', ['-p', new URL('../../docs/telecharger/quiz-biblique.apk', import.meta.url).pathname, 'assets/public/maj.json'], { encoding: 'utf8' })).d).n;
  if (dedans >= site.n) ok(trace.includes('recherche : rien'), 'l’APK public contient déjà la version du site'); else ok(trace.includes(`/maj/${site.n}`), `l'APK public passe seul à la version ${site.v}`);
  adb('shell', 'am', 'force-stop', ID); await d(1000); adb('shell', 'am', 'start', '-W', '-n', `${ID}/.MainActivity`); await d(900); photo('7-apk-public-relance');
} catch (e) { ok(false, 'arrêt : ' + e.message); }
writeFileSync(ICI + 'sortie/journal.txt', adb('logcat', '-d', '-t', '4000')); 
console.log(fautes.length ? 'FAUTES : ' + fautes.join(' | ') : 'Aucune faute.'); process.exit(fautes.length ? 1 : 0);
