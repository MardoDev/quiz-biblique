"""Trois instrumentaux originaux, écrits et fabriqués par calcul : aucun enregistrement, aucun air existant."""
import numpy as np, subprocess, os, sys
SR=44100; rng=np.random.default_rng(1910)
NOM={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def hz(n):
    a=NOM[n[0]]+(1 if '#' in n else -1 if 'b' in n else 0)+12*(int(n[-1])+1); return 440*2**((a-69)/12)
class Piste:
    def __init__(s,duree): s.x=np.zeros((int(duree*SR),2)); s.r=np.zeros_like(s.x)
    def pose(s,son,t,v,pan=0,rev=.4):
        i=max(0,int(t*SR)); son=son[:max(0,len(s.x)-i)]; g=np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])
        st=son[:,None]*g*v; s.x[i:i+len(son)]+=st; s.r[i:i+len(son)]+=st*rev
    def finit(s,queue=2.6):
        n=int(3.2*SR); t=np.arange(n)/SR; out=s.x.copy(); L=len(s.x)
        for c in range(2):
            ir=rng.standard_normal(n)*np.exp(-t/queue*3.2); F=np.fft.rfft(ir); f=np.fft.rfftfreq(n,1/SR); ir=np.fft.irfft(F/(1+(f/2600)**2)*(f/(f+140)),n); ir/=np.sqrt((ir**2).sum())
            N=1<<int(np.ceil(np.log2(L+n))); out[:,c]+=np.fft.irfft(np.fft.rfft(s.r[:,c],N)*np.fft.rfft(ir,N),N)[:L]
        return out
def env(n,a,r):
    e=np.ones(n); a=min(int(a*SR),n//2); r=min(int(r*SR),n//2); e[:a]=np.sin(np.linspace(0,np.pi/2,a))**2; e[n-r:]=np.cos(np.linspace(0,np.pi/2,r))**2; return e
def piano(f,d=3.5):
    n=int(d*SR); t=np.arange(n)/SR; s=np.zeros(n)
    for k in range(1,9):
        fk=f*k*np.sqrt(1+.0004*k*k)
        if fk>9000: break
        s+=np.sin(2*np.pi*fk*t+rng.random()*.4)*(.62**(k-1))*np.exp(-t*(.75+.55*k)*(f/260)**.35)
    return s*env(n,.006,.4)
def pince(f,d=2.2):
    n=int(d*SR); p=SR/f; m=int(p); b=rng.uniform(-1,1,m); b=np.convolve(b,np.ones(5)/5,'same'); o=np.empty(n)
    o[:m]=b; k=m; dec=.996
    while k<n:   # corde pincée (Karplus-Strong), période par période
        pr=o[k-m:k]; av=np.roll(pr,1); av[0]=o[k-m-1] if k>m else pr[0]; q=min(m,n-k); o[k:k+q]=(dec*.5*(pr+av))[:q]; k+=q
    x=np.arange(n)*(f/(SR/(m+.5))); return np.interp(np.clip(x,0,n-1),np.arange(n),o)*env(n,.002,.5)*2
def nappe(f,d):
    n=int(d*SR); t=np.arange(n)/SR; s=np.zeros(n)
    for de in (-.0025,0,.0028):
        ph=rng.random()*6.28
        for k in range(1,7): s+=np.sin(2*np.pi*f*(1+de)*k*t+ph*k)*(1/k**1.9)*(1+.12*np.sin(2*np.pi*.17*t+ph))
    return s/3*env(n,1.4,1.8)
def cloche(f,d=2.6):
    n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)*np.exp(-t*2.1)+.28*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*6)+.1*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*11))*env(n,.003,.3)
def basse(f,d):
    n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+.25*np.sin(4*np.pi*f*t))*env(n,.05,.5)*np.exp(-t*.35)
