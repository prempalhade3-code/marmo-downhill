# Builds the film's soundtrack from the physics log of every recorded frame. Everything is synthesised here.
import json,os,wave,sys
import numpy as np
D=os.path.dirname(os.path.abspath(__file__));SR=48000;FPS=30;X=6 # dissolve length in frames
SH=['fall','start','wrap','needle','plunge','hero','end']
R=np.random.default_rng(7)
J={n:json.load(open(f'{D}/{n}.json')) for n in SH};off={};f=0
for i,n in enumerate(SH):
    if i>1:f-=X
    off[n]=f/FPS;f+=len(J[n]['log'])
NF=f;DUR=NF/FPS;N=int(DUR*SR)+SR;T=np.arange(N)/SR
print('duration',DUR,{k:round(v,2) for k,v in off.items()})
# ---- per-frame curves on the film's own time line
K={}
def cur(fn,smooth=.03):
    v=np.zeros(NF)
    for n in SH:
        a=round(off[n]*FPS);q=np.array([fn(l) for l in J[n]['log']],float)
        if a>0 and n!='start':
            w=np.linspace(0,1,X+2)[1:-1];v[a:a+X]=v[a:a+X]*(1-w)+q[:X]*w;v[a+X:a+len(q)]=q[X:]
        else:v[a:a+len(q)]=q
    y=np.interp(T,(np.arange(NF)+.5)/FPS,v);k=int(smooth*SR)
    if k>1:
        c=np.cumsum(np.r_[np.full(k,y[0]),y,np.full(k,y[-1])]);y=((c[2*k:]-c[:-2*k])/(2*k))[:N]
    return y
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

v=cur(lambda l:l['v']);cv=cur(lambda l:l['cv'],.05);air=cur(lambda l:l['air'] if l['mode']=='ride' else 1,.02);skid=cur(lambda l:l['skid']*(l['air']<.3)*(l['mode']=='ride'),.05)
br=cur(lambda l:l['br']*(l['v']>1),.06);th=cur(lambda l:l['th']);cad=cur(lambda l:l['cad']);wett=cur(lambda l:l['wet'],.05);dr=cur(lambda l:l['dr'][0],.08);pan=cur(lambda l:l['dr'][1],.08)
crash=cur(lambda l:l['mode']=='crash',.05);hi=cur(lambda l:max(0,l['ch']),.05)
near=1/(1+np.maximum(0,dr-5)/6)**1.6;ground=(1-np.clip(air*1.6,0,1))*(1-crash);tf=off['start'];s0=np.maximum(v,cv)
# the instant the wheels leave the edge
la=J['fall']['log'];EDGE=next(l['t'] for i,l in enumerate(la) if all(k['air']>.5 or k['mode']=='crash' for k in la[i:]));OUT=next((e[0] for e in J['fall']['ev'] if e[1]=='crash'),EDGE+.8);print('edge',EDGE,'off the bike',OUT)
infall=np.clip((T-EDGE)/.25,0,1)*np.clip((tf+.12-T)/.14,0,1)
PV=[dry.copy()]
def stem(n):
    d=dry-PV[0];PV[0]=dry.copy();print(f'{n:10s}',[int(20*np.log10(np.sqrt(np.mean(d[:,sec(a):sec(b)]**2))+1e-6)) for a,b in((0,1.6),(2,5.5),(6,9),(11.2,12.2),(14,17),(19,25),(33,40),(43,48),(52,57))])
# ================= air
g1=(s0/20)**2;fallk=np.clip((T-EDGE)/(tf-EDGE),0,1)
aerial=np.clip((T-tf)/.4,0,1)*np.clip((tf+5.6-T)/2.2,0,1)
buf=slow(9,lo=.45,hi=1)*slow(2.2,lo=.7,hi=1)
for side in(0,1):
    n=nz(N);lowr=norm(bp(n,35,190))*(.05*g1+infall*(.09+.21*fallk**1.4)*buf+.05*aerial*slow(.6))
    mid=norm(bp(n,220,900))*(.034*g1*slow(3,lo=.6,hi=1.1)+infall*(.06+.17*fallk**1.3)*buf+.035*aerial*slow(.5,lo=.3,hi=1))
    hs=norm(bp(n,1100,5200))*(.012*g1+infall*(.022+.085*fallk**1.5)*slow(6,lo=.5,hi=1))
    x=lowr+mid+hs;dry[side]+=x;wet[side]+=x*.03
