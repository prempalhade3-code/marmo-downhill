// the whole film as ONE camera take: stunt, landing, fall, rise out of the gorge, restart, ride down, last skid
import {Drive} from '/film/drive.js?3';
import {project} from '/src/route.js';
const F=window.F,{M,V,R,THREE,pointAt,at,hAt,clamp,lerp,ss,s5}=F;
export const OPEN={skill:1.7,J:[[626,2.6,-1.1,.95,1.22]],B:[[690,702,-.3,.3]],lose:740};
export const RIDE={go:0,skill:s=>s<120?1.4:1.6,J:[[232,1.4,.7,.6,.96],[432,1.5,-.7,-.6,.8],[620,2.4,-.85,.75,1.18]],B:[[95,106,.45,.6],[884,895,-.4,.5],[1098,1165,-.8,1]]};
const fr=(back,side,up,ahead,aup,aside,f)=>({back,side,up,ahead,aup,aside,f});
const KO=[[606,fr(2.9,1.6,.05,4,1.05,-.8,70)],[634,fr(3.1,2.0,-.05,3,.95,-1.2,70)],[662,fr(4.2,.6,1.5,7,.5,0,70)],[692,fr(3.6,-1.5,.6,5,.8,.7,69)],[722,fr(3.4,0,1.0,6,.3,0,73)],[760,fr(3.1,0,.95,6,.25,0,74)]];
const KR=[[4,fr(3.7,0,1.15,5,.75,0,60)],[40,fr(4,0,1.3,7,1.1,0,66)],[84,fr(3.2,1.7,.35,5,1.2,-.6,67)],[122,fr(2.7,1.9,.2,3,.8,-.9,67)],[165,fr(4.2,.7,.8,6,2.1,-.8,69)],[204,fr(4.6,-.6,1.6,8,.7,0,68)],[238,fr(3.7,2.4,.1,3,1,-1.4,71)],
 [276,fr(4.1,-1.6,.6,5,1.3,.9,68)],[330,fr(4,0,1.3,7,.9,0,66)],[384,fr(2.05,-1.15,-.3,3,.1,.5,66)],[412,fr(2.3,-1.4,-.25,3,.25,.6,67)],[442,fr(3.8,-2.3,.2,3,1,1.3,71)],[492,fr(5,.8,2.1,8,.6,0,68)],[556,fr(3.4,1.9,.4,5,1.7,-1,68)],[600,fr(4,.8,.7,6,1.1,-.4,69)],
 [634,fr(3.6,2.4,.05,2.5,.95,-1.6,71)],[670,fr(5.2,1.2,3,8,-.8,-.4,72)],[700,fr(3.5,1.6,.5,5,.8,-.7,68)],[758,fr(4.8,-1.8,2.7,6,-1,2,72)],[812,fr(2.05,-1.15,-.3,3,.08,.5,66)],[846,fr(2.05,-1.15,-.32,3,.1,.5,66)],[890,fr(3.6,-1.8,.5,4,.9,.9,69)],[950,fr(5.3,-1.6,2.9,8,-1.1,1.4,72)],
 [1008,fr(3,-2.1,.45,3,1,1.4,68)],[1056,fr(4.2,0,1.2,7,.9,0,68)],[1094,fr(4.4,.4,1,7,1.3,-.2,69)],[1124,fr(4.2,.9,.8,5,1.1,-.5,69)]];
