"""Écrit dist/maj.json : la liste signée des fichiers, que l'APK vérifie avant de se mettre à jour.
La clé reste hors du dépôt : QUIZ_CLE donne le chemin de cle.properties. La version ne change que si un fichier change."""
import base64,hashlib,json,os,re,sys,time
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.serialization import pkcs12,Encoding,PublicFormat
D=sys.argv[1] if len(sys.argv)>1 else 'dist'; AVANT=sys.argv[2] if len(sys.argv)>2 else None
cle=os.environ.get('QUIZ_CLE','/mnt/project-files/quiz-biblique/application/google-play/cle-privee/cle.properties')
p=dict(l.strip().split('=',1) for l in open(cle) if '=' in l and l[0]!='#')
k=pkcs12.load_key_and_certificates(open(p['fichier'],'rb').read(),p['motDePasse'].encode())[0]
if os.environ.get('CLE_PUBLIQUE'): open(os.environ['CLE_PUBLIQUE'],'wb').write(k.public_key().public_bytes(Encoding.DER,PublicFormat.SubjectPublicKeyInfo))
f={}
for r,_,l in os.walk(D):
    for n in l:
        c=os.path.relpath(os.path.join(r,n),D)
        if c in('sw.js','maj.json','.nojekyll','icones/partage.png') or c.startswith('telecharger/'): continue
        assert re.fullmatch(r'[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*\.[a-z0-9]+',c),c
        b=open(os.path.join(r,n),'rb').read(); f[c]=[hashlib.sha256(b).hexdigest(),len(b)]
f=dict(sorted(f.items())); v=re.search(r'2\.0\.[0-9a-f]{6}',open(D+'/app.js').read())[0]; n=int(os.environ.get('MAJ_N') or time.time()//60)
if AVANT and os.path.exists(AVANT):
    a=json.loads(json.load(open(AVANT))['d'])
    if a['f']==f: n=a['n']
    else: assert n>a['n']
# a : niveau minimal de la partie Android ; à augmenter si l'application exige un nouvel APK.
d=json.dumps({'n':n,'v':v,'a':1,'f':f},separators=(',',':'))
json.dump({'d':d,'s':base64.b64encode(k.sign(d.encode(),padding.PKCS1v15(),hashes.SHA256())).decode()},open(D+'/maj.json','w'))
print('maj',n,v,len(f),'fichiers')
