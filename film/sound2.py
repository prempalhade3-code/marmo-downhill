# Soundtrack of the single take. The bicycle leads: every sound of it is driven by the recorded physics.
import json,os,wave,sys
import numpy as np
D=os.path.dirname(os.path.abspath(__file__));SR=48000;FPS=30;SRC=sys.argv[1] if len(sys.argv)>1 else 'take'
R=np.random.default_rng(11);J=json.load(open(f'{D}/{SRC}.json'));L=J['log'];EV=J['ev'];NF=len(L);DUR=NF/FPS;N=int(DUR*SR)+SR;T=np.arange(N)/SR
def smooth(y,s):
    k=int(s*SR)
    if k<2:return y
    c=np.cumsum(np.r_[np.full(k,y[0]),y,np.full(k,y[-1])]);return ((c[2*k:]-c[:-2*k])/(2*k))[:N]
def arr(a,s=.02):return smooth(np.interp(T,np.arange(NF)/FPS,np.asarray(a,float)),s)
def cur(fn,s=.02):return arr([fn(l) for l in L],s)
def bp(x,lo=0,hi=0,o=2):
    F=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/SR);g=np.ones(len(q))
    if lo:g*=1/np.sqrt(1+(lo/np.maximum(q,1e-3))**(2*o))
    if hi:g*=1/np.sqrt(1+(q/hi)**(2*o))
    return np.fft.irfft(F*g,len(x))
def nz(n):return R.standard_normal(n)
def norm(x):return x/(np.sqrt(np.mean(x*x))+1e-9)
def slow(hz,n=None,lo=0.,hi=1.):# wandering control signal lo..hi
    n=n or N;m=int(n/SR*hz*2)+4;p=R.uniform(0,1,m);t=np.linspace(0,m-1.001,n);i=t.astype(int);u=t-i;u=u*u*(3-2*u);return lo+(hi-lo)*(p[i]*(1-u)+p[i+1]*u)
dry=np.zeros((2,N));wet=np.zeros((2,N));bus={};BG=1.
def st(x,p):a=(np.clip(p,-1,1)+1)*np.pi/4;return np.stack([x*np.cos(a),x*np.sin(a)])*1.414
def bed(name,L,Rr,g,send=.0):
    s=np.stack([L,Rr])*g;s=s*BG;dry[:]+=s;wet[:]+=s*send;bus[name]=np.sqrt(np.mean(s**2))
def put(t,x,g=1,p=0,send=.2,name=None):
    i=int(t*SR)
    if i<0 or i>=N:return
    x=x[:N-i];s=st(x*g,p);dry[:,i:i+len(x)]+=s;wet[:,i:i+len(x)]+=s*send
def env(n,a,d):# attack/decay in seconds
    t=np.arange(n)/SR;return np.minimum(1,t/max(a,1e-4))*np.exp(-np.maximum(0,t-a)/d)
def sec(s):return int(s*SR)
def fade(x,a=.01,b=.02):
    x=x.copy();i,j=sec(a),sec(b);x[:i]*=np.linspace(0,1,i);x[-j:]*=np.linspace(1,0,j);return x