bus['air']=np.sqrt(np.mean(x**2))
# whistling pressure past the ears in the fall
q=np.cumsum(2*np.pi*(430+520*fallk+40*slow(3,lo=-1))/SR);wh=bp(norm(bp(nz(N),0,14))*np.sin(q),200,3000)
bed('whistle',wh,np.roll(wh,200),infall*fallk*.035,.2)
stem('air')
# ================= tyres, chain, hub, brakes, water under the wheels
roll=norm(bp(nz(N),140,1400,1))*slow(38,lo=.35,hi=1.2)+.55*norm(bp(nz(N),1500,5200))*slow(70,lo=.1,hi=1.2)
gr=ground*near*np.clip(v/16,0,1.2)**1.1
dry+=st(roll*gr*.10,pan);wet+=st(roll*gr*.012,pan)
sk=norm(bp(nz(N),700,3600))*slow(120,lo=.1,hi=1.4)+.5*norm(bp(nz(N),180,600));dry+=st(sk*skid*ground*near*.05,pan)
gl=np.clip(T-0,0,1)*0+np.clip((EDGE-T)/.05,0,1);# the last grab of the tyres before the edge
dry+=st(sk*gl*np.clip((T-EDGE+.85)/.5,0,1)*.13,.1)
ph=np.cumsum(v/2.3*36/SR);hub=np.zeros(N);ix=np.flatnonzero(np.diff(np.floor(ph))>0);hub[ix]=R.uniform(.6,1,len(ix));c=np.zeros(N);k=sec(.006);tt=np.arange(k)/SR
hk=np.exp(-tt/.0011)*(np.sin(2*np.pi*3400*tt)+.6*np.sin(2*np.pi*5100*tt+1));hub=np.fft.irfft(np.fft.rfft(hub,2*N)*np.fft.rfft(hk,2*N),2*N)[:N]
coast=np.clip(1-th*4,0,1)*np.clip(v/3,0,1)*np.clip(1-br*1.5,.35,1)*(1-crash);dry+=st(hub*coast*near*.085,pan+.05);wet+=st(hub*coast*near*.006,pan)
spin=infall*np.clip(1-(T-EDGE)/2.4,0,1);dry+=st(hub*spin*.10*near**.6,.2)
ph=np.cumsum(cad/(2*np.pi)*32/SR);ch=np.zeros(N);ix=np.flatnonzero(np.diff(np.floor(ph))>0);ch[ix]=R.uniform(.4,1,len(ix));hk2=np.exp(-tt/.0016)*np.sin(2*np.pi*2300*tt)+.4*np.exp(-tt/.003)*np.sin(2*np.pi*900*tt)
ch=np.fft.irfft(np.fft.rfft(ch,2*N)*np.fft.rfft(hk2,2*N),2*N)[:N];ped=np.clip(th*3,0,1)*np.clip(cad/3,0,1)*(1-crash)*np.clip(1-air,0,1)
dry+=st(ch*ped*near*.09,pan);wet+=st(ch*ped*near*.01,pan)
bk=norm(bp(nz(N),2300,6400))*slow(45,lo=.4,hi=1);dry+=st(bk*np.clip(br-.12,0,.7)*near*ground*np.clip(v/6,0,1)*.03,pan)
sp=norm(bp(nz(N),500,6500,1))*slow(30,lo=.3,hi=1.3)+.7*norm(bp(nz(N),160,520))*slow(12,lo=.4,hi=1.2);dry+=st(sp*wett*near*np.clip(v/10,0,1)*.13,pan);wet+=st(sp*wett*near*.012,pan)
def drop():
    n=sec(.05);t=np.arange(n)/SR;f0=R.uniform(500,1900);return np.sin(2*np.pi*(f0*t+f0*R.uniform(2,9)*t*t))*env(n,.002,R.uniform(.006,.016))
t=0
while t<DUR:
    w=np.interp(t,T[::480],wett[::480]);t+=R.exponential(.012)
    if R.random()<w:put(t,drop(),R.uniform(.02,.09),R.uniform(-.6,.6),.08)
