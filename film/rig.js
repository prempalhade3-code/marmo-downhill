// recording rig: steps the real game by exact time and films it with its own renderer. The game's files are not changed.
import {R,pointAt,at} from '/src/route.js';import {hAt,T,inPillar} from '/src/terrain.js';
const M=window.MARMO,THREE=M.THREE,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),U='http://127.0.0.1:8742/';
const F=window.F={M,THREE,V,R,pointAt,at,hAt,T,inPillar,time:0,sp:0,W:1920,H:1080};
document.querySelectorAll('.v,#mute').forEach(e=>e.style.display='none');M.manual=true;
F.size=(w,h,q=1)=>{F.W=w;F.H=h;for(const[k,v]of[['innerWidth',w],['innerHeight',h]])Object.defineProperty(window,k,{value:v,configurable:true,writable:true});M.setQ(q)};
const pr=M.post.render.bind(M.post);M.post.render=(s,c,sp,t)=>pr(s,c,F.spO??sp,F.time);
const c2=document.createElement('canvas'),g2=()=>{if(c2.width!==F.W||c2.height!==F.H){c2.width=F.W;c2.height=F.H}return F.g||=c2.getContext('2d',{willReadFrequently:true})};
const post=(p,b)=>fetch(U+p,{method:'POST',body:b});F.post=post;
F.snap=async(name,w=640)=>{const c=document.createElement('canvas');c.width=w;c.height=w*F.H/F.W;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(M.r.domElement,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));await post('save?n='+name,b)};
const NO={pedal:0,brake:1,steer:0,tuck:0,hop:false};F.NO=NO;
F.put=(s,v=0,l=0,n=6)=>{const b=M.b;b.wasAir=0;b.vyAir=0;M.ride();b.reset(s);const p=pointAt(s,l);b.x=p[0];b.z=p[2];if(v){const sl=at(R.sl,s);b.vx=Math.cos(b.yaw)*v;b.vz=Math.sin(b.yaw)*v;b.vy=-sl*v}M.noSwoop();for(let i=0;i<n;i++)M.frame(1/60,v?M.autopilot():NO,false)};
F.look=(p,l,f)=>{M.at([p.x,p.y,p.z],[l.x,l.y,l.z],f)};
F.pp=(s,l,u)=>{const p=pointAt(s,l);return V(p[0],p[1]+u,p[2])};
// ---- director. A shot is {n:name, d:seconds, init(), inp(t,b), cam(t,c)}; cam fills c.p, c.l, c.f and may set c.k (stiffness), c.roll, c.snap
import {U as GU} from '/src/gfx.js';F.U=GU;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},s5=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*t*(t*(t*6-15)+10)};Object.assign(F,{clamp,lerp,ss,s5});
const gl=M.r.getContext();const J=[[1,-3],[-1,3],[5,1],[-3,-5],[-5,5],[-7,-1],[3,7],[7,-7]].map(a=>a.map(x=>x/16));
let ev=[];M.snd.event=(t,v)=>ev.push([F.now,t,+v.toFixed(3)]);M.snd.finale=()=>ev.push([F.now,'finale',1]);let W0=null;M.snd.frame=(dt,b,W)=>{W0=W;for(const[t,v,e]of W.life)ev.push([F.now,t,v,+e.d.toFixed(1),+e.pan.toFixed(2)])};
const ear=q=>{const p=V(q.x,q.y,q.z),d=p.distanceTo(M.cam.position);p.applyMatrix4(M.cam.matrixWorldInverse);return[+d.toFixed(1),+(p.x/(d+1)).toFixed(2)]};
const E2=new THREE.Vector3();
F.shoot=async(sh,mode='prev',{fps=3,w=480,from=0}={})=>{const N=Math.round(sh.d*30),c={p:V(),l:V(),f:58,k:0,roll:0},s={p:V(),l:V(),f:58,r:0};let first=true;ev=[];F.now=0;F.stop=0;const log=[];
 const real=mode==='rec';if(real)F.size(1920,1080,1);else F.size(1280,720,1);const Wd=gl.drawingBufferWidth,Hd=gl.drawingBufferHeight;if(real){if(Wd!==1920||Hd!==1080)throw'size '+Wd+'x'+Hd;await post('open?n='+sh.n+'&s=1920x1080',new Uint8Array(0))}
 const px=real?new Uint8Array(Wd*Hd*4):0,sum=real?new Uint16Array(Wd*Hd*4):0;let pend=null;const h=1/480,ex=Math.round(30/fps);
 await sh.init();ev=[];for(let i=0;i<N&&!F.stop;i++){if(real)sum.fill(0);let drawn=0;
  for(let k=0;k<16;k++){const t=i/30+k*h;F.now=t;F.time=1+t*.7;const inp=sh.inp?sh.inp(t,M.b):M.autopilot();M.frame(h,inp,false);c.snap=first;c.kk=null;sh.cam(t,c,h);
   if(first||c.k===0||c.snap){s.p.copy(c.p);s.l.copy(c.l);s.f=c.f;s.r=c.roll;first=false}else{const a=1-Math.exp(-c.k*h),a2=1-Math.exp(-(c.kl||c.k*1.5)*h);s.p.lerp(c.p,a);s.l.lerp(c.l,a2);s.f+=(c.f-s.f)*(1-Math.exp(-4*h));s.r+=(c.roll-s.r)*(1-Math.exp(-5*h))}
   if(sh.safe!==false)F.safe(s.p);
   if(real?k<8:(k===0&&i%ex===0)){if(sh.tod!=null){}if(real)M.cam.setViewOffset(Wd,Hd,J[k][0],J[k][1],Wd,Hd);else M.cam.clearViewOffset();
    M.cam.up.set(Math.sin(s.r),Math.cos(s.r),0);if(c.up)M.cam.up.copy(c.up);else if(s.r){const d=s.l.clone().sub(s.p).normalize(),r=V().crossVectors(d,V(0,1,0)).normalize();M.cam.up.set(0,1,0).multiplyScalar(Math.cos(s.r)).addScaledVector(r,Math.sin(s.r))}
    F.spO=sh.sp?sh.sp(t):.25*ss(12,30,M.b.speed)*(M.mode==='ride'?1:0);M.post.vol.uniforms.mk.value*=sh.mist??.72;if(sh.pre)sh.pre(t);const EU=M.post.fin.uniforms.ev,e0=EU.value;if(sh.ek)EU.value=e0*sh.ek(t);
    M.at([s.p.x,s.p.y,s.p.z],[s.l.x,s.l.y,s.l.z],s.f);EU.value=e0;
    if(real){M.r.setRenderTarget(null);gl.readPixels(0,0,Wd,Hd,gl.RGBA,gl.UNSIGNED_BYTE,px);for(let q=0,n=px.length;q<n;q++)sum[q]+=px[q];drawn++}else await F.snap(sh.n+'_'+String(i).padStart(4,'0')+'.jpg',w);
   }}
  M.cam.up.set(0,1,0);
  {const b=M.b,cr=M.crash&&M.mode==='crash'?M.crash:null,q=cr?cr.p[cr.P]:null;log.push({t:+(i/30).toFixed(3),v:+b.speed.toFixed(2),s:+b.s.toFixed(1),air:+b.air.toFixed(2),skid:+b.skid.toFixed(2),br:+b.brake.toFixed(2),th:+b.throttle.toFixed(2),cad:+b.cadence.toFixed(1),rough:+b.rough.toFixed(2),sl:+(sh.slide||0).toFixed(2),fc:+b.f.c.toFixed(3),rc:+b.r.c.toFixed(3),ro:+b.roll.toFixed(2),load:+b.load.toFixed(2),cr:+b.crank.toFixed(2),wb:+b.wobble.toFixed(2),wet:+(M.snd.wet||0).toFixed(2),grav:+(b.sf.gravel||0).toFixed(2),mud:+(b.sf.mud||0).toFixed(2),fo:W0?+W0.forest.toFixed(2):0,mode:M.mode,cv:q?+(q.sp||0).toFixed(1):0,cy:q?+q.x.y.toFixed(1):0,ch:q?+(q.x.y-hAt(q.x.x,q.x.z)).toFixed(1):0,dr:ear(b),falls:M.water.falls.map(f=>{const a=ear(f.p),m=ear(f.mid);return a[0]<m[0]?a:m}).map((e,j)=>[...e,j]).sort((a,b)=>a[0]-b[0]).slice(0,3),cross:T.cross.map(x=>{const p=pointAt(x.s+x.len*.5,0);return ear({x:p[0],y:p[1],z:p[2]})}).sort((a,b)=>a[0]-b[0])[0],mk:M.veg.life.monkeys.map(m=>ear({x:m[0],y:m[1],z:m[2]})).sort((a,b)=>a[0]-b[0])[0],cam:s.p.toArray().map(x=>+x.toFixed(1)),lk:s.l.toArray().map(x=>+x.toFixed(1))})}
  if(real){const o=new Uint8Array(sum.length);for(let q=0,n=o.length;q<n;q++)o[q]=(sum[q]+4)>>3;if(pend)await pend;pend=post('frame?n='+sh.n,o);F.prog=sh.n+' '+i+'/'+N}else F.prog=sh.n+' '+i+'/'+N;
  if(real||i%20===0)await new Promise(r=>setTimeout(r,0))}
 M.cam.clearViewOffset();if(real){await pend;await post('close?n='+sh.n,new Uint8Array(0))}await post('save?n='+sh.n+'.json',JSON.stringify({ev,log}));return log};