def at_(c,t):return float(np.interp(t,T[::240],c[::240]))
RP=next(i for i in range(1,NF) if L[i-1]['s']>500 and L[i]['s']<20)/FPS;RE=RP-1.35   # RP: he stands at the start again; RE: the lens lets go of the fall
CR=next(e[0] for e in EV if e[1]=='crash')
EDGE=max(L[i]['t'] for i in range(int(CR*FPS)) if L[i]['air']==0 or L[i]['fc']>.02)
GO=next(l['t'] for l in L if l['t']>RE+3 and l['v']>.12)
STOP=next(l['t'] for l in L if l['s']>1100 and l['v']<.6)
print('edge',EDGE,'crash',CR,'restart',RE,'go',GO,'stop',STOP,'len',DUR)
st0=st
v=cur(lambda l:l['v'] if l['mode']=='ride' else 0);pan=np.clip(cur(lambda l:l['dr'][1],.06)*1.1,-.7,.7);dr=cur(lambda l:l['dr'][0],.05);near=(5/np.maximum(dr,4))**.9
riding=cur(lambda l:l['mode']=='ride',.004)*(1-np.clip((T-EDGE)/.02,0,1)*np.clip((RP+.05-T)/.05,0,1))
air=cur(lambda l:l['air'],.004);inair=np.clip(cur(lambda l:l['air']>.07 and l['s']>5,.012),0,1);inair[(T>EDGE)&(T<RE)]=1;inair[(T>=RE)&(T<RP+.2)]=0;ground=1-inair
br=cur(lambda l:l['br']*(l['v']>.5));sl=cur(lambda l:l['sl'],.015);skid=cur(lambda l:l['skid']*(l['air']<.05));cad=cur(lambda l:l['cad']);th=cur(lambda l:l['th'],.04);wett=cur(lambda l:l['wet'],.04);hi=cur(lambda l:0,.05)
ro=cur(lambda l:abs(l['ro']),.03)
C=np.array([l['cam'] for l in L]);cs=np.r_[0,np.linalg.norm(np.diff(C,axis=0),axis=1)*FPS];cs[0]=cs[1];cv=arr(np.minimum(cs,42),.10)
infall=np.clip((T-EDGE)/.3,0,1)*np.clip((RE+1.0-T)/1.4,0,1);fk=np.clip((T-EDGE)/(RE-EDGE),0,1);aerial=np.clip((T-RE-.2)/1.2,0,1)*np.clip((GO-.6-T)/1.6,0,1)
def stem(n,_=[None]):
    a=_[0] if _[0] is not None else np.zeros_like(dry);d=dry-a;_[0]=dry.copy();pts=((0,1),(1.0,1.7),(4.5,6),(EDGE+.8,RE),(RE+1,GO-1),(GO+3,GO+7),(46,52),(66,71),(STOP-1.6,STOP),(STOP+.5,DUR))
    print(f'{n:9s}',[int(20*np.log10(np.sqrt(np.mean(d[:,sec(a):sec(b)]**2))+1e-6)) for a,b in pts])
# ================= AIR, from the true speed of the lens through it
q=np.clip(cv/20,0,1.9);gust=slow(1.6,lo=.75,hi=1.1)*slow(7,lo=.82,hi=1.05);buf=slow(11,lo=.35,hi=1.1)
for side in(0,1):
    n=nz(N);x=norm(bp(n,60,260))*q**2*.030+norm(bp(n,300,1100))*q**2*.026*slow(2.6,lo=.7,hi=1.15)+norm(bp(n,1300,5200))*q**2.4*.0125
    x*=gust*(1-.45*aerial)*(1-.55*infall)
    x+=infall*(norm(bp(n,45,210))*(.05+.17*fk**1.3)*buf+norm(bp(n,240,950))*(.05+.155*fk**1.2)*slow(9,lo=.55,hi=1.1)+norm(bp(n,1200,5600))*(.02+.075*fk**1.4))
    x+=inair*(1-infall)*(norm(bp(n,350,1700))*.05+norm(bp(n,2000,6000))*.014)      # the hush and rush while the wheels are off the stone
    dry[side]+=x;wet[side]+=x*.02
clo=norm(bp(nz(N),500,3200))*np.clip(np.sin(2*np.pi*np.cumsum(13+6*slow(3,lo=-1))/SR),0,1)**2;dry+=st(clo*(infall*fk*.075+np.clip(cv/20-.7,0,1)*(1-infall)*(1-aerial)*.012),0)   # jersey flapping
stem('air')
# ================= TYRES: each wheel strikes each step at its own instant
def grain(front):
    n=sec(.055);t=np.arange(n)/SR;f=R.uniform(95,135) if front else R.uniform(72,100)
    y=np.sin(2*np.pi*f*t*(1-.8*t))*env(n,.0012,.013)+bp(nz(n),350,1500)*env(n,.0005,.0065)*3.2+bp(nz(n),1800,5200)*env(n,.0003,.0022)*1.5
    return fade(y,.0003,.01)
GF=[grain(1) for _ in range(40)];GR=[grain(0) for _ in range(40)]
def slap():
    n=sec(.05);t=np.arange(n)/SR;y=sum(np.sin(2*np.pi*f*t+R.uniform(0,6))*np.exp(-t/R.uniform(.003,.009)) for f in R.uniform(1900,5600,5))*.3+bp(nz(n),2500,7500)*env(n,.0002,.003)*1.6;return fade(y,.0002,.01)
