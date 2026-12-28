// Essai du programme sur une vraie machine Windows. node essai.mjs PROGRAMME_ANCIEN INSTALLATEUR
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const ICI = fileURLToPath(new URL('.', import.meta.url)), [ANCIEN, INSTALLE] = process.argv.slice(2), fautes = [];
const DONNEES = join(process.env.LOCALAPPDATA, 'io.github.mardodev.quizbiblique');
const d = (t) => new Promise((r) => setTimeout(r, t));
const ok = (v, m) => { console.log(v ? 'ok   ' : 'FAUTE', m); if (!v) fautes.push(m); };
const ps = (c) => execFileSync('powershell', ['-NoProfile', '-Command', c], { encoding: 'utf8', timeout: 90000 }).trim();
mkdirSync(join(ICI, 'sortie'), { recursive: true });
const photo = (n) => { try { ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object System.Drawing.Bitmap $b.Width,$b.Height; [System.Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$b.Size); $i.Save('${join(ICI, 'sortie', n + '.png')}')`); } catch (e) { console.log('photo impossible', n, e.message.slice(0, 200)); } };

let version = 'bonne';
createServer((q, r) => { const f = join(ICI, '../../android/essai/versions', version, q.url.split('?')[0]); r.setHeader('access-control-allow-origin', '*'); if (!existsSync(f)) { r.writeHead(404).end(); return; } r.end(readFileSync(f)); }).listen(8000);

async function cdp(method, params, attente = 40000) {
  const fin = Date.now() + attente;
  for (;;) {
    try {
      const page = (await (await fetch('http://127.0.0.1:9222/json', { signal: AbortSignal.timeout(4000) })).json()).find((x) => x.type === 'page');
      const w = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((o, n) => { w.onopen = o; w.onerror = () => n(Error('ws')); });
      try {
        const rep = await new Promise((o, n) => { w.onmessage = (m) => o(JSON.parse(m.data)); w.onclose = () => n(Error('ferme')); setTimeout(() => n(Error('muet')), 90000).unref(); w.send(JSON.stringify({ id: 1, method, params })); });
        if (rep.error) throw Error(rep.error.message);
        return rep.result;
      } finally { w.close(); }
    } catch (e) { if (Date.now() > fin) throw e; await d(700); }
  }
}
async function js(code, attente) {
  const r = await cdp('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true, userGesture: true }, attente);
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function attend(code, t = 60000) { const fin = Date.now() + t; for (;;) { try { const v = await js(code, 5000); if (v) return v; } catch { /* page en cours de chargement */ } if (Date.now() > fin) return null; await d(800); } }
const touche = async (key, vk) => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: vk, ...(type === 'keyDown' && key.length === 1 ? { text: key } : {}) }); };

let enfant = null;
const vivant = () => ps("@(Get-Process quiz-biblique -ErrorAction SilentlyContinue).Count");
async function arrete() { if (enfant) { try { execFileSync('taskkill', ['/PID', String(enfant.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* déjà fermé */ } enfant = null; await d(2500); } }
async function lance(exe) { await arrete(); enfant = spawn(exe, [], { env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9222 --remote-allow-origins=*' }, stdio: 'ignore' }); await d(2500); }
const etat = () => JSON.parse(readFileSync(join(DONNEES, 'maj/etat.json')));
const cherche = (site) => js(`Capacitor.Plugins.Maj.cherche(${site ? JSON.stringify({ site }) : ''}).then(function(r){return r.etat},function(e){return 'refus'})`);
const reseau = (coupe) => ps(coupe ? "Get-ChildItem 'C:\\Program Files (x86)\\Microsoft\\EdgeWebView\\Application\\*\\msedgewebview2.exe' | ForEach-Object { New-NetFirewallRule -DisplayName 'essai-quiz' -Direction Outbound -Program $_.FullName -Action Block | Out-Null }; Set-NetFirewallProfile -All -Enabled True" : "Remove-NetFirewallRule -DisplayName 'essai-quiz'");
const LOCAL = 'http://127.0.0.1:8000/', DEBOUT = "!!document.querySelector('#app *')";
const texte = (t) => `[...document.querySelectorAll('button,a')].find(function (b) { return b.textContent.trim() === ${JSON.stringify(t)}; })`;

try {
  // 1. Programme volontairement ancien : mise à jour depuis le vrai site.
  const site = JSON.parse(JSON.parse(await (await fetch('https://mardodev.github.io/quiz-biblique/maj.json')).text()).d);
  rmSync(DONNEES, { recursive: true, force: true });
  await lance(ANCIEN); ok(await attend(DEBOUT + ' && window.ANCIEN === 1'), 'le programme démarre'); await d(2500); photo('1-ouverture');
  await js("localStorage.setItem('temoin','garde')");
  ok(await attend(`!!${texte('Mettre à jour')}`, 120000), 'la nouvelle version du site est proposée'); await js(`${texte('Mettre à jour')}.click()`).catch(() => {});
  ok(await attend('window.ANCIEN === undefined && ' + DEBOUT), 'le bouton « Mettre à jour » lance la version du site'); await d(3000);
  ok(etat().actif === site.n && etat().confirme === true, `version ${site.v} active et confirmée`);
  ok(await js("localStorage.getItem('temoin')") === 'garde', 'la progression est gardée');
  ok(Object.entries(site.f).every(([n, x]) => createHash('sha256').update(readFileSync(join(DONNEES, 'maj', String(site.n), n))).digest('hex') === x[0]), 'fichiers identiques au site');

  // 2. Versions d'essai signées, modifiée, mal signée et cassée.
} catch (e) { ok(false, 'arrêt 1 : ' + e.message); }
try {
  await arrete(); rmSync(DONNEES, { recursive: true, force: true }); await lance(ANCIEN); await attend(DEBOUT + ' && window.ANCIEN === 1');
  version = 'malsignee'; ok(await cherche(LOCAL) === 'refus', 'une liste mal signée est refusée');
  version = 'modifiee'; ok(await cherche(LOCAL) === 'refus', 'un fichier modifié est refusé');
  version = 'bonne'; ok(await cherche(LOCAL) === 'prete', 'version 2 téléchargée'); await js('Capacitor.Plugins.Maj.applique()').catch(() => {});
  ok(await attend('window.V === 2'), 'version 2 en place'); await d(2500); ok(etat().confirme === true, 'version 2 confirmée');
  version = 'cassee'; ok(await cherche(LOCAL) === 'prete', 'version cassée, mais bien signée, téléchargée'); await js('Capacitor.Plugins.Maj.applique()').catch(() => {});
  ok(await attend('window.V === 3', 15000), 'version cassée lancée'); ok(await attend('window.V === 2', 60000), 'retour automatique à la version 2');
  ok(await cherche(LOCAL) === 'rien', 'la version cassée n’est pas reprise');
  await arrete(); rmSync(DONNEES, { recursive: true, force: true });
} catch (e) { ok(false, 'arrêt 2 : ' + e.message); }

try {
  // 3. L'installateur, tel que les gens le reçoivent.
  execFileSync(INSTALLE, ['/S'], { timeout: 180000 }); await d(2000);
  const dossier = join(process.env.LOCALAPPDATA, 'Quiz biblique'), exe = join(dossier, 'quiz-biblique.exe');
  ok(existsSync(exe), 'installé pour la personne, sans droits d’administrateur');
  ok(/Quiz biblique/.test(ps("(Get-ChildItem ([Environment]::GetFolderPath('Programs')) -Recurse -Filter '*.lnk').Name")), 'raccourci dans le menu Démarrer');
  reseau(true); await lance(exe); ok(await attend(DEBOUT), 'sans Internet, le programme démarre'); await d(3500); photo('2-installe');
  ok(await js("fetch('https://mardodev.github.io/quiz-biblique/maj.json?x=' + Date.now(), { cache: 'no-store' }).then(function () { return false; }, function () { return true; })"), 'Internet est bien coupé pendant cet essai');
  ok(await js("fetch('bible/66.json').then(function (r) { return r.ok; })"), 'la Bible se lit sans Internet');
  ok(await js('isSecureContext && !!crypto.subtle'), 'chiffrement disponible pour « Ma progression partout »');
  await js("localStorage.setItem('quiz-biblique', JSON.stringify({ v: 1, cat: 'J', nom: 'Ruth', pts: 120, inst: { d: 99999, vu: 1, ok: 0 }, regl: { son: false, mus: false } }))"); await js('location.reload()').catch(() => {}); await d(3500);
  await js("location.hash = '#/jouer'"); await d(1200); photo('3-jouer');
  await js("location.hash = '#/bible/43/3'"); ok(await attend("/Nicodème/.test(document.body.textContent)", 15000), 'Jean 3 affiché'); photo('4-bible');
  ok(await js("new Promise(function (o) { var a = new Audio('musique/matin.mp3'); a.volume = 0.01; a.ontimeupdate = function () { if (a.currentTime > 0.3) { a.pause(); o(true); } }; a.onerror = function () { o(false); }; a.play().catch(function () { o(false); }); setTimeout(function () { o(false); }, 15000); })"), 'la musique se joue');
  await js("location.hash = '#/reglages'"); await d(1200); photo('5-reglages');
  ok(await js("!/Télécharger l’APK|Télécharger pour Windows|Installer l’application|téléphone\\. Synchronisez/.test(document.body.textContent) && /cet ordinateur/.test(document.body.textContent)"), 'les réglages parlent de l’ordinateur, sans bouton d’installation');
  await js(`${texte('Enregistrer ma progression')}.click()`); await d(1500); const range = ps("[Environment]::GetFolderPath('MyDocuments')") + '\\Quiz biblique';
  const l = existsSync(range) ? readdirSync(range) : []; ok(l.length === 1 && JSON.parse(readFileSync(join(range, l[0]))).nom === 'Ruth', 'progression enregistrée dans Documents'); ok(await js("/Fichier enregistré/.test(document.body.textContent)"), 'et l’application le dit');
  await js(`${texte('Enregistrer ma progression')}.click()`); await d(1500); ok(readdirSync(range).length === 2, 'un fichier existant n’est pas remplacé');
  ok(await js("Capacitor.Plugins.Filesystem.writeFile({ path: '../x.exe', data: 'QQ==' }).then(function () { return false; }, function () { return true; })"), 'un programme ne peut pas être écrit');
  // Une partie au clavier.
  await js("location.hash = '#/jouer'"); await d(800); await js("[...document.querySelectorAll('#app a, #app button')].find(function (b) { return /Défi du jour/.test(b.textContent); }).click()"); 
  ok(await attend("document.querySelectorAll('.rep').length === 4", 15000), 'une partie commence'); photo('6-partie'); await touche('2', 50); ok(await attend("!!document.querySelector('.avis')", 8000), 'réponse donnée avec la touche 2'); photo('7-reponse');
  await js("dispatchEvent(new KeyboardEvent('keydown', { key: 'F11' }))"); await d(1500); photo('8-plein-ecran'); ok(await js('innerHeight >= screen.height - 2'), 'F11 : plein écran'); await js("dispatchEvent(new KeyboardEvent('keydown', { key: 'F11' }))"); await d(1200); ok(await js('innerHeight < screen.height - 2'), 'F11 : retour à la fenêtre');
  reseau(false); await d(1000);
  // Internet revenu : le vrai serveur et les liens.
  await js("location.href = 'https://example.com/'").catch(() => {}); await d(2500); ok(await js("location.host") === 'quiz.localhost', 'un lien extérieur ne remplace pas l’application');
  await js("location.hash = '#/actus'"); ok(await attend("document.querySelectorAll('.actu').length > 5", 30000), 'actualités chargées'); photo('9-actualites');
  const deux = spawn(exe, [], { stdio: 'ignore' }); await d(4000); ok(vivant() === '1' && deux.exitCode !== null, 'un second lancement ramène la même fenêtre');
  await js("location.hash = '#/bible/43/3'"); await attend("/Nicodème/.test(document.body.textContent)", 15000); await js("[...document.querySelectorAll('#app button,#app p,#app span')].filter(function (e) { return /Car Dieu a tant aimé/.test(e.textContent); }).pop().click()"); await d(600);
  await js(`${texte('Faire une carte à partager')}.click()`); await d(1500); await js(`${texte('Partager la carte')}.click()`); await d(2000); photo('9b-carte');
  ok(await js("/Image copiée/.test(document.body.textContent)") && ps('Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Clipboard]::ContainsImage()') === 'True', 'carte copiée, prête à coller dans un message');
  const serveur = readFileSync(join(ICI, '../../docs/app.js'), 'utf8').match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/)[0];
  ok(await js(`fetch('${serveur}?api=partages', { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (o) { return !!o; })`), 'le serveur des groupes et de la progression répond');
  const r = await cherche(); console.log('recherche :', r); ok(['rien', 'prete'].includes(r), 'recherche de mise à jour possible');
  await arrete();
  execFileSync(join(dossier, 'uninstall.exe'), ['/S'], { timeout: 120000 }); await d(6000); ok(!existsSync(exe), 'désinstallation propre'); ok(readdirSync(range).length === 2, 'les fichiers de la personne sont gardés');
} catch (e) { ok(false, 'arrêt 3 : ' + e.message); photo('z-arret'); }
await arrete();
console.log(fautes.length ? 'FAUTES : ' + fautes.join(' | ') : 'Aucune faute.'); process.exit(fautes.length ? 1 : 0);