F.safe=p=>{const g=hAt(p.x,p.z)+.35;if(p.y<g)p.y=g;const k=inPillar(p.x,p.y,p.z);if(k&&k.d<k.r+.5){p.x+=k.nx*(k.r+.5-k.d);p.z+=k.nz*(k.r+.5-k.d)}};
F.fwd=(b=M.b)=>V(Math.cos(b.yaw),0,Math.sin(b.yaw));F.dir=s=>{const h=at(R.h,s);return V(Math.cos(h),-at(R.sl,s),Math.sin(h))};F.side=s=>{const h=at(R.h,s);return V(-Math.sin(h),0,Math.cos(h))};
// smoothed route-relative camera: back/right/up of the rider, aimed ahead
F.rel=(c,{back=3.6,side=0,up=1.5,ahead=5,aup=.7,aside=0,f=62,k=9})=>{const b=M.b,d=F.sd.d,r=V(-d.z,0,d.x);c.p.set(b.x,b.y+.6,b.z).addScaledVector(d,-back).addScaledVector(r,side);c.p.y+=up;c.l.set(b.x,b.y+aup,b.z).addScaledVector(d,ahead).addScaledVector(r,aside);c.f=f;c.k=k};
F.sd={d:V(1,0,0),upd(h,k=4){const b=M.b,v=V(b.vx,0,b.vz);if(v.length()<1.5)v.copy(F.fwd());v.normalize();const t=v.lerp(F.dir(Math.min(R.L-1,b.s+4)).setY(0).normalize(),.5);t.y=-at(R.sl,b.s)*.72;F.sd.d.lerp(t,1-Math.exp(-k*h))},snap(){for(let i=0;i<40;i++)F.sd.upd(.1,20)}};