SL=[slap() for _ in range(24)]
W=[e for e in EV if e[1]=='step' and (e[0]<EDGE+.03 or e[0]>RP+.3)];last=0;m=0
for i,e in enumerate(W):
    t=e[0];sp=at_(v,t);
    if sp<.4:continue
    k=(.30+.70*min(1,sp/19))*R.uniform(.6,1.15);m^=1
    # the first strike after some smooth stone is always the hardest
    k*=1+.5*min(1,(t-last)/.12);last=t;g=.128*k*at_(near,t);put(t,(GF if m else GR)[R.integers(40)],g,at_(pan,t)+(.05 if m else -.05),.05)
    if R.random()<.20*min(1,sp/14):put(t+R.uniform(.004,.016),SL[R.integers(24)],.085*k*at_(near,t),at_(pan,t),.05)
hum=norm(bp(nz(N),170,900,1))*slow(30,lo=.5,hi=1.1)+.5*norm(bp(nz(N),1200,4200))*slow(55,lo=.2,hi=1.1)
dry+=st(hum*ground*riding*near*np.clip(v/18,0,1.2)**1.2*.040,pan)
stem('tyres')
# ================= DRIVETRAIN: chain under power, freewheel when he stops pedalling
def train(rate,kern,j=.25):
    ph=np.cumsum(rate)/SR;ix=np.flatnonzero(np.diff(np.floor(ph))>0);per=np.r_[np.diff(ix),9999] if len(ix) else np.zeros(0);ix=np.clip(ix+R.normal(0,1,len(ix))*np.minimum(per,SR*.05)*.17,0,N-1).astype(int);x=np.zeros(2*N);np.add.at(x,ix,R.uniform(1-j,1,len(ix))*np.sign(R.uniform(-.35,1,len(ix))));return np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(kern,2*N),2*N)[:N]