stem('bike')
# impacts: wheel on step, suspension, chain slap
def hit(big):
    n=sec(.16+.14*big);t=np.arange(n)/SR;f0=R.uniform(62,96)*(1-.15*big);y=np.sin(2*np.pi*(f0*t+f0*.05*np.exp(-t/.012)))*env(n,.0015,.028+.04*big)
    y+=.55*bp(nz(n),260,1500)*env(n,.0006,.011+.01*big)*3;y+=.2*bp(nz(n),2200,6500)*env(n,.0004,.0045)*3
    y+=.10*sum(np.sin(2*np.pi*f*t+R.uniform(0,6))for f in R.uniform(1700,4200,3))*env(n,.001,.014);y+=.22*np.sin(2*np.pi*R.uniform(170,240)*t)*env(n,.004,.022)
    return fade(y,.0005,.02)
P0=[hit(0) for _ in range(24)];P1=[hit(1) for _ in range(10)]
E=[]
for n in SH:
    a=off[n];d=len(J[n]['log'])/FPS
    for e in J[n]['ev']:
        if e[1] in('step','land','thud','stone') and e[0]<d:E.append((a+e[0],e[1],e[2],n))
E.sort();vals=np.array([e[2] for e in E if e[1] in('step','land')]);print('step values',np.percentile(vals,[5,25,50,75,95,100]).round(2));ref=np.percentile(vals,90)+1e-6
last=-1;i=0;cnt=0
while i<len(E):
    t0=E[i][0];j=i;m=0;big=0
    while j<len(E) and E[j][0]<t0+.048:m=max(m,E[j][2]/ref if E[j][1] in('step','land') else .8);big|=E[j][1]=='thud';j+=1
    nr=np.interp(t0,T[::480],near[::480]);pn=np.interp(t0,T[::480],pan[::480]);g=min(1.5,m)**2.4*R.uniform(.55,1.1)
    if g>.08 and t0<EDGE+.1 or t0>tf:
        put(t0+R.uniform(0,.006),P1[R.integers(10)] if big or m>1.25 else P0[R.integers(24)],.40*g*nr*(1.35 if big else 1),pn+R.uniform(-.12,.12),.07);cnt+=1
    i=j
print('impacts',cnt)
stem('impacts')
# ================= falling water by true distance and side
for nm,k in(('falls',3),):
    for r in range(k):
        d=cur(lambda l:l['falls'][r][0],.15);p=cur(lambda l:l['falls'][r][1],.2);g=np.minimum(1.4,(16/(d+8))**1.45)*.10;nr=np.clip(1.6-d/40,0,1)
        lo=norm(bp(nz(N),70,900,1));hh=norm(bp(nz(N),900,7500,1));lo2=norm(bp(nz(N),70,900,1));x=(lo+hh*nr*.75)*slow(5,lo=.8,hi=1.1)*g;s=st(x,p*.8);s+=.35*np.stack([lo2,-lo2])*g;dry+=s;wet+=s*.12
wa=norm(bp(nz(N),60,520,1));wb=norm(bp(nz(N),60,520,1));bed('valley water',wa,wb,.03*aerial+.006)
stem('water')
# ================= the jungle
BG=1.2
leaf=lambda:norm(bp(nz(N),1500,7000,1))*slow(1.1,lo=0,hi=1)**2*slow(7,lo=.5,hi=1);fo=np.clip(1-hi/60,0,1)*(1-infall*.6);A=np.clip((T-tf)/.8,0,1)*.75+.45
bed('leaves',leaf(),leaf(),.028*fo,.05)
def cic(f0,rate,w):
    a=bp(nz(N),f0-w,f0+w,4);return norm(a)*(.5+.5*np.sin(2*np.pi*rate*T+R.uniform(0,6)))**3*slow(.35,lo=.05,hi=1)
cl=1-.75*aerial-.6*infall
bed('cicadas',cic(4700,38,260)+.7*cic(6100,57,300),cic(4950,41,260)+.7*cic(5700,49,350),.0105*cl,.1)
def cricket(t0,p):
    f0=R.uniform(3900,5200);n=sec(.035);tt=np.arange(n)/SR;c=np.sin(2*np.pi*f0*tt)*np.sin(np.pi*tt/.035)**2
    for r in range(R.integers(3,8)):
        for q in range(3):put(t0+r*.31+q*.052,c,.011,p,.2)