hum=lambda a=.012: rng.normal(0,a)
def matin():
    b=60/69; A={'D':['D3','A3','D4','F#4','A4'],'Bm':['B2','F#3','B3','D4','F#4'],'G':['G2','D3','B3','D4','G4'],'A':['A2','E3','A3','C#4','E4'],'Em':['E3','B3','E4','G4','B4'],'F#m':['F#2','C#3','A3','C#4','F#4'],'As':['A2','E3','A3','D4','E4']}
    G=['D','A','Bm','G','D','F#m','G','As','Bm','G','D','A','Em','G','As','A','D','A','Bm','G','Em','As','D','D']
    M={0:[(0,'F#5',2),(2,'E5',1),(3,'D5',1)],1:[(0,'E5',3)],2:[(0,'D5',2),(2,'F#5',2)],3:[(0,'B4',3)],4:[(0,'A4',1),(1,'D5',1),(2,'F#5',2)],5:[(0,'A5',2),(2,'F#5',2)],6:[(0,'G5',1),(1,'F#5',1),(2,'D5',2)],7:[(0,'E5',4)],8:[(0,'F#5',1.5),(1.5,'B5',2.5)],9:[(0,'A5',1),(1,'G5',1),(2,'D5',2)],10:[(0,'F#5',3)],11:[(0,'E5',2),(2,'C#5',2)],12:[(0,'B4',1),(1,'E5',1),(2,'G5',2)],13:[(0,'F#5',1),(1,'D5',3)],14:[(0,'D5',2),(2,'E5',2)],15:[(0,'C#5',4)],16:[(0,'F#5',2),(2,'E5',1),(3,'D5',1)],17:[(0,'E5',3)],18:[(0,'D5',2),(2,'F#5',2)],19:[(0,'G5',2),(2,'B4',2)],20:[(0,'B4',1),(1,'D5',1),(2,'E5',2)],21:[(0,'D5',2),(2,'C#5',2)],22:[(0,'D5',4)]}
    P=Piste(len(G)*4*b+3)
    for m,g in enumerate(G):
        t=m*4*b; a=A[g]; fin=m>=22; v=.62+.2*np.sin(np.pi*m/len(G))
        P.pose(piano(hz(a[0]),5),t+abs(hum()),.5*v,-.25)
        for j,i in enumerate([1,2,3,4,3,2,3] if not fin else [1,2,3] if m==22 else []): P.pose(piano(hz(a[i]),2.8),t+(j+1)*b/2+hum(),(.2+.05*rng.random())*v,-.12+.08*i)
        if m<23:
            for i in (1,2,3): P.pose(nappe(hz(a[i]),4*b+2),t,.05*v,(-.5,.5,0)[i-1],.7)
        for q,n,d in M.get(m,[]): P.pose(piano(hz(n),max(2.4,d*b+1.4)),t+q*b+hum(),.42*v,.15,.55)
    return P.finit()
def sentier():
    b=60/96; A={'C':['C3','G3','C4','E4','G4'],'Am':['A2','E3','A3','C4','E4'],'F':['F2','C3','A3','C4','F4'],'G':['G2','D3','B3','D4','G4'],'Dm':['D3','A3','D4','F4','A4'],'Em':['E3','B3','E4','G4','B4']}
    G=['C','C','F','G','C','Am','F','G','Am','Em','F','C','Dm','F','G','G','C','C','F','G','C','Am','Dm','G','F','C','F','G','Am','F','G','C','C']
    M=[[(0,'G4'),(1,'C5'),(2,'E5'),(3,'D5')],[(0,'C5'),(1.5,'E5'),(2,'G5')],[(0,'A5'),(1,'G5'),(2,'F5'),(3,'A4')],[(0,'B4'),(1,'D5'),(2,'G5')],[(0,'E5'),(1,'G5'),(1.5,'E5'),(2,'C5')],[(0,'C5'),(1,'B4'),(2,'A4')],[(0,'A4'),(1,'C5'),(2,'F5'),(3,'E5')],[(0,'D5'),(2,'B4')]]
    N=[[(0,'E5'),(1,'A5'),(2,'E5')],[(0,'G5'),(1.5,'E5'),(2,'B4')],[(0,'C5'),(1,'F5'),(2,'A5')],[(0,'G5'),(2,'E5')],[(0,'F5'),(1,'D5'),(2,'A4')],[(0,'C5'),(1,'A4'),(2,'C5'),(3,'F5')],[(0,'G5'),(1,'D5'),(2,'B4')],[]]
    suite=M+N+M+[[(0,'F5'),(1,'A5'),(2,'C6')],[(0,'G5'),(2,'E5')],[(0,'A5'),(1,'F5'),(2,'C5')],[(0,'D5'),(1,'G5'),(2,'B5')],[(0,'C6'),(1.5,'A5'),(2,'E5')],[(0,'F5'),(1,'E5'),(2,'D5')],[(0,'D5'),(1,'B4'),(2,'D5')],[(0,'C5')],[]]
    P=Piste(len(G)*4*b+3)
    for m,g in enumerate(G):
        t=m*4*b; a=A[g]; fin=m>=len(G)-2
        P.pose(basse(hz(a[0]),1.9*b),t,.26,0,.1)
        if not fin: P.pose(basse(hz(a[1])/ (2 if hz(a[1])>150 else 1),1.7*b),t+2*b,.18,0,.1)
        if m<len(G)-1:
            for j,i in enumerate([1,3,2,4,2,3,2,3] if not fin else [1,2,3,4]): P.pose(pince(hz(a[i])),t+j*b/2+hum(.006)+(.03*b if j%2 else 0),(.3 if j%4==0 else .2)+.04*rng.random(),-.35)
            for i in (2,3): P.pose(nappe(hz(a[i]),4*b+1.5),t,.035,.4*(-1)**i,.6)
        for q,n in suite[m]: P.pose(cloche(hz(n)),t+q*b+hum(.006),.2,.3,.45)
    return P.finit(1.8)
