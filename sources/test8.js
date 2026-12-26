// Serveur du jeu en groupe : accès, triche, reprise, 40 joueurs, plusieurs salles
const {monte}=require('./salle-faux.js'),s=monte(),ko=[],ok=(c,m)=>{if(!c)ko.push(m)},A=o=>JSON.parse(s.appel(o)),H='h'.repeat(40),pid=n=>'joueur-numero-'+String(n).padStart(6,'0');
ok(A('{').err,'json');ok(A({a:'creer',hote:H,mdp:'abc'}).err,'mdp court');let r=A({a:'creer',hote:H,mdp:'Vigne12 '}),c=r.code;ok(/^\d{4}$/.test(c),'code');
ok(A({a:'entrer',code:c,mdp:'vigne13',nom:'A',pid:pid(1)}).err==='Code ou mot de passe incorrect.','mauvais mdp');ok(A({a:'entrer',code:c==='1234'?'4321':'1234',mdp:'vigne12',nom:'A',pid:pid(1)}).err==='Code ou mot de passe incorrect.','mauvais code');
for(let i=0;i<40;i++){const e=A({a:'entrer',code:c,mdp:'VIGNE12',nom:'Joueur '+i,pid:pid(i)});ok(e.i===i,'entrée '+i+JSON.stringify(e))}
ok(/complète/.test(A({a:'entrer',code:c,mdp:'vigne12',nom:'Trop',pid:pid(99)}).err),'41e');ok(A({a:'entrer',code:c,mdp:'vigne12',nom:'x',pid:pid(3)}).i===3,'retour même téléphone');
ok(A({a:'hote',code:c,hote:'x'.repeat(40)}).refuse,'faux modérateur');ok(A({a:'fermer',code:c}).refuse,'fermeture sans clé');ok(A({a:'retirer',code:c,hote:'',i:1}).refuse,'retrait sans clé');
A({a:'retirer',code:c,hote:H,i:5});ok(A({a:'etat',code:c,i:5,pid:pid(5)}).sorti,'retiré');ok(A({a:'entrer',code:c,mdp:'vigne12',nom:'joueur 7',pid:pid(77)}).err,'nom pris');A({a:'liberer',code:c,hote:H,i:7});ok(A({a:'entrer',code:c,mdp:'vigne12',nom:'joueur 7',pid:pid(77)}).i===7,'reprise nom');ok(A({a:'etat',code:c,i:7,pid:pid(7)}).sorti,'ancien téléphone');
const t=s.now(),V=(n,p={})=>({n,ph:'question',debut:t-1000,fin:t+20000,vue:{v:n,ph:'question',Q:{debut:t-1000,fin:t+20000,pas:7,q:'?',choix:['a','b','c','d'],ind:['1','2','3','4']}},P:{0:{nom:'Joueur 0'}},...p});
let h=A({a:'hote',code:c,hote:H,etat:V(1)});ok(h.J.length===40&&h.J[5].x&&!('p' in h.J[0]),'liste '+JSON.stringify(h.J[0]));ok(!JSON.stringify(h).includes('joueur-numero'),'identifiant divulgué');
let e=A({a:'etat',code:c,i:0,pid:pid(0)});ok(e.vue.Q.ind.length===2,'indices '+e.vue.Q.ind.length);ok(e.rep===-1&&e.moi.nom==='Joueur 0','moi');ok(A({a:'etat',code:c,i:0,pid:pid(1)}).sorti,'usurpation');
ok(A({a:'repondre',code:c,i:0,pid:pid(0),n:1,c:2,ms:10}).c===2,'réponse');ok(A({a:'repondre',code:c,i:0,pid:pid(0),n:1,c:1,ms:10}).c===2,'réponse changée');ok(A({a:'repondre',code:c,i:1,pid:pid(0),n:1,c:1}).err,'répondre pour un autre');ok(A({a:'repondre',code:c,i:1,pid:pid(1),n:2,c:1}).err,'autre question');ok(A({a:'repondre',code:c,i:1,pid:pid(1),n:1,c:7}).err,'choix 7');
A({a:'hote',code:c,hote:H,etat:V(3,{debut:t-60000,fin:t-10000})});ok(/Temps/.test(A({a:'repondre',code:c,i:1,pid:pid(1),n:3,c:1}).err),'hors délai');A({a:'hote',code:c,hote:H,etat:V(4,{debut:t+9000})});ok(/départ/.test(A({a:'repondre',code:c,i:1,pid:pid(1),n:4,c:1}).err),'avant départ');
ok(A({a:'hote',code:c,hote:H}).R[0].n===1,'réponse lue');
// mémoire perdue puis partie rouverte sous le même code
const noms=A({a:'hote',code:c,hote:H}).J.map(j=>j.x?'':j.nom);s.cache.clear();ok(A({a:'etat',code:c,i:0,pid:pid(0)}).perdue&&A({a:'hote',code:c,hote:H}).perdue,'perdue');ok(A({a:'creer',hote:H,mdp:'vigne12',code:c,noms}).code===c,'rouverte');ok(A({a:'etat',code:c,i:9,pid:pid(9)}).perdue,'expulsé après réouverture');ok(A({a:'entrer',code:c,mdp:'vigne12',nom:'Joueur 9',pid:pid(9)}).i===9,'retour après perte');
for(let i=0;i<31;i++)r=A({a:'entrer',code:c,mdp:'faux'+i,nom:'x',pid:pid(500)});ok(/Trop d’essais/.test(r.err),'essais illimités');
A({a:'fermer',code:c,hote:H});ok(A({a:'etat',code:c,i:9,pid:pid(9)}).ferme,'fermée');ok(![...s.cache.values()].some(v=>v[0].includes('Joueur')),'noms restants');
const cs=new Set();for(let i=0;i<20;i++){const r=A({a:'creer',hote:H,mdp:'rocher'+i});cs.add(r.code)}ok(cs.size===20,'salles distinctes '+cs.size);for(let i=0;i<20;i++)r=A({a:'creer',hote:H,mdp:'rocher'+i});ok(r.err,'création illimitée');
console.log('serveur défauts',ko);process.exit(ko.length?1:0);
