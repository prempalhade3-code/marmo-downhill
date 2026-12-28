const F=window.F,{M,V,R,pointAt,at,hAt,clamp,lerp,ss,s5}=F;
export const S={};
// 1. the needle: too fast into an open bend, off the edge, two hundred metres of air
{let off=null,dir=V(),d0=V();S.fall={n:'fall',d:5.7,sp:t=>.12,init(){off=null;F.put(908-6,20.5,0,2);F.sd.snap()},
 inp(t,b){return b.s>910?{pedal:1,brake:0,steer:.55,tuck:0,hop:false}:{...M.autopilot(),pedal:1,brake:0}},
 cam(t,c,h){const b=M.b,cr=M.crash;F.sd.upd(h,4);if(b.off>.02&&off==null){off=t;dir=V(b.vx,0,b.vz).normalize();d0=F.sd.d.clone().setY(0).normalize()}
  if(off==null){c.up=null;F.rel(c,{back:3.1,up:.95,ahead:6,aup:.25,f:74,k:0});return}
  const u=t-off,p=M.mode==='crash'?cr.p[cr.P].x.clone().add(cr.p[cr.b0].x).multiplyScalar(.5):V(b.x,b.y+.2,b.z);
  const e=s5(.1,1.5,u),d=F.sd.d.clone().setY(0).normalize().lerp(dir,ss(0,.8,u)).normalize();
  c.p.set(p.x,p.y+.3,p.z).addScaledVector(d,-lerp(3.1,.9,e)).add(V(0,lerp(.95,3.5,e)+.9*ss(1.6,3.8,u),0));c.l.copy(p).addScaledVector(d,lerp(6,.35,ss(0,1.1,u))).add(V(0,lerp(.25,-.3,e),0));c.f=lerp(74,82,e);c.k=0;
  const a=-.5*ss(.8,4.6,u);c.up=V(0,1-e*.98,0).addScaledVector(V(d.x*Math.cos(a)-d.z*Math.sin(a),0,d.x*Math.sin(a)+d.z*Math.cos(a)),e).normalize()}}}
// 2. the restart: up out of the canopy, over the ranges, down to the waiting rider, and away in the same take
{let P;S.start={n:'start',d:12.2,init(){F.put(4.4,0,0,40);F.sd.snap();const b=M.b,q=pointAt(2,0),o=(a,b,c)=>[q[0]+a,q[1]+b,q[2]+c];
   const live=(()=>{const c={p:V(),l:V()};return w=>()=>{F.rel(c,{back:3.7,up:1.15,ahead:5,aup:.75});return c[w]}})();
   P=F.path([[0,[-470,470,-330],[-425,350,-262],58],[1.3,[-445,520,-285],[-140,385,40],54],[3.1,[-365,512,-110],[-95,400,65],54],[4.9,o(-46,13.5,-9.5),o(30,-6,0),57],[6,live('p'),live('l'),60]])},
 inp(t,b){return t<6.3?F.NO:M.autopilot()},
 pre(t){const y=M.cam.position.y;if(t<5.2){M.post.vol.uniforms.mk.value=lerp(.35,1,ss(4,5.2,t))}},
 cam(t,c,h){c.up=null;F.sd.upd(h,3.2);if(t<6){P(t,c);return}
  F.rel(c,{back:lerp(3.7,4,ss(7,9,t)),side:0,up:lerp(1.15,1.35,ss(7,10,t)),ahead:lerp(5,7,ss(7,10,t)),aup:lerp(.75,.8,ss(7,10,t)),f:lerp(60,66,ss(7,11,t)),k:0})}}}

// generic riding shots, moving slowly between framings while the ride goes on
const K=(keys,t)=>{let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;const a=keys[i],b=keys[i+1],e=s5(a[0],b[0],t),o={};for(const k in a[1])o[k]=lerp(a[1][k],b[1][k],e);return o};
const ride=(n,s0,v,d,keys,x={})=>S[n]={n,d,init(){F.put(s0,v,x.l||0,20);F.sd.snap()},cam(t,c,h){c.up=null;F.sd.upd(h,x.t||3.6);F.rel(c,{...K(keys,t),k:0});c.p.y=Math.max(c.p.y,.0)},...x};
const X={back:4,side:0,up:1.35,ahead:7,aup:.8,aside:0,f:66};// every join uses this framing
const sk=k=>()=>F.ap(k);
ride('wrap',121,14,8,[[0,X],[1.8,{back:4.2,side:.7,up:.9,ahead:6,aup:2.1,aside:-.8,f:69}],[4.2,{back:3.3,side:1.9,up:.45,ahead:4,aup:1.7,aside:-1.3,f:67}],[6.6,{back:5,side:-1.2,up:2.0,ahead:8,aup:.5,aside:0,f:68}],[8,X]],{inp:sk(.55)});
ride('needle',736,15,7,[[0,X],[2.4,{back:4.6,side:-1.8,up:2.5,ahead:6,aup:-.9,aside:1.8,f:71}],[4.0,{back:2.0,side:-1.15,up:-.32,ahead:3,aup:.05,aside:.5,f:66}],[5.1,{back:1.9,side:-1.1,up:-.34,ahead:3,aup:.1,aside:.5,f:66}],[7,X]],{inp:sk(.8),ek:t=>lerp(1,.8,ss(1.8,3.6,t)*(1-ss(5.2,6.6,t)))});
ride('plunge',1098,17,8.8,[[0,X],[2.6,{back:5.6,side:-1.2,up:2.7,ahead:10,aup:-1,aside:.4,f:71}],[5,{back:3.1,side:2.2,up:.4,ahead:4,aup:1.1,aside:-.8,f:66}],[7.2,{back:4.1,side:.6,up:.9,ahead:6,aup:2.3,aside:-.9,f:69}],[8.8,X]],{inp:sk(.9)});
ride('hero',1581,14,7.8,[[0,X],[2.4,{back:4.4,side:-1.9,up:.7,ahead:6,aup:2.4,aside:2.0,f:69}],[4.6,{back:2.9,side:-2.6,up:.45,ahead:2.5,aup:1.8,aside:2.0,f:69}],[6.4,{back:3.9,side:-1.3,up:1,ahead:6,aup:1.1,aside:.5,f:67}],[7.8,X]],{inp:sk(.55)});
{const d0=V();S.end={n:'end',mist:.4,d:9,init(){F.put(2080,12,0,20);F.sd.snap();S.end.td=null},inp:sk(.8),cam(t,c,h){c.up=null;F.sd.upd(h,3.6);F.rel(c,{...X,k:0});const b=M.b;if(b.done){if(S.end.td==null)S.end.td=t;const e=s5(.3,2.6,t-S.end.td);M.cam.getWorldDirection(d0);const l=M.cam.position.clone().addScaledVector(d0,12);c.p.lerp(M.cam.position,e);c.l.sub(c.p).setLength(12).add(c.p).lerp(l,e);c.f=lerp(c.f,M.cam.fov,e)}}}}