for t in np.arange(tf+5,DUR,1.7):cricket(t+R.uniform(0,1),R.uniform(-.9,.9))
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
# --- constant life, three depths
t=tf+1.
while t<DUR-1:
    d=R.choice(3,p=[.22,.38,.4]);g=[.055,.026,.013][d];se=[.35,.9,1.9][d];x=bird(R.integers(5));quiet=1-.35*np.interp(t,T[::4800],aerial[::4800]);put(t,far(x,[9000,5000,2800][d]),g*quiet,U(-.95,.95),se);t+=R.exponential(.42)+.06
for t in np.arange(tf+7,DUR-1,3.1):put(t+U(0,1.5),frog(),.03,U(-.9,.9),.5)
for t in np.arange(tf+8,DUR-2,5.3):put(t+U(0,2),bamboo(),.05,U(-.8,.8),.5)
for t in(tf+7.6,tf+19.5,tf+31,tf+43.5):put(t,owl(),.022,U(-.7,.7),1.4)
for t in(tf+10.5,tf+24.8,tf+35.5):put(t,creak(),.10,U(-.7,.7),.5)
for n in SH[1:]:
    for e in J[n]['ev']:
        if e[1]=='wings' and e[0]>(5 if n=='start' else 0):put(off[n]+e[0],wings(R.integers(6,11),U(9,13)),.06,e[4] if len(e)>4 else U(-.7,.7),.25)
        if e[1]=='twig':put(off[n]+e[0],crack(0),.07,U(-.5,.5),.3)
