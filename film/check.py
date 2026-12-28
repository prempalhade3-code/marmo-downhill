import numpy as np,subprocess,json,math
V='film/marmo_gameplay_v2.mp4'
J=json.load(open('film/take.json'));L=J['log']
def ang(a,b):
    u=[a['lk'][i]-a['cam'][i] for i in range(3)];v=[b['lk'][i]-b['cam'][i] for i in range(3)];c=sum(x*y for x,y in zip(u,v))/math.hypot(*u)/math.hypot(*v);return math.degrees(math.acos(max(-1,min(1,c))))
print('largest turns',sorted([(round(ang(L[i-1],L[i]),2),L[i]['t']) for i in range(1,len(L))])[-5:])
print('events',[(round(e[0],2),e[1],round(e[2],2)) for e in J['ev'] if e[1] in('thud','hop','crash','scrape')],'end',L[-1]['s'],L[-1]['mode'])
p=subprocess.run(['ffmpeg','-loglevel','error','-i',V,'-vf','scale=96:54,format=gray','-f','rawvideo','-'],capture_output=True).stdout
f=np.frombuffer(p,np.uint8).reshape(-1,54,96).astype(float);d=np.abs(np.diff(f,axis=0)).mean((1,2))
r=[(round(float(d[i]/(np.median(d[max(0,i-6):i+7])+.5)),2),round(float(d[i]),1),round((i+1)/30,2)) for i in range(len(d))]
print('one-frame jumps',sorted(r)[-6:])
a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',V,'-f','f32le','-ac','2','-ar','48000','-'],capture_output=True).stdout,np.float32).reshape(-1,2);print('peak per channel',abs(a).max(0));a=a.mean(1)
def lv(t0,t1,lo,hi):
    x=a[int(t0*48000):int(t1*48000)];X=np.fft.rfft(x*np.hanning(len(x)));q=np.fft.rfftfreq(len(x),1/48000);return 10*np.log10((abs(X[(q>lo)&(q<hi)])**2).sum()/len(x)**2+1e-15)
for e in J['ev']:
    if e[1]=='thud' and e[2]>.4:
        t=e[0];s=np.arange(t-.15,t+.15,.005);E=np.array([lv(x,x+.02,40,400) for x in s]);k=np.argmax(np.diff(E));print('landing',round(t,3),'heard',round(s[k]+.02,3),'dB before/after',round(lv(t-.12,t-.02,40,400)),round(lv(t,t+.1,40,400)))
seg=[]
for l in L:
    if l['sl']>.3 and l['v']>2:
        t=l['t']
        if not seg or t-seg[-1][1]>.2:seg.append([t,t])
        seg[-1][1]=t
for s in seg:print('slide',s,'dB before/during/after',[round(lv(*w,700,3000)) for w in((s[0]-.6,s[0]-.15),(s[0]+.05,max(s[1],s[0]+.15)),(s[1]+.25,s[1]+.7))])
