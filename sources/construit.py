import json,hashlib,os,shutil,re,base64,subprocess
os.chdir('/home/user/w/app'); d='dist'; shutil.rmtree(d,ignore_errors=True); os.makedirs(d+'/polices'); shutil.copytree('src/icones',d+'/icones'); shutil.copytree('src/bible',d+'/bible'); shutil.copytree('src/musique',d+'/musique')
AIRS=sorted(os.listdir('src/musique')); HM=hashlib.sha1(b''.join(open('src/musique/'+f,'rb').read() for f in AIRS)).hexdigest()[:8]
HB=hashlib.sha1(b''.join(open(f'src/bible/{i}.json','rb').read() for i in range(1,67))).hexdigest()[:8]
F='node_modules/@fontsource/'
for a,b in [('barlow/files/barlow-latin-400-normal','b400'),('barlow/files/barlow-latin-600-normal','b600'),('barlow-condensed/files/barlow-condensed-latin-600-normal','bc600'),('barlow-condensed/files/barlow-condensed-latin-700-normal','bc700')]: shutil.copy(F+a+'.woff2',f'{d}/polices/{b}.woff2')
shutil.copy(F+'barlow/LICENSE',d+'/polices/LICENCE.txt')
R=lambda f:open('src/'+f).read()
def mini(s): return subprocess.run(['../nm/node_modules/.bin/terser','-c','-m'],input=s,capture_output=True,text=True,check=True).stdout
js=mini(R('app.js').replace('/*__MODULES__*/',R('bible.js')+R('cartes.js')+R('coach.js')+R('regles.js')+R('groupe.js')+R('admin.js')+R('priere.js')+R('musique.js')+R('suivi.js')).replace('__APK__',os.environ.get('APK','5'))); css=re.sub(r'\s*\n\s*','',re.sub(r'/\*.*?\*/','',R('app.css'))); don='window.DONNEES='+R('donnees.json'); html=R('index.html')
v='2.0.'+hashlib.sha1((js+css+don+html+R('sw.js')+R('manifest.webmanifest')).encode()).hexdigest()[:6]; js=js.replace('__VERSION__',v)
W=lambda f,s:open(f'{d}/{f}','w').write(s)
W('app.js',js);W('app.css',css);W('donnees.js',don);W('index.html',html);W('manifest.webmanifest',R('manifest.webmanifest'));W('confidentialite.html',R('confidentialite.html'))
fs=['./']+sorted(os.path.relpath(os.path.join(r,f),d) for r,_,l in os.walk(d) for f in l if not f.endswith('.txt') and not r.endswith(('bible','musique')) and f not in ('index.html','partage.png'))
W('sw.js',R('sw.js').replace('__VERSION__',v).replace('__BIBLE__',HB).replace('__MUSIQUE__',HM).replace('__AIRS__',json.dumps(['musique/'+f for f in AIRS])).replace('__FICHIERS__',json.dumps(fs)))
# aperçu : un seul fichier
c=re.sub(r'url\((polices/\w+\.woff2)\)',lambda m:'url(data:font/woff2;base64,'+base64.b64encode(open(d+'/'+m[1],'rb').read()).decode()+')',css)
a=re.sub(r'<(?:meta (?:property="og|name="twitter)[^>]*|link rel="(manifest|icon|apple-touch-icon|preload)"[^>]*)>\n','',html).replace('<link rel="stylesheet" href="app.css">','<style>'+c+'</style>')
a=a.replace('<script src="donnees.js" defer></script>\n<script src="app.js" defer></script>','<script>window.APERCU=1;'+don.replace('</','<\\/')+'</script>\n<script>'+js.replace('</','<\\/')+'</script>')
a=a.replace('</title>','</title>\n<meta name="claude:search" content="Quiz biblique en français : sentier d’étapes, défi du jour, devinettes à indices, versets à remettre en ordre, révisions et progrès. Texte Louis Segond 1910. Écran noir et or avec une flamme.">')
open('apercu.html','w').write(a); print(v,{f:os.path.getsize(d+'/'+f) for f in ['app.js','app.css','donnees.js']},'apercu',len(a))
