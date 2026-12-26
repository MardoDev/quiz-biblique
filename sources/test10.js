// Serveur : administrateur, contenu, pasteurs, prières
const {monte}=require('./salle-faux.js'),s=monte(),ko=[],ok=(c,m)=>{if(!c)ko.push(m)},A=o=>JSON.parse(s.appel(o)),C='ABC234',D=o=>A({a:'admin',code:C,...o});
ok(A({a:'contenu',v:'0'}).pareil||A({a:'contenu',v:'0'}).l.length===0,'vide');ok(A({a:'admin',code:'x',quoi:'liste'}).refuse,'code faux');ok(D({quoi:'liste'}).l.length===0,'liste vide');
const q=(o={})=>({t:'q',e:'publie',cat:'E',niv:1,th:'Question',txt:'=Qui a bâti l’arche ?',a:'Noé',x:['Abram','Moïse','David'],ref:'Genèse 6:14',r:'1.6.14',v:'Fais-toi une arche',...o}),d={t:'d',e:'publie',cat:'J',a:'Ruth',x:['Esther','Anne','Marie'],ind:['a','b','c','d'],ref:'Ruth 1:16',r:'8.1.16',v:'t'};
let r=D({quoi:'ecrire',l:[q(),d,q({e:'brouillon',a:''}),{t:'v',e:'publie',ref:'Jean 3:16',r:'43.3.16',v:'Car Dieu'}]});ok(r.faits&&r.l.length===4&&r.l[0].id==='NQ1'&&r.l[1].t==='d','écriture '+JSON.stringify(r).slice(0,200));ok(r.l[0].txt[0]!=='=','formule');
let p=A({a:'contenu',v:'0'});ok(p.l.length===3&&!p.l.some(x=>x.e==='brouillon'),'public '+JSON.stringify(p).slice(0,200));ok(A({a:'contenu',v:p.v}).pareil,'pareil');
for(const [m,o] of [['sans réponse',{a:''}],['doublon',{x:['noé','b','c']}],['réf',{r:'99.1.1'}],['thème',{th:'x'}],['niv',{niv:9}],['cat',{cat:'Z'}],['id',{id:'<b>'}],['id absent',{id:'NQ99'}]]){const n=D({quoi:'liste'}).l.length;ok(D({quoi:'ecrire',l:[q(),q(o)]}).err&&D({quoi:'liste'}).l.length===n,'tout ou rien '+m)}
ok(D({quoi:'ecrire',l:Array(101).fill(q())}).err,'101');r=D({quoi:'ecrire',l:Array(100).fill(0).map((_,i)=>q({txt:'Q'+i}))});ok(r.l.length===104,'100 '+r.l.length);for(let i=0;i<4;i++)r=D({quoi:'ecrire',l:Array(100).fill(0).map((_,j)=>q({txt:'long '.repeat(60)+i+j}))});p=A({a:'contenu',v:'0'});ok(p.l.length===503,'gros '+p.l.length);
r=D({quoi:'ecrire',l:[{id:'E1-01',t:'q',e:'masque'},{id:'NQ1',t:'q',e:'supprime'}]});p=A({a:'contenu',v:'0'});ok(p.l.some(x=>x.id==='E1-01'&&x.e==='masque')&&!p.l.some(x=>x.id==='NQ1'),'masque');
ok(D({quoi:'ecrire',l:[{t:'s',e:'publie',cat:'E',txt:'Noël',l:['NQ3']}]}).err,'questionnaire court');ok(D({quoi:'ecrire',l:[{t:'s',e:'publie',cat:'E',txt:'Noël',l:['E1-02','NQ5','FE-01']}]}).faits,'questionnaire');
// pasteurs
ok(D({quoi:'pasteur',x:{nom:''}}).err,'nom');r=D({quoi:'pasteur',x:{nom:'Pasteur Paul',eglise:'Grâce'}});r=D({quoi:'pasteur',x:{nom:'Pasteure Anne',direct:true}});const [P1,P2]=r.P;ok(/^P-[A-Z2-9]{10}$/.test(P1.code)&&P1.code!==P2.code&&!P1.direct&&P2.direct,'codes '+P1.code);
const M=(c,o)=>A({a:'pasteur',code:c,...o}),pr=(o={})=>({titre:'Merci',txt:'Seigneur, merci pour ce jour.\nAmen, dans ta paix.',th:'Reconnaissance',ref:'Jean 3:16',r:'43.3.16',v:'Car Dieu',e:'propose',...o});
ok(M('P-AAAAAAAAAA',{quoi:'liste'}).refuse,'faux pasteur');ok(M(C,{quoi:'liste'}).refuse,'code admin chez pasteur');ok(A({a:'admin',code:P1.code,quoi:'liste'}).refuse,'pasteur chez admin');
ok(!JSON.stringify(M(P1.code,{quoi:'liste'})).includes('P-'),'code divulgué');
r=M(P1.code,{quoi:'ecrire',x:pr()});ok(r.etat==='attente'&&r.R.length===1,'attente');const id=r.R[0].id;ok(!A({a:'contenu',v:'0'}).l.some(x=>x.t==='p'),'non publiée');
ok(M(P2.code,{quoi:'ecrire',x:pr({id})}).err,'modifier celle d’un autre');ok(M(P2.code,{quoi:'ecrire',x:{id,e:'supprime'}}).err,'supprimer celle d’un autre');ok(M(P2.code,{quoi:'liste'}).R.length===0,'voir les autres');
ok(M(P1.code,{quoi:'ecrire',x:pr({txt:'court'})}).err&&M(P1.code,{quoi:'ecrire',x:pr({th:'x'})}).err&&M(P1.code,{quoi:'ecrire',x:pr({r:'0.0.0'})}).err,'validation');
let a=D({quoi:'liste'}).R[0];ok(D({quoi:'priere',x:{id,e:'publie',d:'autre'}}).relire,'relire');ok(D({quoi:'priere',x:{id,e:'publie',d:a.d}}).R[0].e==='publie','valider');
let pub=A({a:'contenu',v:'0'}).l.filter(x=>x.t==='p');ok(pub.length===1&&pub[0].nom==='Pasteur Paul'&&pub[0].txt.includes('\n')&&!('pa' in pub[0])&&!('mot' in pub[0]),'parue '+JSON.stringify(pub));
ok(A({a:'prie',id}).n[id]===1&&A({a:'prie',id}).n[id]===2&&A({a:'prie'}).n[id]===2&&!Object.keys(A({a:'prie',id:'NP99'}).n).includes('NP99'),'j’ai prié');for(let i=0;i<200;i++)A({a:'prie',id});ok(A({a:'prie'}).n[id]<=120,'gonflage '+A({a:'prie'}).n[id]);
r=M(P1.code,{quoi:'ecrire',x:pr({id,titre:'Merci encore'})});ok(r.etat==='attente'&&!A({a:'contenu',v:'0'}).l.some(x=>x.t==='p'),'modifiée → à revalider');ok(r.R[0].n>0,'compteur gardé');
r=D({quoi:'priere',x:{id,e:'brouillon',mot:'Trop court'}});ok(M(P1.code,{quoi:'liste'}).R[0].mot==='Trop court','mot');ok(D({quoi:'liste'}).R.length===0,'brouillon invisible admin');
r=M(P2.code,{quoi:'ecrire',x:pr({du:'2099-01-01'})});ok(r.etat==='publie','directe');ok(M(P2.code,{quoi:'ecrire',x:{id:r.R[0].id,e:'supprime'}}).R.length===0&&!A({a:'contenu',v:'0'}).l.some(x=>x.t==='p'),'supprimée');
D({quoi:'pasteur',x:{id:P2.id,nom:'Anne',actif:false}});ok(M(P2.code,{quoi:'liste'}).refuse,'arrêté');r=D({quoi:'pasteur',x:{id:P1.id,nom:'Paul',neuf:true}});ok(M(P1.code,{quoi:'liste'}).refuse&&M(r.P[0].code,{quoi:'liste'}).moi,'nouveau code');
for(let i=0;i<12;i++)r=A({a:'admin',code:'zz',quoi:'liste'});ok(/Trop/.test(r.err)&&/Trop/.test(D({quoi:'liste'}).err),'blocage');
console.log(ko.length+' défaut(s)',ko);process.exit(ko.length?1:0)
