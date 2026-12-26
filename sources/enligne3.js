// Synchronisation sur le vrai site et le vrai serveur, avec une progression fictive, effacée à la fin.
const pp=require('../nm/node_modules/puppeteer-core'),U='https://mardodev.github.io/quiz-biblique/';
const d=t=>new Promise(r=>setTimeout(r,t));let ko=[];const ok=(v,m)=>{console.log(v?'ok':'KO',m);if(!v)ko.push(m)};
(async()=>{const b=await pp.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--proxy-server='+(process.env.HTTPS_PROXY||'')]});
const neuf=async o=>{const x=await(await b.createBrowserContext()).newPage();await x.setViewport({width:390,height:844});x.on('pageerror',e=>ko.push(e.message));await x.goto(U+'confidentialite.html',{timeout:40000});if(o)await x.evaluate(o=>localStorage.setItem('quiz-biblique',JSON.stringify(o)),o);return x};
const va=async(x,h)=>{await x.goto(U+h,{timeout:40000});await d(1200)};
const clic=async(x,t)=>{const r=await x.evaluate(t=>{const e=[...document.querySelectorAll('button,a')].filter(e=>e.offsetParent&&e.textContent.includes(t)).pop();if(e)e.click();return!!e},t);if(!r){console.log(await x.evaluate(()=>document.body.innerText.slice(0,500)));throw Error('introuvable '+t)}};
const att=async(x,f,a)=>{const t=Date.now();while(Date.now()-t<28000){if(await x.evaluate(f,a))return Date.now()-t;await d(300)}return 0};
const lie=()=>{const s=JSON.parse(localStorage.getItem('quiz-biblique-suivi')||'null');return s&&s.v>0};
const S=x=>x.evaluate(()=>JSON.parse(localStorage.getItem('quiz-biblique')||'{}'));
const E={v:1,cat:'J',nom:'Essai',pts:120,etapes:{E:{},J:{1:3}},q:{'J1-01':[2,0]}};
const a=await neuf(E);await va(a,'#/suivi');await clic(a,'Activer');let t=await att(a,lie);ok(t,'activation '+t+' ms');
if(!t){console.log(await a.evaluate(()=>document.body.innerText.slice(0,600)));process.exit(1)}
const code=await a.evaluate(()=>JSON.parse(localStorage.getItem('quiz-biblique-suivi')).code);
const c=await neuf();await va(c,'#/suivi/'+code);await clic(c,'Retrouver');t=await att(c,()=>(JSON.parse(localStorage.getItem('quiz-biblique')||'{}').pts)===120);ok(t,'second appareil '+t+' ms');
await c.evaluate(()=>{const s=JSON.parse(localStorage.getItem('quiz-biblique'));s.pts=150;localStorage.setItem('quiz-biblique',JSON.stringify(s))});await c.reload();await d(1000);await va(c,'#/suivi');
let v0=await c.evaluate(()=>JSON.parse(localStorage.getItem('quiz-biblique-suivi')).v);t=await att(c,()=>JSON.parse(localStorage.getItem('quiz-biblique-suivi')).v>=2);ok(t,'changement envoyé sans rien toucher '+t+' ms (version '+v0+')');
await a.reload();t=await att(a,()=>JSON.parse(localStorage.getItem('quiz-biblique')).pts===150);ok(t,'reçu à l’ouverture sur le premier '+t+' ms');
await va(a,'#/suivi');await a.screenshot({path:'/tmp/enligne3.png'});await clic(a,'Supprimer la copie');await d(400);await a.evaluate(()=>document.querySelector('.voile .b').click());t=await att(a,()=>!localStorage.getItem('quiz-biblique-suivi'));ok(t,'copie supprimée '+t+' ms');
ok((await S(a)).pts===150,'progression gardée sur l’appareil');
const z=await neuf();await va(z,'#/suivi/'+code);await clic(z,'Retrouver');await d(6000);ok(!(await S(z)).pts,'code supprimé inutilisable');console.log(await z.evaluate(()=>(document.querySelector('.alerte')||{}).textContent));
console.log('défauts',ko);process.exit(ko.length?1:0)})().catch(e=>{console.log('PLANTE',e.stack,ko);process.exit(1)});