k=np.arange(sec(.012))/SR;tick=np.exp(-k/.0009)*(np.sin(2*np.pi*3150*k)+.8*np.sin(2*np.pi*4700*k+.6)+.45*np.sin(2*np.pi*6900*k+1.1))+.12*np.exp(-k/.0016)*np.sin(2*np.pi*1650*k)+.5*np.exp(-k/.0003)
pedal=np.clip((cad-1)/3,0,1)*np.clip(th*4,0,1);coast=smooth((1-pedal)*(v>1.2),.02)*riding;coast=np.maximum(coast,inair*riding*.9);wheel=v.copy()
fs=np.clip(1-(T-EDGE)/3.0,0,1)*((T>=EDGE)&(T<RE));wheel=np.where(fs>0,19*fs**.5,wheel);coast=np.maximum(coast,fs)
tk=[train(wheel/2.29*18*w,q_,.55) for w,q_ in((1.,tick),(.5,np.interp(np.arange(len(tick))*.86,np.arange(len(tick)),tick)))];hub=tk[0]+.8*tk[1]+.05*norm(bp(nz(N),2600,8000))*slow(140,lo=0,hi=1.2);dry+=st(hub*coast*np.maximum(near,.25)*(1-.35*np.clip(br*1.3,0,1))*.30,pan+.04);wet+=st(hub*coast*near*.010,pan)
k=np.arange(sec(.014))/SR;link=np.exp(-k/.0014)*np.sin(2*np.pi*2100*k)+.6*np.exp(-k/.0035)*np.sin(2*np.pi*820*k)+.5*np.exp(-k/.0007)*np.sin(2*np.pi*5200*k)
crank=np.cumsum(cad)/SR;stroke=.55+.45*np.abs(np.sin(crank))**1.5
ch=train(cad/(2*np.pi)*34,link,.5);whir=norm(bp(nz(N),1500,4800))*.10;dry+=st((ch*.26+whir*.36)*stroke*pedal*riding*near,pan+.03);wet+=st(ch*pedal*near*.006,pan)
stem('chain')
# ================= BRAKES: pad rub, disc squeal, and the tyre letting go on the stone
bk=np.clip((br-.10)/.6,0,1)*np.clip(v/2.0,0,1)*riding*ground;rot=np.cumsum(v)/SR/2.29*2*np.pi
rub=norm(bp(nz(N),1700,6200))*(.72+.28*np.sin(rot*2))*slow(60,lo=.6,hi=1.05);dry+=st(rub*bk*near*.075,pan)
sq=smooth(np.clip((np.maximum(br,sl*.8)-.30)/.4,0,1)*np.clip((v-.7)/1.4,0,1),.03)*riding*ground
f0=(780+17*np.minimum(v,20))*(1+.012*np.sin(rot)+.022*slow(7,lo=-1)+.012*slow(31,lo=-1));p=2*np.pi*np.cumsum(f0)/SR
squeal=(np.sin(p+.5*np.sin(p))+.55*np.sin(2*p+1)+.34*np.sin(3.01*p)+.16*np.sin(4.98*p))*slow(24,lo=.45,hi=1.1)*(.8+.2*np.sin(rot*2))
dry+=st(squeal*sq*near*.075,pan);wet+=st(squeal*sq*near*.022,pan)
sk=smooth(np.clip(np.maximum(sl,0)*1.2,0,1)*np.clip(v/3,0,1),.02)*riding*ground;loose=skid*np.clip(ro/.5,0,1)*np.clip(v/12,0,1)*ground*riding*.16;final=((T>STOP-.05)&(T<STOP+.05)).astype(float)
f1=(330+13*np.minimum(v,20))*(1+.05*slow(26,lo=-1));p1=np.cumsum(f1)/SR;saw=bp(2*(p1%1)-1,420,3000,1)
scr=norm(bp(nz(N),650,3000))*slow(75,lo=.2,hi=1.4)*.85+norm(saw)*slow(33,lo=.15,hi=1.1)*.55+norm(bp(nz(N),160,480))*slow(28,lo=.4,hi=1.1)*.5
dry+=st(scr*(sk*.150+loose*.10)*near,pan);wet+=st(scr*sk*near*.03,pan)
stem('brakes')
# ================= SUSPENSION and the big hits
fc=np.array([(l['fc'],l['rc'],l['air']) for l in L]);dv=np.r_[0,np.abs(np.diff(fc[:,0]))+np.abs(np.diff(fc[:,1]))]*FPS;su=arr(np.clip(dv/2.2,0,1.3),.012)*riding
dry+=st((norm(bp(nz(N),700,2600))*.8+norm(bp(nz(N),110,320))*.7)*su**1.3*near*.040,pan)
def land(a):
    n=sec(.5);t=np.arange(n)/SR;y=1.25*np.sin(2*np.pi*(58*t+1.5*(1-np.exp(-t/.018))))*env(n,.002,.075)+.75*np.sin(2*np.pi*142*t)*env(n,.002,.035)+norm(bp(nz(n),260,1900))*env(n,.0008,.020)*1.0
    g=sec(.012);y[g:]+=norm(bp(nz(n-g),900,3400))*env(n-g,.02,.055)*.33     # damper oil
    for q in(.006,.031,.058,.094):x=SL[R.integers(24)];i=sec(q);y[i:i+len(x)]+=x*.55*np.exp(-q/.06)
    return fade(y,.0005,.05)*a
for e in EV:
    t=e[0]
    if EDGE<t<RP+.5:continue
    p_=at_(pan,t)
    if e[1]=='thud':put(t,land(1),.46*min(1,e[2])**.8,p_,.16);put(t+.001,scr[sec(t):sec(t)+sec(.13)]*np.exp(-np.arange(sec(.13))/SR/.04),.12*e[2],p_,.1)
    if e[1]=='hop':
        n=sec(.2);tt=np.arange(n)/SR;put(t-.10,fade(norm(bp(nz(n),500,2200))*np.interp(tt,[0,.09,.11,.2],[0,.5,1,0]),.01,.05),.10,p_,.1);put(t,land(.5),.38,p_,.1)
    if e[1]=='stone':put(t,GF[R.integers(40)],.30*(.4+e[2]),p_,.12);put(t+.006,SL[R.integers(24)],.10,p_,.1);[put(t+.03+R.uniform(0,.3),SL[R.integers(24)],.018,p_+R.uniform(-.4,.4),.2) for _ in range(4)]
    if e[1]=='scrape':n=sec(.28);put(t,fade(norm(bp(nz(n),900,4200))*slow(90,n,.1,1.3)*env(n,.004,.09),.002,.05),.22,.4,.2);put(t,land(.6),.3,.4,.2)
