const pp=require('../nm/node_modules/puppeteer-core'),{sert}=require('./sert.js');let s=sert(8510);const ko=[],ok=(c,m)=>{if(!c)ko.push(m)},d=t=>new Promise(r=>setTimeout(r,t));
(async()=>{const br=await pp.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});const x=await br.newPage();x.on('pageerror',e=>ko.push('JS '+e.message));await x.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
await x.goto('http://localhost:8510/');await d(1500);
const cdp=await x.createCDPSession();const inst=await cdp.send('Page.getInstallabilityErrors');ok(!inst.installabilityErrors.length,'installable '+JSON.stringify(inst));const man=await cdp.send('Page.getAppManifest');ok(!man.errors.length,'manifeste '+JSON.stringify(man.errors));
ok(await x.evaluate(async()=>(await navigator.serviceWorker.getRegistration())?.active?.state=='activated'),'service worker');
// sans réseau : le serveur est arrêté
s.closeAllConnections();await new Promise(r=>s.close(r));await x.reload();await d(500);ok(await x.$('.accueil h1'),'hors ligne');
const met=async o=>{await x.evaluate(o=>{localStorage.setItem('quiz-biblique',JSON.stringify(o))},o);await x.reload();await d(200)};
const T=await x.evaluate(()=>{const d=new Date();return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}),J=n=>new Date((T-n)*864e5).toISOString().slice(0,10),jours=l=>Object.fromEntries(l.map(n=>[J(n),5]));
const serie=async l=>{await met({v:1,cat:'J',jours:jours(l)});return +await x.evaluate(()=>document.querySelector('.serie').textContent)};
for(const[l,n]of[[[],0],[[0],1],[[1],1],[[2],1],[[3],0],[[0,1,2],3],[[0,1,3,4],4],[[0,2,4],2],[[0,1,2,3,4,5,7,8,9,10,11,12,13,15],14],[[0,1,2,3,4,5,7,8,9,10,11,12,14,15],14],[[0,1,4,5],2]]){const r=await serie(l);ok(r==n,`série ${l} = ${r}, attendu ${n}`)}
// fichiers abîmés
for(const m of ['{','null','[]','{"v":1,"cat":"J","q":null,"revue":{"ZZ":[0,1]},"cours":{"mode":"etape","file":["ZZ","E1-01"],"i":0,"vus":2,"rates":[],"cat":"J","traces":"","n":0,"pts":0,"bons":0}}']){await x.evaluate(m=>localStorage.setItem('quiz-biblique',m),m);await x.reload();await d(150);ok(await x.evaluate(()=>document.querySelector('#app').children.length>0),'mémoire abîmée '+m.slice(0,10))}
// test de chapitre et contre la montre
await met({v:1,cat:'J'});const rep=bon=>x.evaluate(bon=>{const nu=s=>s.replace(/\u00a0/g,' '),q=nu(document.querySelector('.q').textContent),b=[...document.querySelectorAll('.rep')],j=b.find(b=>Object.values(DONNEES.q).some(z=>z[4]==nu(b.lastChild.textContent)&&z[3].replace(/^Complétez ce verset \(.+?\) : /,'').replace(/______/g,'mots manquants')==q));(bon?j:b.find(z=>z!=j)).click()},bon);
await x.click('.saut');await d(100);for(let i=0;i<10;i++){await rep(i>1);await d(30);await x.evaluate(()=>document.querySelector('#suite').click());await d(30)}ok(await x.evaluate(()=>/Chapitre ouvert/.test(document.body.innerText)),'test 8/10');await x.evaluate(()=>document.querySelector('#finir').click());await d(100);ok(await x.evaluate(()=>document.querySelectorAll('.pas.fait').length>=5),'étapes ouvertes');
await x.evaluate(()=>location.hash='#/jouer');await d(80);await x.evaluate(()=>[...document.querySelectorAll('.jeu,.tuileJ')].find(b=>b.textContent.startsWith('Contre')).click());await d(80);let n=0,t=Date.now();await x.screenshot({path:'cap/10chrono.png'});for(let i=0;i<20;i++){await rep(i%4!=3);n+=i%4!=3;await d(i%4!=3?420:1370)}while(!await x.$('.bilan')){if(Date.now()-t>63000){ko.push('chrono sans fin');break}await d(300)}
ok(await x.evaluate(n=>document.querySelector('.gros').textContent==n,n),'score chrono '+n);ok(Math.abs(Date.now()-t-60000)<1500,'durée '+(Date.now()-t));await x.screenshot({path:'cap/10chrono-bilan.png'});
// mise à jour : nouvelle version proposée puis appliquée
console.log('test2 défauts',ko.length,ko);await br.close();process.exit()})().catch(e=>{console.log('PLANTE',e.stack.slice(0,500),ko);process.exit(1)});