stem('jungle')
# --- directed moments
W,Nd,Pl,He,En=(off[n] for n in SH[2:])
put(max(0,EDGE-.32),crack(1),.30,.35,.25);put(EDGE-.02,P1[0],.5,.2,.3);put(EDGE+.05,P1[1],.28,.3,.3) # last stone at the edge
for i in range(9):put(EDGE+.12+i*.09+U(0,.05),P0[R.integers(24)],.05*(1-i/11),U(-.1,.5),.8)  # stones going down after him
put(0.02,far(hoot(5,520),3000),.05,-.7,1.6);put(EDGE+.55,wings(12,12),.17,-.6,.5);put(EDGE+1.15,eagle(1.),.16,.55,1.3);put(EDGE+2.5,far(howl(1.5,96),1500),.10,-.5,1.6)
n=sec(tf-EDGE);t=np.arange(n)/SR;y=np.sin(2*np.pi*np.cumsum(np.interp(t,[0,tf-EDGE],[34,58]))/SR)*np.linspace(0,1,n)**2.2;put(EDGE,fade(y,.1,.015),.19,0,0) # pressure rising under the fall
# the canopy takes him exactly on the cut, and the valley answers
n=sec(1.6);t=np.arange(n)/SR;boom=np.sin(2*np.pi*(41*t+2.2*(1-np.exp(-t/.05))))*env(n,.003,.34)+.5*norm(bp(nz(n),60,420))*env(n,.002,.09)
put(tf-.30,crack(1),.34,.1,.4);put(tf-.17,crash_leaves(1.5),.17,-.1,.45);put(tf-.08,crack(1),.36,-.15,.4);put(tf-.015,fade(boom,.001,.3),.62,0,.5)
for i,dl in enumerate((.62,1.18,1.9)):put(tf+dl,far(boom,240),.11*.6**i,(-.7,.75,-.4)[i],1.2)
for i in range(7):put(tf+.35+i*.13+U(0,.08),wings(R.integers(7,13),U(9,13)),.055*U(.5,1),U(-.9,.9),.7)
for i in range(5):put(tf+.42+i*.23+U(0,.1),far(screech(),3200),.04,U(-.9,.9),1.5)
put(tf+1.25,howl(3.1,84),.13,-.55,1.5);put(tf+2.1,far(howl(2.7,97),1700),.085,.65,1.9);put(tf+2.7,far(thunder(7),500),.42,.2,.5);put(tf+3.4,eagle(1.15),.055,.5,1.8)
put(tf+4.7,far(hoot(9,430),3600),.07,-.6,1.5)
# at the gate: almost still, then the shoe finds the pedal
g0=off['start']+next(l['t'] for l in J['start']['log'] if l['v']>.15 and l['t']>3);n=sec(.05);t=np.arange(n)/SR;clip=(np.sin(2*np.pi*2700*t)+.7*np.sin(2*np.pi*1150*t))*env(n,.0004,.006)+bp(nz(n),1500,6000)*env(n,.0003,.003)
put(g0-.42,clip,.15,.05,.1);put(g0-.05,clip*.5,.1,-.05,.1);put(g0+.02,P0[3],.07,0,.1);print('sets off at',g0)
put(W-1.6,far(screech(),4000),.05,.5,.9)
put(W+1.75,crack(1),.13,-.6,.7);put(W+1.95,crash_leaves(1.4),.07,-.55,.5);put(W+2.1,screech(),.10,-.5,.6);put(W+2.55,screech(),.07,-.1,.7);put(W+5.6,far(howl(2.4,90),1500),.09,.6,1.6)
put(Nd+.5,far(hoot(8,470),4000),.06,.7,1.4);put(Nd+3.1,eagle(.9),.10,.75,1.0);put(Nd+5.4,far(thunder(6),420),.36,-.4,.4)
put(Pl+1.2,howl(2.6,80),.12,.7,1.2);put(Pl+4.3,crack(1),.20,.65,.8);put(Pl+4.42,crash_leaves(2.0),.12,.6,.6);put(Pl+4.65,wings(14,12),.13,.4,.4);put(Pl+5.0,wings(12,10),.09,-.4,.4);put(Pl+6.4,screech(),.09,-.7,.7);put(Pl+7.1,hoot(6,560),.07,-.5,.9)
put(He+.4,eagle(1.1),.045,-.5,1.7);put(He+6.2,far(hoot(9,400),3000),.07,-.7,1.5)
put(En+.6,far(thunder(8),330),.30,.5,.4);put(En+3.6,far(howl(3.2,82),1300),.095,-.6,1.8);put(En+5.4,eagle(1.2),.05,.4,2.0);put(En+6.4,owl(),.028,-.4,1.6)
# the finish: tyres stop, only water, insects and breath of the valley
la=cur(lambda l:0,.1);lk=np.clip((T-En-2)/2,0,1);bed('lake',norm(bp(nz(N),250,1100,1))*slow(.7,lo=.2,hi=1),norm(bp(nz(N),250,1100,1))*slow(.8,lo=.2,hi=1),.018*lk);bed('falls at the lake',norm(bp(nz(N),80,4200,1)),norm(bp(nz(N),80,4200,1)),.035*lk)
stem('directed')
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
mix=dry+rv*.55;mix=np.stack([bp(m,36,16500,3) for m in mix])[:,:int(DUR*SR)]
# gentle levelling then a look-ahead limiter
def boxm(x,k):c=np.cumsum(np.r_[np.zeros(1),np.pad(x,(k,k),mode='edge')]);return ((c[2*k+1:]-c[:-2*k-1])/(2*k+1))[:len(x)]
lev=np.sqrt(boxm(np.mean(mix**2,0),sec(.35)))+1e-5;tgt=.085*float(sys.argv[1]) if len(sys.argv)>1 else .085;mix*=(tgt/lev)**.16*.95
pre=mix.copy();drive=1.15;mix*=drive
def limit(x,c=.80):
    pk=np.max(np.abs(x),0);k=sec(.004);m=pk.copy()
    b=48;q=np.pad(pk,(0,-len(pk)%b)).reshape(-1,b).max(1);w=k//b+1;q=np.max([np.roll(q,s) for s in range(-w,w+1)],0);g=np.minimum(1,c/np.maximum(q,1e-6));
    r=np.empty_like(g);a=1.
    for i,z in enumerate(g):a=min(z,a+(1-a)*.012);r[i]=a
    r=np.convolve(np.pad(r,3,mode='edge'),np.ones(5)/5,'same')[3:-3];return x*np.interp(np.arange(len(pk)),(np.arange(len(r))+.5)*b,r),r
mix,gr_=limit(mix);print('peak',np.abs(mix).max(),'max limiting dB',20*np.log10(gr_.min()),'time limiting',np.mean(gr_<.9))
n=sec(.02);mix[:,-n:]*=np.linspace(1,0,n);mix[:,:64]*=np.linspace(0,1,64)
w=wave.open(f'{D}/sound.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(mix,-1,1).T*32767+R.uniform(-.5,.5,mix.T.shape)).astype('<i2').tobytes());w.close()
r=np.sqrt(boxm(np.mean(mix**2,0),sec(.25)))[::SR];print('level per second dB',(20*np.log10(r+1e-6)).round(0).astype(int).tolist())