stem('hits')
# ================= WATER under the tyres and beside the route
sp=(norm(bp(nz(N),600,7000,1))*slow(26,lo=.35,hi=1.25)+.6*norm(bp(nz(N),160,520))*slow(12,lo=.4,hi=1.2))*wett*near*riding*np.clip(v/11,0,1.2);dry+=st(sp*.105,pan);wet+=st(sp*.008,pan)
def drop():
    n=sec(.05);t=np.arange(n)/SR;f=R.uniform(500,1900);return np.sin(2*np.pi*(f*t+f*R.uniform(2,9)*t*t))*env(n,.002,R.uniform(.006,.016))
t=GO
while t<DUR:
    t+=R.exponential(.011)
    if t<DUR and R.random()<at_(wett,t):put(t,drop(),R.uniform(.02,.08),R.uniform(-.6,.6),.06)
for r in range(3):
    d=cur(lambda l:l['falls'][r][0],.15);p=cur(lambda l:l['falls'][r][1],.25);g=np.minimum(1.2,(14/(d+8))**1.5)*.075;nr=np.clip(1.6-d/40,0,1)
    x=(norm(bp(nz(N),80,900,1))+norm(bp(nz(N),900,7500,1))*nr*.7)*slow(5,lo=.8,hi=1.1)*g;s_=st(x,p*.8);dry+=s_;wet+=s_*.12
stem('water')
# ================= THE JUNGLE, behind the bike
BG=.62;tf=RE
quiet=1-.55*infall;open_=aerial+np.clip((T-STOP)/1.5,0,1)
leaf=lambda:norm(bp(nz(N),1500,7000,1))*slow(1.1,lo=0,hi=1)**2*slow(7,lo=.5,hi=1)
bed('leaves',leaf(),leaf(),.026*quiet,.05)
def cic(f0,rate,w):
    a=bp(nz(N),f0-w,f0+w,4);return norm(a)*(.5+.5*np.sin(2*np.pi*rate*T+R.uniform(0,6)))**3*slow(.35,lo=.05,hi=1)

bed('cicadas',cic(4700,38,260)+.7*cic(6100,57,300),cic(4950,41,260)+.7*cic(5700,49,350),.0125*quiet*(1-.5*aerial)*(1+.8*np.clip((T-STOP)/1.5,0,1)),.1)
wa=norm(bp(nz(N),60,520,1));wb=norm(bp(nz(N),60,520,1));bed('valley',wa,wb,.045*aerial+.03*np.clip((T-STOP)/1.5,0,1))
def cricket(t0,p):
    f0=R.uniform(3900,5200);n=sec(.035);tt=np.arange(n)/SR;c=np.sin(2*np.pi*f0*tt)*np.sin(np.pi*tt/.035)**2
    for r in range(R.integers(3,8)):
        for q in range(3):put(t0+r*.31+q*.052,c,.011,p,.2)
def tone(dur,fr,a=.02,d=.05,h=(1,),br_=0.):
    n=sec(dur);t=np.linspace(0,1,n);w=2*np.pi*np.cumsum(np.interp(t,np.linspace(0,1,len(fr)),fr))/SR;y=sum(g*np.sin((k+1)*w+k) for k,g in enumerate(h))
    if br_:y=y*(1-br_)+br_*y*norm(bp(nz(n),0,900))
    return fade(y,min(a,dur*.4),min(d,dur*.5))
def seq(parts):
    n=max(sec(t)+len(x) for t,x in parts);y=np.zeros(n)
    for t,x in parts:y[sec(t):sec(t)+len(x)]+=x
    return y
U=R.uniform
def bird(k):
    if k==0:b=U(2600,3600);return seq([(i*.11,tone(.075,[b*1.25,b*.85,b],h=(1,.15))) for i in range(R.integers(4,9))])
    if k==1:b=U(1700,2300);return seq([(0,tone(.32,[b,b*1.12,b],h=(1,.1))),(.38,tone(.5,[b*1.35,b*1.3,b*.9],h=(1,.1)))])
    if k==2:b=U(3300,4300);return seq([(i*.055,tone(.04,[b*.8,b*1.2],a=.006,d=.02)*(.5+.05*i)) for i in range(R.integers(9,16))])
    if k==3:b=U(1100,1500);return seq([(i*.19,tone(.13,[b*(1+.05*i),b*(1.25+.05*i)],h=(1,.35,.12))) for i in range(R.integers(4,7))])
    b=U(2000,2600);n=.7;t=np.linspace(0,1,40);return tone(n,b*(1+.12*np.sin(2*np.pi*9*t))*(1-.2*t),h=(1,.2))