// smooth path through keys [t,[x,y,z],[lx,ly,lz],fov]; a key position may also be a function returning a live vector
F.path=K=>{const g=(j,w,a)=>{const q=K[j][w];return typeof q==='function'?q().getComponent(a):q[a]},n=K.length,T=K.map(k=>k[0]);
 const tan=(j,w,a)=>{if(j===0||j===n-1)return K[j][4]?0:j===0?(g(1,w,a)-g(0,w,a))/(T[1]-T[0]):0;const h0=T[j]-T[j-1],h1=T[j+1]-T[j],a0=(g(j,w,a)-g(j-1,w,a))/h0,a1=(g(j+1,w,a)-g(j,w,a))/h1;return a0*a1<=0?0:(h0+h1)*3/((2*h1+h0)/a0+(h1+2*h0)/a1)};
 return(t,c)=>{t=clamp(t,T[0],T[n-1]);let i=0;while(i<n-2&&t>T[i+1])i++;const h=T[i+1]-T[i],u=(t-T[i])/h,u2=u*u,u3=u2*u;for(const[w,o]of[[1,c.p],[2,c.l]])for(let a=0;a<3;a++)o.setComponent(a,g(i,w,a)*(2*u3-3*u2+1)+tan(i,w,a)*h*(u3-2*u2+u)+g(i+1,w,a)*(3*u2-2*u3)+tan(i+1,w,a)*h*(u3-u2));const e=u2*(3-2*u);c.f=lerp(K[i][3],K[i+1][3],e);c.k=0}};
import {autopilot} from '/src/physics.js';F.ap=k=>{const i=autopilot(M.b,k);return i};