def veillee():
    b=60/54; A={'F':['F2','C3','A3','C4','F4'],'Dm':['D3','A3','D4','F4','A4'],'Bb':['Bb2','F3','Bb3','D4','F4'],'C':['C3','G3','C4','E4','G4'],'Csus':['C3','G3','C4','F4','G4'],'Am':['A2','E3','A3','C4','E4'],'Gm':['G2','D3','Bb3','D4','G4']}
    G=['F','Dm','Bb','Csus','F','Am','Bb','C','Dm','Bb','F','C','Gm','Bb','Csus','C','F','Dm','Bb','F','F']
    M={1:[(0,'A4',4)],2:[(0,'D5',2),(2,'C5',2)],3:[(0,'G4',4)],5:[(0,'C5',2),(2,'E5',2)],6:[(0,'D5',4)],7:[(0,'E5',2),(2,'C5',2)],8:[(0,'F5',3),(3,'E5',1)],9:[(0,'D5',4)],10:[(0,'C5',2),(2,'A4',2)],11:[(0,'G4',4)],12:[(0,'Bb4',2),(2,'D5',2)],13:[(0,'F5',4)],14:[(0,'F5',2),(2,'G5',2)],15:[(0,'E5',4)],16:[(0,'A5',3)],17:[(0,'F5',4)],18:[(0,'D5',2),(2,'Bb4',2)],19:[(0,'A4',4)]}
    P=Piste(len(G)*4*b+3)
    for m,g in enumerate(G):
        t=m*4*b; a=A[g]
        if m<len(G)-1:
            for i in range(1,5): P.pose(nappe(hz(a[i]),4*b+2.4),t,(.13,.12,.11,.08)[i-1],(-.6,.5,-.2,.6)[i-1],.8)
            P.pose(basse(hz(a[0]),4*b),t,.16,0,.2)
            for q,i in ((1,2),(3,4)): P.pose(piano(hz(a[i])*2,4),t+q*b+hum(.02),.07,.4,.9)
        for q,n,d in M.get(m,[]): P.pose(nappe(hz(n),d*b+1.6),t+q*b,.13,.1,.8); P.pose(piano(hz(n),4),t+q*b+hum(),.16,.1,.8)
    return P.finit(3.2)
for nom,f in (('matin',matin),('sentier',sentier),('veillee',veillee)):
    if len(sys.argv)>1 and nom not in sys.argv[1:]: continue
    x=f(); n=int(.05*SR); x[:n]*=np.linspace(0,1,n)[:,None]; q=int(2.2*SR); x[-q:]*=np.cos(np.linspace(0,np.pi/2,q))[:,None]**2
    x*=10**(-23/20)/np.sqrt((x**2).mean()); x=np.tanh(x*1.05)/1.05
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-q:a','6','-metadata','title='+{'matin':'Au matin','sentier':'Sur le sentier','veillee':'Veillée'}[nom],'-metadata','artist=Quiz biblique',nom+'.mp3'],input=x.astype('<f4').tobytes(),check=True)
    # mesures : durée, crête, énergie par tranche, part au-dessus de 6 kHz
    S=np.abs(np.fft.rfft(x.mean(1)))**2; fr=np.fft.rfftfreq(len(x),1/SR)
    print(nom,round(len(x)/SR,1),'s crête',round(np.abs(x).max(),2),'aigus',round(S[fr>6000].sum()/S.sum(),5),'graves<100',round(S[fr<100].sum()/S.sum(),3),os.path.getsize(nom+'.mp3')//1024,'Ko', [round(20*np.log10(np.sqrt((y**2).mean())+1e-9)) for y in np.array_split(x,10)])