def owl():b=U(330,390);return seq([(0,tone(.28,[b,b*1.05,b],.05,.1,(1,.12))),(.5,tone(.2,[b,b],.05,.08,(1,.12))),(.78,tone(.75,[b*1.02,b*1.06,b*.93],.07,.3,(1,.12)))])
def eagle(L=1.):
    y=seq([(0,tone(.62*L,[2100,3350,3150,2500],.02,.18,(1,.45,.25,.1),.35)),(.72*L,tone(.4*L,[2900,3100,2300],.02,.15,(1,.45,.25),.4)),(1.18*L,tone(.34*L,[2700,2900,2150],.02,.14,(1,.4,.2),.4))]);return y*.7
def hoot(n0,b0,up=1.):# gibbon / langur calls that climb
    pr=[];t=0
    for i in range(n0):
        b=b0*(1+.085*i*up);d=.26-.012*i;pr.append((t,tone(d,[b*.75,b*1.25,b*.95],.03,.09,(1,.5,.22,.1),.12)));t+=d+max(.05,.17-.015*i)
    return seq(pr)*.6
def screech():return seq([(i*.13+U(0,.03),tone(U(.08,.16),[U(900,1300),U(1700,2300),U(1000,1400)],.008,.04,(1,.8,.6,.4,.25),.5)) for i in range(R.integers(4,8))])*.4
def howl(d=2.6,b=88):# howler roar: rough source through a throat
    n=sec(d);t=np.linspace(0,1,n);fr=b*(1+.35*np.sin(np.pi*t)**1.2+.05*np.interp(t,np.linspace(0,1,60),R.uniform(-1,1,60)));w=2*np.pi*np.cumsum(fr)/SR
    s=2*((w/(2*np.pi))%1)-1;s*=1+.8*np.interp(t,np.linspace(0,1,int(d*46)),R.uniform(-1,1,int(d*46)));s+=.9*nz(n)*.5
    y=bp(s,260,520,3)*1.3+bp(s,640,1050,3)*1.0+bp(s,90,220,3)*.8+.18*bp(s,1900,2900,3);return norm(y)*np.sin(np.pi*np.clip(t,0,1))**.6*.45
def thunder(d=6.):
    n=sec(d);t=np.arange(n)/SR;e=np.zeros(n)
    for _ in range(9):
        a=U(0,d*.5);e+=np.where(t>a,np.minimum(1,(t-a)/.09)*np.exp(-np.maximum(0,t-a)/U(.5,1.4)),0)*U(.3,1)
    return fade(norm(bp(nz(n),28,120,2)+.4*bp(nz(n),100,340,2))*e*.075,.05,1)
def crack(big=1):
    n=sec(.7+.5*big);t=np.arange(n)/SR;y=np.zeros(n)
    for i in range(R.integers(4,7)+4*big):
        a=0 if i==0 else R.exponential(.07);k=sec(a);m=n-k;y[k:]+=(bp(nz(m),500,6500,1)*env(m,.0004,U(.004,.02))*2.4+np.sin(2*np.pi*U(140,420)*t[:m])*env(m,.001,U(.015,.05)))*(1 if i==0 else U(.2,.7))
    return fade(y,.0004,.1)*.6
def crash_leaves(d=1.3):n=sec(d);t=np.arange(n)/SR;y=norm(bp(nz(n),700,6500,1))*np.interp(t,np.linspace(0,d,int(d*42)),R.uniform(0,1,int(d*42))**2)*np.exp(-t/(d*.38));return fade(y,.006,.2)*.8
def creak(d=1.3):
    n=sec(d);t=np.linspace(0,1,n);w=np.cumsum(np.interp(t,[0,.4,1],[26,58,34])*(1+.15*np.interp(t,np.linspace(0,1,30),R.uniform(-1,1,30))))/SR;y=np.zeros(n);y[np.flatnonzero(np.diff(np.floor(w))>0)]=1
    return norm(bp(y,380,560,3)+.7*bp(y,900,1250,3)+.3*bp(y,2100,2600,3))*np.sin(np.pi*t)*.3