const KK=(k,s)=>{let i=0;while(i<k.length-2&&s>k[i+1][0])i++;const a=k[i],b=k[i+1],e=ss(a[0],b[0],s),o={};for(const q in a[1])o[q]=lerp(a[1][q],b[1][q],e);return o};
const m4=new THREE.Matrix4(),quat=(p,l,up)=>new THREE.Quaternion().setFromRotationMatrix(m4.lookAt(p,l,up));
export const TK={n:'take',d:89,sp:t=>TK.ph==='fall'?.12:.22*ss(12,30,M.b.speed)*(M.mode==='ride'&&TK.ph!=='fly'?1:0)};
let dr,off,dir,d0,P,re,t0,tF,cur,sv,end;const FLY=5.1,HOLD=.1;
TK.reset=()=>{off=re=sv=end=null;TK.ph='open';cur=null};
TK.init=()=>{TK.reset();F.put(609,20.3,0,1);F.sd.snap();dr=new Drive(OPEN);TK.marks={}};
// keep the lens over the bridge, never through the railing
const PJ={};const inside=p=>{const q=project(p.x,p.z,Math.max(1,M.b.s-4),PJ);if(!q||q.s<8)return;const lim=q.hw-1.05,a=Math.abs(q.l);if(a>lim-.5&&a<q.hw+6){const x=(a-(lim-.5)),n=lim-.5+.5*(1-Math.exp(-x/.5)),d=(a-n)*Math.sign(q.l);p.x-=-Math.sin(q.h)*d;p.z-=Math.cos(q.h)*d}};
const sun=()=>M.scene.children.find(o=>o.isDirectionalLight);
const grab=()=>({tod:F.U.uTod.value.clone(),sc:sun().color.clone(),si:sun().intensity,ei:M.scene.environmentIntensity,tn:M.post.fin.uniforms.tn.value.clone(),mk:M.post.vol.uniforms.mk.value});
TK.inp=(t,b)=>{
 if(off!=null&&re==null&&t>off+2.9){re=t;TK.ph='fly';TK.marks.re=t;fly()}
 if(re!=null&&sv==null&&t>re+1.35){sv=grab();const e=M.post.fin.uniforms.ev.value;tF=null;
  F.put(4.4,0,0,4);M.post.evSnap=0;M.post.fin.uniforms.ev.value=e;F.sd.snap();dr=new Drive({...RIDE,go:re+FLY+HOLD});TK.marks.put=t}
 const i=dr.step(b,1/480,t);TK.slide=dr.slide;return i};
const lastFall={p:V(),l:V(),up:V(0,1,0),f:82,v:V()};
// whenever the camera changes what it follows, carry the old framing over and let it melt away: no snap
let J0=null;const melt=(c,t)=>{if(!J0)return;if(J0.f==null){J0.dp=lastFall.p.clone().sub(c.p);J0.dl=lastFall.l.clone().sub(c.l);J0.f=lastFall.f-c.f}
 const e=1-s5(0,J0.d,t-J0.t);c.p.addScaledVector(J0.dp,e);c.l.addScaledVector(J0.dl,e);c.f+=J0.f*e};let wasCr=false;
const live=w=>()=>{const c={p:V(),l:V()};F.rel(c,{...KR[0][1],k:0});return c[w]};
function fly(){const q=pointAt(2,0),o=(a,b,c)=>[q[0]+a,q[1]+b,q[2]+c],p=lastFall.p;
 P=F.path([[0,[p.x-70,p.y+25,p.z-10],[p.x+10,p.y+40,p.z+60],80],[1.6,[-300,372,-150],[-120,385,20],62],[3.05,[-318,506,-62],[-95,418,68],56],[4.3,o(-46,14,-9),o(30,-5,0),58],[FLY,live('p'),live('l'),60]])}
