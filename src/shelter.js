// What people left up here: tree houses round the oldest trunks, a hanging bridge, look-out platforms,
// abandoned cabins on the banks and branch shelters. All old, all rare, all placed where a rider will catch sight of one.
import * as THREE from 'three';
import {clamp,lerp,smooth,rng,noise2} from './util.js';
import {R,DS,at,pointAt,SEGS,query} from './route.js';
import {T,hAt,grad,dAt,wetAt} from './terrain.js';
import {patch} from './gfx.js';
import {GATES,GR} from './ground.js';
const V3=THREE.Vector3,V=(x,y,z)=>new V3(x,y,z);
class Timber{constructor(r){this.r=r;this.p=[];this.n=[];this.c=[];this.g=[]}
 beam(a,b,w,h,col,up,tw=0){const r=this.r,d=b.clone().sub(a),L=d.length();if(L<1e-4)return;d.multiplyScalar(1/L);const U=(up||(Math.abs(d.y)>.9?V(1,0,.1):V(0,1,0))).clone();const X=V().crossVectors(U,d).normalize(),Y=V().crossVectors(d,X);if(tw){X.applyAxisAngle(d,tw);Y.applyAxisAngle(d,tw)}const v=.72+r()*.56,s=r()*40,C=[col[0]*v,col[1]*v,col[2]*v];const q=[];for(const e of[0,1])for(const i of[-1,1])for(const j of[-1,1]){const jw=1+(r()-.5)*.14,jh=1+(r()-.5)*.14;q.push((e?b:a).clone().addScaledVector(X,i*w*.5*jw).addScaledVector(Y,j*h*.5*jh))}
  const F=(i,j,k,l,n,ga,gc)=>{for(const m of[i,j,k,i,k,l]){const P=q[m];this.p.push(P.x,P.y,P.z);this.n.push(n.x,n.y,n.z);this.c.push(...C);const e=m>>2;this.g.push(ga?e*L:P.dot(X),gc?(m>>1&1)*w+(m&1)*h:P.dot(Y),s)}};const nX=X.clone().negate(),nY=Y.clone().negate();
  F(2,3,7,6,X,1,1);F(1,0,4,5,nX,1,1);F(3,1,5,7,Y,1,1);F(0,2,6,4,nY,1,1);F(4,6,7,5,d,0,0);F(2,0,1,3,d.clone().negate(),0,0)}
 pole(P,r0,r1,col,sd=6){const r=this.r,v=.75+r()*.5,s=r()*40;let u=V(.13,0,1),pr=null,al=0;P.forEach((p,j)=>{const t=P[Math.min(P.length-1,j+1)].clone().sub(P[Math.max(0,j-1)]).normalize(),x=V().crossVectors(u,t);if(x.lengthSq()<1e-4)x.set(1,0,0);x.normalize();const z=V().crossVectors(t,x);u=z.clone();const rad=lerp(r0,r1,j/(P.length-1)),ring=[];for(let i=0;i<sd;i++){const a=i/sd*6.2832,n=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z,Math.sin(a));ring.push([p.clone().addScaledVector(n,rad),n])}const L0=al;if(j)al+=p.distanceTo(P[j-1]);if(pr)for(let i=0;i<sd;i++){const k=(i+1)%sd;for(const[q,e]of[[pr[i],0],[ring[i],1],[ring[k],1],[pr[i],0],[ring[k],1],[pr[k],0]]){this.p.push(q[0].x,q[0].y,q[0].z);this.n.push(q[1].x,q[1].y,q[1].z);this.c.push(col[0]*v,col[1]*v,col[2]*v);this.g.push(e?al:L0,i/sd*rad*6,s)}}pr=ring})}
 geo(){const g=new THREE.BufferGeometry();for(const[k,a]of[['position',this.p],['normal',this.n],['color',this.c],['aG',this.g]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,3));return g}}