def wings(k=9,rate=11.):
    n=sec(k/rate+.1);t=np.arange(n)/SR;return fade(norm(bp(nz(n),240,2600,1))*np.clip(np.sin(2*np.pi*rate*t),0,1)**2*np.exp(-t*1.6),.01,.05)*.5
def bamboo():
    y=[]
    for i in range(R.integers(2,5)):
        n=sec(.22);t=np.arange(n)/SR;b=U(330,620);y.append((i*U(.12,.3),(np.sin(2*np.pi*b*t)+.5*np.sin(2*np.pi*b*2.7*t)+.2*np.sin(2*np.pi*b*5.1*t))*env(n,.001,.035)*U(.5,1)))
    return seq(y)*.6
def frog():b=U(210,300);return seq([(i*.24,fade(np.sign(np.sin(2*np.pi*b*np.arange(sec(.11))/SR))*np.sin(2*np.pi*31*np.arange(sec(.11))/SR)**2,.01,.03)) for i in range(3)])*.25
far=lambda x,hi_=2200:bp(x,0,hi_,1)

for t in np.arange(RE+5,DUR,2.1):cricket(t+R.uniform(0,1),R.uniform(-.9,.9))
t=.6
while t<DUR-.8:
    if EDGE<t<RE+.8:t=RE+.8
    d=R.choice(3,p=[.2,.38,.42]);g=[.050,.026,.014][d];se=[.35,.9,1.9][d];put(t,far(bird(R.integers(5)),[9000,5000,2800][d]),g,U(-.95,.95),se);t+=R.exponential(.62)+.1
for e in EV:
    if e[1]=='wings' and not EDGE<e[0]<GO:put(e[0],wings(R.integers(6,11),U(9,13)),.045,e[4] if len(e)>4 else U(-.7,.7),.25)
    if e[1]=='twig':put(e[0],crack(0),.12,at_(pan,e[0]),.2)
# the fall
put(EDGE-.06,crack(1),.24,.45,.25);put(EDGE,land(.8),.42,.2,.25)
for i in range(10):put(EDGE+.1+i*.085+U(0,.05),GF[R.integers(40)],.10*(1-i/12),U(-.1,.6),.7)
put(EDGE+.5,wings(12,12),.12,-.6,.5);put(EDGE+1.2,eagle(1.),.14,.55,1.3)
n=sec(RE+.4-EDGE);tt=np.arange(n)/SR;put(EDGE,fade(np.sin(2*np.pi*np.cumsum(np.interp(tt,[0,tt[-1]],[36,60]))/SR)*np.sin(np.pi*np.clip(tt/tt[-1],0,1)**2.6),.1,.05),.17,0,0)
# he is still some eighty metres above the trees when the lens lets go: the forest takes him two seconds later, far below
H=RE+1.75;n=sec(1.6);tt=np.arange(n)/SR;boom=np.sin(2*np.pi*(43*tt+2.*(1-np.exp(-tt/.05))))*env(n,.004,.30)+.5*norm(bp(nz(n),60,420))*env(n,.002,.09)
put(H-.22,far(crack(1),3200),.24,-.1,1.0);put(H-.08,far(crash_leaves(1.4),3000),.13,-.1,1.0);put(H,fade(far(boom,300),.001,.3),.34,0,1.0)
for i,dl in enumerate((.7,1.35)):put(H+dl,far(boom,240),.09*.6**i,(-.7,.75)[i],1.4)
for i in range(7):put(H+.3+i*.12+U(0,.08),wings(R.integers(7,13),U(9,13)),.05*U(.5,1),U(-.9,.9),.7)
for i in range(4):put(H+.4+i*.25+U(0,.1),far(screech(),3200),.045,U(-.9,.9),1.5)
put(H+.9,howl(2.8,84),.085,-.55,1.6);put(H+1.6,far(howl(2.4,97),1700),.055,.65,1.9);put(H+1.9,eagle(1.1),.05,.5,1.8)
# setting off: shoe into the pedal, brake released, first push
n=sec(.06);tt=np.arange(n)/SR;clip=fade((np.sin(2*np.pi*2650*tt)+.8*np.sin(2*np.pi*1120*tt))*env(n,.0004,.007)+bp(nz(n),1500,6000)*env(n,.0003,.004)*2,.0002,.01)
put(GO-.34,clip,.20,.05,.15);put(GO-.05,clip*.6,.12,-.05,.15);put(GO+.02,GF[3],.14,0,.1)
def when(s):return next((l['t'] for l in L if l['t']>GO and l['s']>=s),DUR+9)
put(when(150),far(screech(),4200),.05,.6,.9);put(when(143)+.4,far(hoot(6,520),3600),.05,-.6,1.2)
put(when(300),screech(),.07,.55,.7);put(when(312)+.2,hoot(6,540),.055,.5,.9)
put(when(345),crack(1),.12,.7,.8);put(when(347)+.05,crash_leaves(1.6),.07,.65,.6)
put(when(470),far(howl(2.6,82),1500),.075,-.7,1.6);put(when(660),eagle(1.),.075,.6,1.2);put(when(735),far(hoot(8,450),3200),.05,.7,1.5)
put(when(850),far(thunder(6),420),.30,-.4,.4);put(when(935),far(howl(2.3,92),1300),.05,.7,1.8);put(when(1010),eagle(.9),.055,-.5,1.5)
# the bike ticks to a halt, and the valley is all that is left
for i,q in enumerate((.10,.24,.45,.75)):put(STOP+q,SL[i],.05,at_(pan,STOP),.2)
put(STOP+.55,land(.35),.13,at_(pan,STOP),.1);put(STOP+.9,far(howl(2.6,84),1400),.075,-.6,1.8);put(STOP+1.7,eagle(1.1),.06,.5,2.0)
stem('jungle')
# ================= space and master
def ir(d,lo,hi_,pre):
    n=sec(d);t=np.arange(n)/SR;out=[]
    for _ in range(2):
        x=bp(nz(n),lo,hi_,1)*np.exp(-t*6.9/d)
        for e in range(5):k=sec(U(.05,.5));x[k:k+240]+=U(-1,1,240)*2.*np.exp(-k/SR*3)
        x[:sec(pre)]=0;out.append(x/np.sqrt(np.sum(x*x)))
    return out