TK.cam=(t,c,h)=>{const b=M.b;F.sd.upd(h,TK.ph==='ride'?(b.s>1098?3.4*ss(1.5,6,b.speed)+.05:3.4):4);
 if(TK.ph==='open'||TK.ph==='fall'){
  if(off==null&&b.s>738&&b.off>.02){off=t;TK.ph='fall';TK.marks.edge=t;J0={t,d:1.0};wasCr=false;dir=V(b.vx,0,b.vz).normalize()}
  const k=KK(KO,b.s);F.rel(c,{...k,k:0});const lift=Math.max(0,b.y-at(R.y,b.s)-.5);if(off==null){inside(c.p);c.p.y-=lift*.92;c.l.y-=lift*.45;c.up=null;Object.assign(lastFall,{f:c.f})}
  else{const u=t-off,cr=M.crash;if(M.mode==='crash'&&!wasCr){wasCr=true;J0={t,d:.9}}const p=M.mode==='crash'?cr.p[cr.P].x.clone().lerp(cr.p[cr.b0].x,.5-.42*ss(.5,1.7,u)):V(b.x,b.y+.2,b.z),e=s5(.1,1.5,u),d=F.sd.d.clone().setY(0).normalize().lerp(dir,ss(0,.8,u)).normalize();
   c.p.set(p.x,p.y+.3,p.z).addScaledVector(d,-lerp(3.1,.9,e)).add(V(0,lerp(.95,3.5,e)+.9*ss(1.6,3.8,u),0));c.l.copy(p).addScaledVector(d,lerp(6,.35,ss(0,1.1,u))).add(V(0,lerp(.25,-.3,e),0));c.f=lerp(74,82,e);
   const a=-.5*ss(.8,4.6,u);c.up=V(0,1-e*.98,0).addScaledVector(V(d.x*Math.cos(a)-d.z*Math.sin(a),0,d.x*Math.sin(a)+d.z*Math.cos(a)),e).normalize();melt(c,t)}
  c.k=0;if(off!=null){lastFall.v.lerp(c.p.clone().sub(lastFall.p).divideScalar(h).clampLength(0,90),1-Math.exp(-7*h))}lastFall.p.copy(c.p);lastFall.l.copy(c.l);if(c.up)lastFall.up.copy(c.up);lastFall.f=c.f;return}
 if(TK.ph==='fly'){const u=t-re;P(u,c);if(u<2.3){const e=s5(0,2.3,u),d=1.1,x=d*(1-Math.exp(-u/d)),pa=lastFall.p.clone().addScaledVector(lastFall.v,x),qa=quat(lastFall.p,lastFall.l,lastFall.up),qb=quat(c.p,c.l,V(0,1,0));qa.slerp(qb,e);c.p.lerpVectors(pa,c.p,e);c.l.copy(c.p).add(V(0,0,-20).applyQuaternion(qa));c.up=V(0,1,0).applyQuaternion(qa);c.f=lerp(lastFall.f,c.f,e)}else c.up=null;
  c.k=0;if(u>=FLY){TK.ph='ride';cur={...KR[0][1]};TK.marks.gate=t}return}
 // the ride: the framing drifts with the place on the route, never jumps
 const g=KK(KR,b.s);if(b.s>1098&&b.speed<1.2&&end==null){end=t;TK.marks.stop=t}if(end!=null){const e=s5(0,4,t-end);Object.assign(g,{back:lerp(g.back,6.8,e),side:lerp(g.side,1.2,e),up:lerp(g.up,3.7,e),ahead:lerp(g.ahead,11,e),aup:lerp(g.aup,.6,e),aside:lerp(g.aside,0,e),f:lerp(g.f,68,e)})}
 for(const q in g)cur[q]+=(g[q]-cur[q])*(1-Math.exp(-3*h));F.rel(c,{...cur,k:0});
 inside(c.p);const lift=clamp(b.y-at(R.y,b.s)-.5,0,3);c.p.y-=lift*.92;c.l.y-=lift*.45;c.up=null;c.k=0};
TK.pre=t=>{if(sv){const e=ss(re+1.35,re+4.6,t),u=F.U.uTod.value;const mx=M.post.vol.uniforms.mk;if(e<1){u.lerpVectors(sv.tod,u.clone(),e);const s=sun();s.color.lerpColors(sv.sc,s.color.clone(),e);s.intensity=lerp(sv.si,s.intensity,e);M.scene.environmentIntensity=lerp(sv.ei,M.scene.environmentIntensity,e);const tn=M.post.fin.uniforms.tn.value;tn.lerpVectors(sv.tn,tn.clone(),e)}const a=ss(re+1.2,re+2.6,t)*(1-ss(re+4,re+5.4,t));mx.value*=lerp(1,.5,a)}};
TK.ek=t=>{const s=M.b.s,k=TK.ph,dk=lerp(1,1.22,ss(645,664,s)*(1-ss(698,712,s)));return k==='fly'||k==='fall'?1:k!=='ride'?dk:dk*lerp(1,.84,ss(745,800,s)*(1-ss(850,880,s)))*lerp(1,1.28,ss(262,290,s)*(1-ss(420,520,s)))*lerp(1,1.14,ss(520,540,s)*(1-ss(585,605,s)))*lerp(1,1.22,ss(1000,1020,s)*(1-ss(1078,1094,s)))};