const timberMat=()=>patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,envMapIntensity:.6,side:THREE.DoubleSide}),{key:'timber',vp:'attribute vec3 aG;varying vec3 vG;',vb:'vG=aG;',fp:'varying vec3 vG;uniform sampler2D uRock,uWea;',color:`{float g=texture2D(uRock,vec2(vG.x*.10+vG.z,vG.y*1.5+vG.z*.37)).a,k=texture2D(uRock,vec2(vG.x*.55,vG.y*5.+vG.z)).a;diffuseColor.rgb*=.50+.75*g+.35*k;vec4 w=texture2D(uWea,vWP.xz*.09+vWP.y*.05);vec3 N=normalize(vWN);float mo=smoothstep(.52,.80,w.b*.75+N.y*.42-.02);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.030,.060,.012),vec3(.110,.175,.032),w.a),mo*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.32,.27),smoothstep(.62,.8,w.g)*.30*(1.-mo));}`});
const GREY=[.215,.185,.150],BROWN=[.200,.130,.078],STRAW=[.33,.27,.155],DARK=[.012,.010,.008],ROPE=[.27,.21,.13];
export function buildShelters(scene,G){const r=rng(4242),B=new Timber(r),clear=[],houses=[],rails=[];
 // local frame -> world: x faces the viewer, z runs along the front
 const frame=(o,a)=>{const c=Math.cos(a),s=Math.sin(a);return(x,y,z)=>V(o.x+c*x-s*z,o.y+y,o.z+s*x+c*z)};
 const hut=(L,w,d,h,o={})=>{const x0=-d/2,x1=d/2,z0=-w/2,z1=w/2,rough=o.ruin||0,up=(a,b,wd,hd,c,u)=>B.beam(a,b,wd,hd,c,u);
  for(const x of[x0,x1])for(const z of[z0,z1])B.pole([L(x,-.15,z),L(x+(r()-.5)*.05,h,z)],.075,.06,BROWN);
  const wall=(p,n,W,door)=>{const N=Math.round(W/.17);for(let i=0;i<N;i++){const t=(i+.5)/N*W-W/2;if(r()<.05+rough*.22)continue;const cut=door&&Math.abs(t-door[0])<door[1];let y0=.02,y1=h-.02-(r()<rough*.4?r()*h*.6:r()*.05);if(cut){if(door[2]){up(p(t,h-.42),p(t,h-.04),.155,.026,GREY,n);if(door[3])up(p(t,0),p(t,door[3]),.155,.026,GREY,n);continue}}up(p(t,y0),p(t,y1),.150+r()*.02,.026,GREY,n)}};
  const ax=L(1,0,0).sub(L(0,0,0)),az=L(0,0,1).sub(L(0,0,0));
  wall((t,y)=>L(x1,y,t),ax,w,[w*.20,.36,1,0]);wall((t,y)=>L(x0,y,t),ax,w);wall((t,y)=>L(t,y,z0),az,d,[0,.30,1,h*.42]);wall((t,y)=>L(t,y,z1),az,d,[0,.30,1,h*.42]);
  // the dark inside
  for(const q of[-1,1]){B.beam(L(x0+.05,h*.48,q*(w/2-.07)),L(x1-.05,h*.48,q*(w/2-.07)),.02,h*.9,DARK,V(0,1,0));B.beam(L(q*(d/2-.07),h*.48,z0+.05),L(q*(d/2-.07),h*.48,z1-.05),.02,h*.9,DARK,V(0,1,0))}
  // front window, with one shutter hanging loose
  up(L(x1+.02,h*.36,-w*.36),L(x1+.02,h*.36,-w*.06),.05,.05,BROWN);B.beam(L(x1+.022,h*.56,-w*.36),L(x1+.022,h*.56,-w*.06),.012,h*.34,DARK,V(0,1,0));up(L(x1+.03,h*.75,-w*.38),L(x1+.03,h*.75,-w*.04),.05,.06,BROWN);up(L(x1+.05,h*.36,-w*.40),L(x1+.09,h*.72,-w*.47),.20,.022,BROWN,ax);
  // roof: courses of split shingle or straw on a sagging ridge
  const oh=.36,rh=h+w*.40,sag=t=>-.10*Math.sin(t*3.1)*(1+rough*2);B.pole([0,.25,.5,.75,1].map(t=>L(lerp(x0-oh,x1+oh,t),rh+sag(t),0)),.05,.045,BROWN);
  for(const q of[-1,1]){const rows=o.thatch?7:8,LN=d+2*oh;for(let j=0;j<rows;j++){const N=Math.round(LN/(o.thatch?.07:.19));for(let i=0;i<N;i++){const t=(i+.5)/N,hole=rough&&noise2(t*3+q*5,j*.5)>.30;if(hole||r()<.03+rough*.1)continue;const x=lerp(x0-oh,x1+oh,t),e=j/rows,e1=(j+1.55)/rows,W2=w/2+oh*.9,dr=(rh-h+.16);const a=L(x+(r()-.5)*.03,rh+sag(t)-e*dr+.025,q*e*W2),b=L(x+(r()-.5)*.05,rh+sag(t)-e1*dr+.050+r()*.02,q*(e1*W2+(o.thatch?r()*.08:0)));B.beam(a,b,o.thatch?.085:.18,o.thatch?.035:.018,o.thatch?STRAW:GREY,V(0,1,0),(r()-.5)*.16)}}
   for(let k=0;k<4;k++){const x=lerp(x0-oh*.6,x1+oh*.6,k/3);B.pole([L(x,rh+sag(k/3)-.03,0),L(x,h-.18,q*(w/2+oh*.8))],.035,.03,BROWN)}}
  // gables
  for(const x of[x0+.01,x1-.01]){const N=Math.round(w/.18);for(let i=0;i<N;i++){const t=(i+.5)/N*w-w/2,y=h+(rh-h)*(1-Math.abs(t)/(w/2))-.05;if(y>h+.06&&r()>rough*.3)up(L(x,h-.05,t),L(x,y,t),.165,.022,GREY,ax)}}};
 const fence=(P,skip)=>{for(let i=0;i<P.length;i++){if(skip&&skip(i))continue;const a=P[i];B.pole([a.clone().add(V(0,-.1,0)),a.clone().add(V((r()-.5)*.06,.92+r()*.1,(r()-.5)*.06))],.036,.030,BROWN,5);const b=P[i+1];if(b&&!(skip&&skip(i+1)))for(const y of[.48,.88])B.pole([a.clone().add(V(0,y,0)),a.clone().lerp(b,.5).add(V(0,y-.03+r()*.04,0)),b.clone().add(V(0,y,0))],.024,.022,BROWN,5)}};
 // radius of a trunk at height y above its foot
 const rad=(g,y)=>g.R0*(1-.60*Math.pow(clamp(y/(g.H*.82)),.85))*1.06;
 // a deck built round a trunk; the hut stands on the side that faces the riders coming down
 const deckRound=(g,Y,ang,span,wide,o={})=>{const c=g.atY(Y),Rk=rad(g,Y-g.h0)+.05,Ro=Rk+wide,N=Math.ceil(span*Ro/.21);
  for(let i=0;i<N;i++){const a=ang-span/2+(i+.5)/N*span;if(r()<.03)continue;const u=V(Math.cos(a),0,Math.sin(a));B.beam(V(c.x,Y+(r()-.5)*.015,c.z).addScaledVector(u,Rk*.92),V(c.x,Y+(r()-.5)*.02,c.z).addScaledVector(u,Ro+(r()-.3)*.12),.19,.035,GREY,V(0,1,0))}
  for(const f of[.45,.94]){const P=[];for(let i=0;i<=14;i++){const a=ang-span/2+i/14*span;P.push(V(c.x+Math.cos(a)*lerp(Rk,Ro,f),Y-.09,c.z+Math.sin(a)*lerp(Rk,Ro,f)))}B.pole(P,.06,.055,BROWN)}
  const K=Math.max(3,Math.round(span/.55));for(let i=0;i<=K;i++){const a=ang-span/2+(i+.0)/K*span,u=V(Math.cos(a),0,Math.sin(a)),q=g.atY(Y-wide*1.15),r1=rad(g,Y-wide*1.15-g.h0);B.pole([V(q.x,Y-wide*1.15,q.z).addScaledVector(u,r1*.94),V(c.x,Y-.1,c.z).addScaledVector(u,Rk+wide*.90)],.075,.06,BROWN);B.pole([V(c.x,Y-.10,c.z).addScaledVector(u,Rk*.95),V(c.x,Y-.10,c.z).addScaledVector(u,Ro+.08)],.055,.05,BROWN)}
  const F=[],M=Math.ceil(span*Ro/.95);for(let i=0;i<=M;i++){const a=ang-span/2+i/M*span;F.push(V(c.x+Math.cos(a)*(Ro-.08),Y,c.z+Math.sin(a)*(Ro-.08)))}fence(F,o.gap?i=>{const p=F[i];return o.gap.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<.75)}:null);
  // rope lashings where it meets the bark
  for(const dy of[-.16,-.24,-wide*1.15]){const q=g.atY(Y+dy),P=[];for(let i=0;i<=20;i++){const a=i/20*6.2832;P.push(V(q.x+Math.cos(a)*(rad(g,Y+dy-g.h0)+.02),Y+dy,q.z+Math.sin(a)*(rad(g,Y+dy-g.h0)+.02)))}B.pole(P,.026,.026,ROPE,5)}
  return{c,Rk,Ro}};
 const ladder=(a,b)=>{const d=b.clone().sub(a),s=V(-d.z,0,d.x);if(s.lengthSq()<.01)s.set(1,0,0);s.normalize().multiplyScalar(.2);B.pole([a.clone().add(s),b.clone().add(s)],.03,.028,BROWN,5);B.pole([a.clone().sub(s),b.clone().sub(s)],.03,.028,BROWN,5);const n=Math.floor(d.length()/.34);for(let i=1;i<n;i++)if(r()>.08){const p=a.clone().lerp(b,i/n);B.pole([p.clone().add(s).add(V(0,(r()-.5)*.05,0)),p.clone().sub(s)],.02,.02,BROWN,4)}};
 const rope=(a,b,sag,rr=.018,n=16)=>{const P=[];for(let i=0;i<=n;i++){const t=i/n,p=a.clone().lerp(b,t);p.y-=sag*4*t*(1-t);P.push(p)}B.pole(P,rr,rr,ROPE,5);return P};
 const bridge=(A,C)=>{const L=A.distanceTo(C),sag=L*.055,d=C.clone().sub(A);d.y=0;d.normalize();const s=V(-d.z,0,d.x).multiplyScalar(.42),n=Math.round(L/.27);const at2=t=>{const p=A.clone().lerp(C,t);p.y-=sag*4*t*(1-t);return p};for(let i=0;i<n;i++){if(r()<.07)continue;const p=at2((i+.5)/n);B.beam(p.clone().add(s).add(V(0,(r()-.5)*.03,0)),p.clone().sub(s),.21,.03,GREY,V(0,1,0),(r()-.5)*.08)}
  for(const q of[-1,1]){const o=s.clone().multiplyScalar(q);rope(A.clone().add(o),C.clone().add(o),sag,.026,22);const H=V(0,.98,0),o2=o.clone().multiplyScalar(1.15);rope(A.clone().add(o2).add(H),C.clone().add(o2).add(H),sag*.92,.022,22);for(let i=1;i<n/3;i++){const t=i/(n/3),p=at2(t);rope(p.clone().add(o),p.clone().add(o2).add(V(0,.98+sag*.08*4*t*(1-t),0)),0,.011,1)}}};
 const up=(s,g)=>{const p=pointAt(Math.max(4,s-20),0);return Math.atan2(p[2]-g.z,p[0]-g.x)};
 const deckGap=(x,z)=>{const q=query(x,z,at(R.y,1));return q};
 // --- tree houses
 const big=G.giants.filter(g=>g.big&&!GATES().some(k=>Math.abs(k-g.s)<20));const want=[331,1228,1459,1801];let built=0;
 for(const w0 of want){const g=big.find(g=>Math.abs(g.s-w0)<30&&!houses.some(h=>h.g===g));if(!g)continue;const y0=at(R.y,g.s),Y=y0+[4.9,5.4,4.6,5.2][built%4],ang=up(g.s,g);
  // a second trunk close enough for a hanging bridge
  let mate=null,md=1e9;for(const q of G.giants){if(q===g||q.big||q.R0<.62)continue;const e=Math.hypot(q.x-g.x,q.z-g.z);if(e>8&&e<30&&q.h0+q.H*.55>Y&&q.h0<Y-1&&e<md){const a=g.atY(Y),b=q.atY(Y);let ok=true;for(let i=1;i<12;i++){const x=lerp(a.x,b.x,i/12),z=lerp(a.z,b.z,i/12);for(const o of G.giants)if(o!==g&&o!==q&&Math.hypot(o.x-x,o.z-z)<o.R0*1.3+.8)ok=false}if(ok){md=e;mate=q}}}
  const ma=mate?Math.atan2(mate.z-g.z,mate.x-g.x):0,gap=[];const W=2.5;let D;const c0=g.atY(Y),Rk=rad(g,Y-g.h0),mateY=Y+.35;if(mate)gap.push(V(c0.x+Math.cos(ma)*(Rk+W),Y,c0.z+Math.sin(ma)*(Rk+W)));
  D=deckRound(g,Y,ang,6.2832,W,{gap});const o=V(D.c.x+Math.cos(ang)*(D.Rk+1.02),Y+.02,D.c.z+Math.sin(ang)*(D.Rk+1.02));hut(frame(o,ang),2.7,1.75,1.95,{thatch:built%2===0});
  // a second, smaller room above the first on the grandest tree
  if(built===1||built===3){const a2=ang+1.5,Y2=Y+2.9,E=deckRound(g,Y2,a2,2.2,1.7);hut(frame(V(E.c.x+Math.cos(a2)*(E.Rk+.8),Y2+.02,E.c.z+Math.sin(a2)*(E.Rk+.8)),a2),1.7,1.3,1.6,{thatch:true});const l=ang+2.55;ladder(V(D.c.x+Math.cos(l)*(D.Rk+.7),Y,D.c.z+Math.sin(l)*(D.Rk+.7)),V(E.c.x+Math.cos(l-.10)*(E.Rk+.28),Y2+.7,E.c.z+Math.sin(l-.10)*(E.Rk+.28)))}
  if(mate){const E=deckRound(mate,mateY,ma+3.1416,6.2832,1.15,{gap:[V(mate.atY(mateY).x-Math.cos(ma)*(rad(mate,mateY-mate.h0)+1.15),0,mate.atY(mateY).z-Math.sin(ma)*(rad(mate,mateY-mate.h0)+1.15))]});bridge(V(D.c.x+Math.cos(ma)*(D.Ro-.1),Y,D.c.z+Math.sin(ma)*(D.Ro-.1)),V(E.c.x-Math.cos(ma)*(E.Ro-.1),mateY,E.c.z-Math.sin(ma)*(E.Ro-.1)))}
  const la=ang+(g.sd>0?-1:1)*1.35,lx=D.c.x+Math.cos(la)*(D.Ro+.1),lz=D.c.z+Math.sin(la)*(D.Ro+.1);if(dAt(lx,lz)>.8)ladder(V(lx+Math.cos(la)*.7,hAt(lx+Math.cos(la)*.7,lz+Math.sin(la)*.7)-.1,lz+Math.sin(la)*.7),V(lx,Y+.6,lz));
  houses.push({g,s:g.s,Y,ang,mate:!!mate,o});for(let i=0;i<5;i++)clear.push([o.x+Math.cos(ang)*i*3,o.z+Math.sin(ang)*i*3,3.4]);built++}
 // --- cabins on the banks
 const cabins=[];{const cand=[];for(let s=70;s<R.L-60;s+=2){if(SEGS[R.seg[Math.round(s/DS)]].kind!=='land'||wetAt(s)>.05||GATES().some(k=>Math.abs(k-s)<14)||houses.some(h=>Math.abs(h.s-s)<45))continue;for(const sd of[-1,1])for(let e=4.2;e<11;e+=1.4){const p=pointAt(s,sd*(at(R.hw,s)+e)),h=hAt(p[0],p[2]),dy=h-p[1],sl=Math.hypot(...grad(p[0],p[2],2.2));if(dy<-2.2||dy>2.6||sl>.62||h<1.2||dAt(p[0],p[2])<3.3)continue;if(G.giants.some(g=>Math.hypot(g.x-p[0],g.z-p[2])<g.R0*2+3))continue;cand.push([sl+Math.abs(dy)*.12+e*.03,s,sd,p,h,sl])}}cand.sort((a,b)=>a[0]-b[0]);
  for(const c of cand){if(cabins.length>=5)break;if(cabins.some(k=>Math.abs(k.s-c[1])<190))continue;const[,s,sd,p,h]=c,q=pointAt(Math.max(4,s-9),0),a=Math.atan2(q[2]-p[2],q[0]-p[0]),k=cabins.length;const o=V(p[0],h+.35,p[2]),L=frame(o,a);
   if(k<3){// raised floor on posts, so the slope can fall away beneath it
    for(const x of[-1.35,0,1.35])for(const z of[-1.6,1.6]){const w=L(x,0,z);B.pole([V(w.x,hAt(w.x,w.z)-.3,w.z),L(x,.02,z)],.10,.09,BROWN)}for(let i=0;i<17;i++)if(r()>.05)B.beam(L(-1.5,.02,-1.7+i*.213),L(1.95+(r()-.3)*.15,.02,-1.7+i*.213),.2,.04,GREY,V(0,1,0));hut((x,y,z)=>L(x-.1,y+.04,z),3.1,2.5,2.05,{ruin:[.35,.75,.5][k],thatch:k===1});
    for(let i=0;i<9;i++){const w=L(1.6+r()*2,0,(r()-.5)*5),b=r()*6.28,l=.5+r()*.9,e=V(w.x+Math.cos(b)*l,0,w.z+Math.sin(b)*l);if(dAt(w.x,w.z)<.6||dAt(e.x,e.z)<.6)continue;B.beam(V(w.x,hAt(w.x,w.z)+.03,w.z),V(e.x,hAt(e.x,e.z)+.04,e.z),.16,.03,GREY,V(0,1,0))}}
   else{// lean-to of cut branches and palm straw
    const H=1.75,f=[L(.9,H,-1.5),L(.9,H,1.5)];for(const z of[-1.5,1.5]){const w=L(.9,0,z);B.pole([V(w.x,hAt(w.x,w.z)-.2,w.z),L(.9,H+.1,z)],.06,.05,BROWN)}B.pole([L(.9,H,-1.9),L(.9,H-.05,0),L(.9,H,1.9)],.05,.045,BROWN);for(let i=0;i<15;i++){const z=-1.8+i*.257,w=L(-1.5,0,z+(r()-.5)*.2);B.pole([L(1.15,H+.1+r()*.12,z),V(w.x,hAt(w.x,w.z)-.05,w.z)],.035,.028,BROWN,5)}for(let j=0;j<8;j++)for(let i=0;i<46;i++){const z=-1.9+i*.083,t=j/8,e=L(-1.5,0,z),ye=hAt(e.x,e.z)-o.y;if(r()<.10)continue;B.beam(L(lerp(1.2,-1.5,t),lerp(H+.16,ye,t),z),L(lerp(1.2,-1.5,t+.2),lerp(H+.16,ye,t+.2)+.05,z+(r()-.5)*.12),.075,.03,STRAW,V(0,1,0))}
    for(let i=0;i<7;i++){const a=i/7*6.28,w=L(2.1+Math.cos(a)*.38,0,Math.sin(a)*.38),e=L(2.1-Math.cos(a)*.05,0,-Math.sin(a)*.05);if(dAt(w.x,w.z)<.6)continue;B.pole([V(w.x,hAt(w.x,w.z)+.04,w.z),V(e.x,hAt(e.x,e.z)+.16,e.z)],.03,.025,DARK,5)}}
   cabins.push({s,sd,k,p});for(let i=0;i<=4;i++){const t=i/4;clear.push([lerp(p[0],q[0],t*.7),lerp(p[2],q[2],t*.7),3.6-t])}}}
 // --- a lookout: a bare platform high on one more trunk, half its boards gone
 const look=[];for(const g of big){if(look.length>1||houses.some(h=>h.g===g))continue;const Y=at(R.y,g.s)+5.6,a=up(g.s,g);deckRound(g,Y,a,2.7,1.8);look.push(g.s);const c=g.atY(Y),l=a+(g.sd>0?-1:1)*1.1,x=c.x+Math.cos(l)*(rad(g,Y-g.h0)+1.95),z=c.z+Math.sin(l)*(rad(g,Y-g.h0)+1.95);if(dAt(x,z)>.8)ladder(V(x+Math.cos(l)*.6,hAt(x+Math.cos(l)*.6,z+Math.sin(l)*.6)-.1,z+Math.sin(l)*.6),V(x,Y+.5,z))}
 const m=new THREE.Mesh(B.geo(),timberMat());
 // one mesh per neighbourhood keeps the culling honest
 const P=m.geometry.attributes.position,cells=new Map();for(let i=0;i<P.count;i+=3){const k=Math.floor(P.getX(i)/60)+'|'+Math.floor(P.getZ(i)/60);(cells.get(k)||cells.set(k,[]).get(k)).push(i)}const parts=[];
 for(const l of cells.values()){const g=new THREE.BufferGeometry();for(const n of['position','normal','color','aG']){const s=m.geometry.attributes[n].array,a=new Float32Array(l.length*9);l.forEach((i,j)=>a.set(s.subarray(i*3,i*3+9),j*9));g.setAttribute(n,new THREE.BufferAttribute(a,3))}g.computeBoundingSphere();const q=new THREE.Mesh(g,m.material);q.castShadow=q.receiveShadow=true;scene.add(q);parts.push(q)}
 const update=cam=>{for(const q of parts)q.visible=q.geometry.boundingSphere.center.distanceTo(cam)-q.geometry.boundingSphere.radius<230};
 return{houses,cabins,look,clear,update,tris:P.count/3}}
