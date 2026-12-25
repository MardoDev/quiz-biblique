import json,re,random,unicodedata
L='/home/user/w/lib/'
import sys;sys.path.insert(0,L);import complete
b=complete.o;b.update({k:v for k,v in complete.b.items() if k!='13.12.21'}); Q=json.load(open(L+'qcm.json')); I=json.load(open(L+'ind.json')); V=json.load(open(L+'versets.json')); bank=json.load(open(L+'bank.json'))
bk={x['id']:x for x in bank['bank']}
livres=[re.sub(r'^Psaumes$','Psaume',x) for x in bank['books']]
r0=lambda r:r.replace(' (à vérifier)','')
rnd=random.Random(1910)
def norm(s): return set(w for w in re.findall(r'[a-z0-9]+',unicodedata.normalize('NFD',s.lower().replace('œ','oe')).encode('ascii','ignore').decode()) if len(w)>3)
def titre(t): # titres des psaumes
    return re.sub(r"^((Au chef des chantres|Des fils de Koré|Sur alamoth|Cantique( des degrés)?|Psaume|De David|Cantique de David|Psaume de David|De Salomon)\. ?)+",'',t)
def texte(q):
    id,_,_,typ,qu,a,*x,r=q[:10];r=r0(r)
    if bk[id]['x']:
        t=bk[id]['x']; m=re.match(r'^(.+?) (\d+):(\d+)',r); return [r,t[0].upper()+t[1:],f'{livres.index(m[1])+1}.{m[2]}.{m[3]}']
    best=None
    for p in r.split(' ; '):
        m=re.match(r'^(.+?) (\d+):(\d+)(?:-(\d+))?(?: \(ou (\d+:\d+) selon l.édition\))?$',p)
        if not m or m[1] not in livres: continue
        n=livres.index(m[1])+1
        for v in range(int(m[3]),int(m[4] or m[3])+1):
            t=b.get(f'{n}.{m[2]}.{v}')
            if not t: continue
            t=titre(t); s=len(norm(t)&norm(a))*3+len(norm(t)&norm(qu))-(len(t)>300)*2
            if best is None or s>best[0]: best=(s,p if m[5] else f'{m[1]} {m[2]}:{v}',t,f'{n}.{m[2]}.{v}')
    return [best[1],best[2][0].upper()+best[2][1:],best[3]] if best else None
D={'q':{},'i':{},'v':[[r,t.replace(', -je',', je')] for r,t in V],'p':{}}
sans=[]
for q in Q:
    id,c,n,t,qu,a,x1,x2,x3,r=q; v=texte(q)
    if not v: sans.append(id)
    D['q'][id]=[c,int(n),t,qu,a,x1,x2,x3,r.replace(' (à vérifier)','')]+(v or [])
for d in I: D['i'][d[0]]=d[1:]
# parcours : étapes de 7 questions variées + 1 exercice de verset ou devinette à indices
mots=[len(t.split()) for _,t in D['v']]
for c in 'EJ':
    ordre=[i for i,m in enumerate(mots) if (5<=m<=14 if c=='E' else 9<=m<=26)]; rnd.shuffle(ordre)
    fin=[k for k in D['i'] if k[1]==c]; etapes=[]
    for n in range(1,5):
        par={}
        for id,q in D['q'].items():
            if q[0]==c and q[1]==n: par.setdefault(q[2],[]).append(id)
        for l in par.values(): rnd.shuffle(l)
        tot=sum(map(len,par.values())); nb=max(1,round(tot/7)); E=[[] for _ in range(nb)]
        suite=[id for t in sorted(par,key=lambda t:-len(par[t])) for id in par[t]]
        for k,id in enumerate(suite): E[k%nb].append(id)
        for k,e in enumerate(E):
            rnd.shuffle(e)
            if len(etapes)%3==2 and fin: e.append(fin.pop(0))
            elif len(etapes)%3==1: e.append('R%d'%ordre.pop())
            else: e.insert(len(e)//2,'O%d'%ordre.pop())
            etapes.append([n,e])
    D['p'][c]=etapes
    print(c,len(etapes),[len(e) for _,e in etapes])
print('sans texte',sans)

# versets connus : identifiant dans la Bible
REEL={'Psaume 46:2':'19.46.1','Psaume 51:12':'19.51.10','Ésaïe 9:5':'23.9.6'}
for v in D['v']:
    m=re.match(r'^(.+?) (\d+):(\d+)$',v[0]); k=REEL.get(v[0]) or f'{livres.index(m[1])+1}.{m[2]}.{m[3]}'
    assert norm(v[1])<=norm(b[k]),(v,b[k]); v.append(k)
# toute la Bible, un fichier par livre
import os,shutil
B={}
for k,t in b.items():
    l,c,v=map(int,k.split('.')); B.setdefault(l,{}).setdefault(c,{})[v]=re.sub(r' -$','',t.replace(' ,',','))
assert len(B)==66 and sum(len(c) for l in B.values() for c in l.values())==31102
shutil.rmtree('/home/user/w/app/src/bible',ignore_errors=True);os.makedirs('/home/user/w/app/src/bible')
desc=[x.split('|') for x in open('/home/user/w/app/livres.txt').read().strip().split('\n')]; assert len(desc)==66
D['l']=[]
for l in range(1,67):
    C=[[B[l][c][v] for v in range(1,len(B[l][c])+1)] for c in range(1,len(B[l])+1)]
    json.dump(C,open(f'/home/user/w/app/src/bible/{l}.json','w'),ensure_ascii=False,separators=(',',':'))
    D['l'].append([livres[l-1].replace('Psaume','Psaumes') if l==19 else livres[l-1],desc[l-1][0],desc[l-1][1],[len(c) for c in C]])
# mots mystères, chacun avec un verset qui le contient
nu=lambda s:unicodedata.normalize('NFD',s.replace('œ','oe')).encode('ascii','ignore').decode().upper()
idx={}
for k,t in b.items():
    if 40<=len(t)<=170 and t[0].isupper() and re.search(r'[.!?]$',t):
        for w in set(re.findall(r'[A-Z]+',nu(t))): idx.setdefault(w,[]).append(k)
connus={v[2] for v in D['v']}; D['m']=[]
for w in open('/home/user/w/app/mots.txt').read().split():
    if not 5<=len(w)<=7 or w not in idx or w=='BABYLON': print('mot écarté',w); continue
    c=idx[w]; D['m'].append([w,next((k for k in c if k in connus),None) or next((k for k in c if int(k.split('.')[0]) in (43,42,40,45,58,60,62)),None) or next((k for k in c if int(k.split('.')[0]) in (19,20,23,1,2)),None) or c[len(c)//2]])
rnd.shuffle(D['m']); print(len(D['m']),'mots'); 
for w,k in D['m'][:12]: print(w,k,b[k])
json.dump(D,open('/home/user/w/app/src/donnees.json','w'),ensure_ascii=False,separators=(',',':'))
print(os.path.getsize('/home/user/w/app/src/donnees.json'))
for id in rnd.sample([k for k,q in D['q'].items() if q[2]!='Verset'],45): q=D['q'][id];print(id,'|',q[3][:80],'|',q[4],'|',' : '.join(q[9:])[:170])
