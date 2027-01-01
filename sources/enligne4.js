// Défi 365 sur le vrai serveur : deux participants d'essai, effacés à la fin. Usage : node enligne4.js
const fs=require('fs'),cr=require('crypto'),U=fs.readFileSync(__dirname+'/src/app.js','utf8').match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/)[0];
const D=o=>fetch(U,{method:'POST',body:JSON.stringify({a:'defi',...o})}).then(r=>r.json()),j=Math.floor(Date.now()/864e5),A={id:cr.randomBytes(16).toString('hex'),d:j,n:3,j:1},B={id:cr.randomBytes(16).toString('hex'),d:j,n:1,j:0};let f=0;const ok=(v,m,r)=>{console.log(v?'ok   ':'FAUTE',m,v?'':JSON.stringify(r));if(!v)f++};
(async()=>{const t0=(await D({quoi:'total'})).t;try{let r=await D({...A,quoi:'creer',nom:'Essai A',titre:'Essai technique'});ok(r.ok&&r.g,'groupe créé',r);const code=r.g&&(r.g.code||r.g.c);console.log(JSON.stringify(r.g).replace(code,'……'));
r=await D({...B,quoi:'entrer',nom:'Essai B',code:'ZZZZZZ'});ok(/existe pas/.test(r.err),'mauvais code refusé',r);
r=await D({...B,quoi:'entrer',nom:'essai a',code});ok(/déjà pris/.test(r.err),'prénom en double refusé',r);
r=await D({...B,quoi:'entrer',nom:'Essai B',code});ok(r.ok&&/Essai A/.test(JSON.stringify(r.g))&&/Essai B/.test(JSON.stringify(r.g)),'le second voit le premier',r);
r=await D({...A,n:7,quoi:'maj'});ok(/Essai B/.test(JSON.stringify(r.g)),'le premier voit le second',r);
r=await D({...B,quoi:'maj'});ok(/7/.test(JSON.stringify(r.g)),'avancée transmise',r);
r=await D({...B,quoi:'quitter'});ok(r.ok&&!r.g,'quitter le groupe',r)}finally{for(const x of[A,B]){const r=await D({...x,quoi:'efface'});ok(r.ok,'participant d’essai effacé',r)}const t=(await D({quoi:'total'})).t;console.log('compteur avant',JSON.stringify(t0),'après',JSON.stringify(t))}
console.log(f?'FAUTES '+f:'Aucune faute')})();
