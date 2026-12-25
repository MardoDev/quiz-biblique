// Fabrique un exercice de chaque sorte pour les 31 102 versets et vérifie sa forme.
const fs=require('fs');const D=JSON.parse(fs.readFileSync('src/donnees.json'));
const S={cat:'J',lus:{},dec:{}};let src=fs.readFileSync('src/app.js','utf8');const f=n=>{const i=src.indexOf('function '+n+'(');let j=i,k=0;for(j=src.indexOf('{',i);;j++){if(src[j]=='{')k++;if(src[j]=='}'&&!--k)break}return src.slice(i,j+1)};
const code=['hasard','melange'].map(f).join('\n')+'\nvar JEUX={};addEventListener=function(){};\n'+fs.readFileSync('src/bible.js','utf8')+'\nreturn {genere,TEXTES,nu,texte};';
const M=new Function('D','S','addEventListener',code)(D,S,()=>{});for(let l=1;l<67;l++)M.TEXTES[l]=JSON.parse(fs.readFileSync('src/bible/'+l+'.json'));
const st={},bad=[],ex={};for(const g of 'TFSBM')st[g]=[0,0];let n=0;
for(let l=1;l<67;l++)M.TEXTES[l].forEach((vs,c)=>vs.forEach((t,v)=>{n++;if(n%8)return;const k=`${l}.${c+1}.${v+1}`;if(!t||t.length<3)bad.push('vide '+k);for(const g of 'TFSBM'){const e=M.genere(g+k);if(!e){st[g][1]++;continue}st[g][0]++;if(e.k=='qcm'){const o=[e.a,...e.x];if(new Set(o.map(M.nu)).size!=o.length||o.some(x=>!x)||(g!='F'&&o.length!=4))bad.push(g+k+' '+o.join('|'));if(g=='T'&&(e.q.split('______').length!=2))bad.push('trou '+g+k);if(g=='F'&&e.a!='Exact'&&e.q===t)bad.push('F id '+k)}if(n%3120==0&&g!='M')(ex[g]=ex[g]||[]).push([e.consigne,e.q,'>'+e.a,e.x.join(' / ')].join(' | '))}}));
console.log(n,st,bad.length,bad.slice(0,10));for(const g in ex)console.log(ex[g].join('\n'))