h=ir(2.9,180,3800,.028);M=2*N
rv=np.stack([np.fft.irfft(np.fft.rfft(wet[c],M)*np.fft.rfft(h[c],M),M)[:N] for c in(0,1)])
mix=dry+rv*.42;mix=np.stack([bp(m,36,16500,3) for m in mix])[:,:int(DUR*SR)]
# gentle levelling then a look-ahead limiter
def boxm(x,k):c=np.cumsum(np.r_[np.zeros(1),np.pad(x,(k,k),mode='edge')]);return ((c[2*k+1:]-c[:-2*k-1])/(2*k+1))[:len(x)]
lev=np.sqrt(boxm(np.mean(mix**2,0),sec(.35)))+1e-5;mix*=(.085/lev)**.12*.95
pre=mix.copy();drive=1.4;mix*=drive
def limit(x,c=.80):
    pk=np.max(np.abs(x),0);k=sec(.004);m=pk.copy()
    b=48;q=np.pad(pk,(0,-len(pk)%b)).reshape(-1,b).max(1);w=k//b+1;q=np.max([np.roll(q,s) for s in range(-w,w+1)],0);g=np.minimum(1,c/np.maximum(q,1e-6));
    r=np.empty_like(g);a=1.
    for i,z in enumerate(g):a=min(z,a+(1-a)*.012);r[i]=a
    r=np.convolve(np.pad(r,3,mode='edge'),np.ones(5)/5,'same')[3:-3];return x*np.interp(np.arange(len(pk)),(np.arange(len(r))+.5)*b,r),r
mix,gr_=limit(mix);print('peak',np.abs(mix).max(),'max limiting dB',20*np.log10(gr_.min()),'time limiting',np.mean(gr_<.9))
n=sec(.02);mix[:,-n:]*=np.linspace(1,0,n);mix[:,:64]*=np.linspace(0,1,64)
w=wave.open(f'{D}/sound2.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(mix,-1,1).T*32767+R.uniform(-.5,.5,mix.T.shape)).astype('<i2').tobytes());w.close()
r=np.sqrt(boxm(np.mean(mix**2,0),sec(.25)))[::SR];print('level per second dB',(20*np.log10(r+1e-6)).round(0).astype(int).tolist())
