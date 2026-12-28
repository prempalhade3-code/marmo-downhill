// Terrain, rock needles, marble architecture, water.
import * as THREE from 'three';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {clamp,lerp,smooth,rng,fbm2,noise2,ridge2} from './util.js';
import {R,DS,RISER,at,pointAt,SEGS,stepIndex,treadY} from './route.js';
import {T,hAt,grad,dAt,pillarW,SUN} from './terrain.js';
import {U,patch,FOG} from './gfx.js';
// ---------- triplanar rock shared by cliffs, needles and boulders ----------
export const ROCKF=`uniform sampler2D uRock,uRockN,uGrd,uGrdN;
vec3 tw(vec3 n){vec3 w=pow(abs(n),vec3(5.));return w/(w.x+w.y+w.z);}
vec4 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}
vec3 triN(sampler2D t,vec3 p,vec3 w,vec3 n,float k){vec3 a=(texture2D(t,p.zy).xyz*2.-1.)*k,b=(texture2D(t,p.xz).xyz*2.-1.)*k,c=(texture2D(t,p.xy).xyz*2.-1.)*k;return vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z;}`;
export const terrainMat=()=>patch(new THREE.MeshStandardMaterial({roughness:.95}),{key:'terr',fp:ROCKF+'vec3 gN;float gRg;',color:`
 vec3 N=normalize(vWN),w=tw(N);vec3 p=vWP;float dist=length(vWP-cameraPosition);
 vec4 mac=texture2D(uGrd,p.xz*.0031),mac2=texture2D(uRock,p.xz*.0083);
 vec4 r1=tri(uRock,p*vec3(.085,.085,.085),w),r2=tri(uRock,p*.0213+.3,w);float far=smoothstep(30.,260.,dist);
 vec3 rc=mix(r1.rgb*r1.rgb,r2.rgb*r2.rgb,.35+.5*far);float rh=mix(r1.a,r2.a,.4);rc*=mix(vec3(1.),vec3(1.12,1.0,.86),mac2.a);rc*=.75+.5*sin(p.y*.42+mac2.a*7.)*.25+.2;
 vec4 g1=texture2D(uGrd,p.xz*.27),g2=texture2D(uGrd,p.xz*.061);vec3 gc=mix(g1.rgb*g1.rgb,g2.rgb*g2.rgb,.35+.45*far);
 gc*=mix(vec3(.72,.86,.62),vec3(1.25,1.12,.85),smoothstep(.25,.75,mac.a));
 vec4 lm0=texture2D(uLM,vWP.xz/1440.+.5);gc=mix(gc,gc*vec3(.50,.52,.42),lm0.a*.8);
 float gm=smoothstep(.54,.68,N.y+(rh-.5)*-.55+(mac2.a-.5)*.25);float vf=smoothstep(500.,1100.,dist);if(vf>0.){vec4 q=texture2D(uGrd,p.xz*.0011),z=tri(uRock,p*.0022,w);rc=mix(rc,z.rgb*z.rgb*1.1,vf);gc=mix(gc,mix(vec3(.030,.055,.018),vec3(.10,.15,.045),q.a),vf);gm=mix(gm,smoothstep(.45,.75,N.y+(z.a-.5)*.7),vf);}
 float moss=smoothstep(.22,.62,N.y+(mac.a-.5)*.9+(rh-.5)*.5)*.5;rc=mix(rc,vec3(.055,.095,.022)*(.5+rh*1.3),moss*(1.-gm));
 float shore=1.-smoothstep(.2,2.2,p.y);vec3 col=mix(rc,gc,gm);col=mix(col,vec3(.10,.085,.06)*(.6+rh),shore*.8);
 diffuseColor.rgb=col;
 vec3 nd=vec3(0.);if(gm<.995)nd=(triN(uRockN,p*.085,w,N,.85)*(1.-far*.6)+triN(uRockN,p*.0213+.3,w,N,1.3))*(1.-gm);if(gm*(1.-far)>.005)nd+=vec3(texture2D(uGrdN,p.xz*.27).xy*2.-1.,0.).xzy*.7*gm*(1.-far);
 gN=normalize(N+nd);gRg=mix(mix(.86,.95,gm),.35,shore);`,rough:'roughnessFactor=gRg;',normal:'normal=normalize(mat3(viewMatrix)*gN);'});
export function buildTerrainMesh(mat){
 const g=new THREE.Group(),n=T.n,Q=48,o=-T.S/2,c=T.cell;const nx=new Float32Array(3);
 for(let J=0;J<(n-1)/Q;J++)for(let I=0;I<(n-1)/Q;I++){let md=99;for(let j=0;j<=Q;j+=4)for(let i=0;i<=Q;i+=4)md=Math.min(md,T.D[(J*Q+j)*n+I*Q+i]);const st=md<62?1:2,m=Q/st,w=m+3,P=[],N=[],ix=[];
  for(let b=-1;b<=m+1;b++)for(let a=-1;a<=m+1;a++){const ca=clamp(a,0,m),cb=clamp(b,0,m),i=I*Q+ca*st,j=J*Q+cb*st,sk=ca!==a||cb!==b;const x=o+i*c,z=o+j*c,h=T.H[j*n+i];
   const hx=T.H[j*n+Math.min(n-1,i+1)]-T.H[j*n+Math.max(0,i-1)],hz=T.H[Math.min(n-1,j+1)*n+i]-T.H[Math.max(0,j-1)*n+i],l=Math.hypot(hx,4,hz);P.push(x,sk?h-7:h,z);N.push(-hx/l,4/l,-hz/l)}
  for(let b=0;b<w-1;b++)for(let a=0;a<w-1;a++){const q=b*w+a;ix.push(q,q+w,q+1,q+1,q+w,q+w+1)}
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3));ge.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));ge.setIndex(ix);const me=new THREE.Mesh(ge,mat);me.receiveShadow=st===1;g.add(me)}
 // distant ranges beyond the playable bowl
 const K=260,ex=5200,P=[],ix=[];for(let j=0;j<=K;j++)for(let i=0;i<=K;i++){const f=t=>{const u=t/K*2-1;return Math.sign(u)*Math.pow(Math.abs(u),1.7)*ex},x=f(i),z=f(j),d=Math.max(Math.abs(x),Math.abs(z));let h;if(d<690)h=-60;else{const e=smooth(690,1500,d),r=fbm2(x*.0011+5,z*.0011,5)+(ridge2(x*.0024,z*.0024,5)-.5)*.36;h=lerp(hAt(clamp(x,-718,718),clamp(z,-718,718))-3,0,smooth(700,1000,d))+e*(120+Math.pow(Math.max(0,.55-Math.abs(noise2(x*.00115,z*.00115))*1.3+r*.8),1.35)*980)}P.push(x,h,z)}
 for(let j=0;j<K;j++)for(let i=0;i<K;i++){const q=j*(K+1)+i;ix.push(q,q+K+1,q+1,q+1,q+K+1,q+K+2)}
 const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3));ge.setIndex(ix);ge.computeVertexNormals();g.add(new THREE.Mesh(ge,mat));return g}
export function buildPillars(mat){const g=new THREE.Group();for(const p of T.pillars){const A=p.route?160:88,B=Math.ceil((p.y1-p.y0)/(p.route?1.6:2.4)),P=[],ix=[];
  for(let j=0;j<=B;j++){const y=p.y0+(p.y1-p.y0)*j/B;for(let i=0;i<=A;i++){const a=i/A*Math.PI*2,r=pillarW(p,a,y);P.push(p.x+Math.cos(a)*r,y+(j===B?0:noise2(a*3+j,p.seed)*.5*(i%A?1:1)),p.z+Math.sin(a)*r)}}
  for(let j=0;j<B;j++)for(let i=0;i<A;i++){const q=j*(A+1)+i;ix.push(q,q+A+1,q+1,q+1,q+A+1,q+A+2)}const c=P.length/3;P.push(p.x,p.y1+.6,p.z);for(let i=0;i<A;i++)ix.push(B*(A+1)+i,c,B*(A+1)+i+1);
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3));ge.setIndex(ix);ge.computeVertexNormals();const N=ge.attributes.normal;for(let j=0;j<=B;j++){const a=j*(A+1),b=a+A;for(const k of['X','Y','Z']){const v=(N['get'+k](a)+N['get'+k](b))/2;N['set'+k](a,v);N['set'+k](b,v)}}
  const m=new THREE.Mesh(ge,mat);m.receiveShadow=true;g.add(m)}return g}
// ---------- marble ----------
export const marbleMat=()=>patch(new THREE.MeshStandardMaterial({roughness:.3,metalness:0,envMapIntensity:1.15}),{key:'marb',
 vp:'attribute vec4 aI;varying vec4 vI;varying vec2 vU;',vb:'vI=aI;vU=uv;',
 fp:ROCKF+`uniform sampler2D uMar;varying vec4 vI;varying vec2 vU;float mR;vec3 mN;
 float h1(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}`,
 color:`vec3 N=normalize(vWN);mN=N;float K=vI.y;vec2 u=vU;vec3 col;float j=0.;
 if(K<.5){ // treads: every slab is cut from a different place in the quarry
  float st=floor(vI.x+.5);float bw=1.55;float q=u.x/bw+h1(st)*.9;float id=floor(q),f=fract(q);float e=min(f,1.-f)*bw;float fw=fwidth(u.x)*1.2;j=1.-smoothstep(.004,.010+fw,e);j*=1.-smoothstep(.02,.09,fw);
  float r=h1(st*7.3+id*3.1);vec2 o=vec2(h1(st+id*17.),h1(st*3.+id*5.));vec4 m=texture2D(uMar,(r>.5?u.yx:u)*vec2(.23,.23)+o*7.);col=m.rgb*m.rgb*(.86+.2*r);col*=mix(vec3(1.),vec3(1.03,.985,.92),h1(st*1.7+id));
  float band=step(mod(st,14.),.5)*step(.5,st);col=mix(col,col*vec3(.30,.36,.33)+m.a*.18,band);
  col*=.88+.2*h1(st*5.3);mR=.20+.16*r+.35*m.a*.3;float edge=smoothstep(3.2,5.4,abs(u.x));vec4 g=texture2D(uGrd,vWP.xz*.21);float wear=texture2D(uRock,vWP.xz*.11).a;float mo=smoothstep(.55,.95,edge*.7+g.a*.45+(1.-vI.z)*.35);col=mix(col,vec3(.07,.10,.03),mo*.62);mR=mix(mR,.9,mo);col*=.9+.16*wear;col*=mix(.62,1.,smoothstep(.3,.95,vI.z));col=mix(col,vec3(.90,.87,.80)*(.8+.3*wear),vI.w*.6);j*=1.-vI.w*.5;mR+=(wear-.5)*.22;
 }else if(K<1.5){ // ashlar masonry
  vec2 b=vec2(1.5,.62);float row=floor(u.y/b.y);vec2 q=vec2(u.x/b.x+mod(row,2.)*.5,u.y/b.y);vec2 f=fract(q),i=floor(q);vec2 e=min(f,1.-f)*b;float fw=max(fwidth(u.x),fwidth(u.y));j=(1.-smoothstep(.008,.022+fw,min(e.x,e.y)))*(1.-smoothstep(.08,.35,fw));
  float r=h1(i.x*3.7+i.y*11.3);vec4 m=texture2D(uMar,u*.12+vec2(r,h1(r*9.))*5.);vec4 rk=tri(uRock,vWP*.12,tw(N));col=m.rgb*m.rgb*(.62+.22*r)*vec3(1.,.965,.90);col=mix(col,rk.rgb*rk.rgb*1.7,.28);
  float st=texture2D(uRock,vec2(u.x*.03,u.y*.006)).a;col*=.62+.5*st;float mo=smoothstep(.62,.95,texture2D(uGrd,u*.05).a+.25*(1.-st)+.2*max(N.y,0.));col=mix(col,vec3(.06,.085,.03),mo*.6);mR=.72;mN=normalize(N+triN(uRockN,vWP*.12,tw(N),N,.45));
 }else{vec4 m=texture2D(uMar,u*.31+vI.x*.137);col=m.rgb*m.rgb*.97;float g=texture2D(uGrd,vWP.xz*.17+vWP.y*.13).a;float mo=smoothstep(.72,1.,g+.3*max(-N.y,0.));col=mix(col,vec3(.10,.12,.06),mo*.45);col*=.88+.2*texture2D(uRock,u*.2).a;mR=.30+mo*.4;}
 col=mix(col,col*.42,j);mR=mix(mR,.9,j);diffuseColor.rgb=col;`,
 rough:'roughnessFactor=clamp(mR,.12,1.);',normal:'normal=normalize(mat3(viewMatrix)*mN)*(gl_FrontFacing?1.:1.);',post:'float va=vI.z;reflectedLight.indirectDiffuse*=va;reflectedLight.indirectSpecular*=va*va;reflectedLight.directDiffuse*=mix(.72,1.,va);'});
class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.a=[];this.i=[];this.c=0}
 quad(a,b,c,d,uv,id,k,ao,ed=0){// a,b,c,d ccw
  let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];if(ux*ux+uy*uy+uz*uz<1e-9){ux=c[0]-d[0];uy=c[1]-d[1];uz=c[2]-d[2]}let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;
  const q=[a,b,c,d];for(let i=0;i<4;i++){this.p.push(q[i][0],q[i][1],q[i][2]);this.n.push(nx/l,ny/l,nz/l);this.u.push(uv[i][0],uv[i][1]);this.a.push(id,k,ao[i],ed)}const s=this.c;this.i.push(s,s+1,s+2,s,s+2,s+3);this.c+=4}
 add(g,m,k=2,id=0){const e=g.clone().applyMatrix4(m),P=e.attributes.position,N=e.attributes.normal,s=this.c;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);this.p.push(x,y,z);this.n.push(N.getX(i),N.getY(i),N.getZ(i));this.u.push(x*.7+z*.7,y+x*.2);this.a.push(id,k,1,0)}if(e.index)for(const i of e.index.array)this.i.push(s+i);else for(let i=0;i<P.count;i++)this.i.push(s+i);this.c+=P.count}
 mesh(mat){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('aI',new THREE.Float32BufferAttribute(this.a,4));g.setIndex(this.i);const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}}
const yN=s=>at(R.y,s)+RISER;
const kindAt=s=>SEGS[R.seg[Math.min(R.N-1,Math.round(s/DS))]].kind;
const lathe=(pts,n)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n);
export function buildStairs(mat){
 const root=new THREE.Group(),CH=30,chunks=[];const nC=Math.ceil(R.L/CH);root.userData.chunks=chunks;
 const pt=(s,l,y)=>{const h=at(R.h,s);return[at(R.x,s)-Math.sin(h)*l,y,at(R.z,s)+Math.cos(h)*l]};
 const bal=[lathe([[.10,0],[.10,.05],[.065,.075],[.05,.11],[.078,.19],[.092,.26],[.075,.36],[.042,.50],[.038,.58],[.06,.63],[.045,.66],[.09,.69],[.09,.76]],10),lathe([[.09,0],[.055,.1],[.09,.26],[.04,.54],[.09,.76]],5)];
 for(const b of bal){b.setAttribute('aI',new THREE.Float32BufferAttribute(new Float32Array(b.attributes.position.count*4).map((_,i)=>i%4===1?2:i%4===2?.92:0),4))}
 const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),ball=new THREE.SphereGeometry(.2,18,12);const M=new THREE.Matrix4();
 for(let c=0;c<nC;c++){const s0=c*CH,s1=Math.min(R.L,s0+CH),g=new Geo(),bals=[];
  // steps owned by this chunk
  let n0=c?stepIndex(s0):0,n1=stepIndex(s1);if(c===nC-1)n1=R.edges.length;
  for(let n=n0;n<=n1;n++){if(n===n1&&c<nC-1)break;const a=n?R.edges[n-1]:0,b=n<R.edges.length?R.edges[n]:R.L,y=R.top-n*RISER,last=n>=R.edges.length;const sub=Math.max(1,Math.ceil((b-a)/1.4));const ba=n?a-.025:a;
   for(let k=0;k<sub;k++){const e0=lerp(ba,b-.012,k/sub),e1=lerp(ba,b-.012,(k+1)/sub),w0=at(R.hw,e0),w1=at(R.hw,e1),A0=n&&k===0?.5:1,A1=1;const lip=k===sub-1&&!last?.05:0;const mid=n&&k===0?Math.min(e1-lip,e0+.17):0;
    const Q=(p,q,x,z,ed=0)=>{const wp=at(R.hw,p),wq=at(R.hw,q);g.quad(pt(p,wp,y),pt(q,wq,y),pt(q,-wq,y),pt(p,-wp,y),[[wp,p],[wq,q],[-wq,q],[-wp,p]],n,0,[x,z,z,x],ed)};
    if(mid){Q(e0,mid,.30,.92);if(e1-lip>mid+.001)Q(mid,e1-lip,.92,1)}else Q(e0,e1-lip,1,1);if(lip)Q(e1-lip,e1,1,1,1)}
   if(!last){const w=at(R.hw,b),L=[[b-.012,y],[b,y-.012],[b,y-.04],[b-.025,y-.045],[b-.025,y-RISER]],ao=[1,1,.95,.45,.6,.5];for(let k=0;k<4;k++){const[p,yp]=L[k],[q,yq]=L[k+1];g.quad(pt(p,w,yp),pt(q,w,yq),pt(q,-w,yq),pt(p,-w,yp),[[w,p+k*.03],[w,p+k*.03+.1],[-w,p+k*.03+.1],[-w,p+k*.03]],n,0,[ao[k],ao[k+1],ao[k+1],ao[k]],k<2?1:0)}}}
  // sweeps: curb, coping, rails
  const ds=1,ns=Math.max(1,Math.ceil((s1-s0)/ds));
  const sweep=(sd,prof,k,from=s0,to=s1,ao=1)=>{const m=Math.max(1,Math.ceil((to-from)/ds));for(let i=0;i<m;i++){const a=lerp(from,to,i/m),b=lerp(from,to,(i+1)/m),wa=at(R.hw,a),wb=at(R.hw,b),ya=yN(a),yb=yN(b);for(let q=0;q<prof.length-1;q++){const[l0,d0]=prof[q],[l1,d1]=prof[q+1];
     const A=pt(a,sd*(wa+l0),ya+d0),B=pt(b,sd*(wb+l0),yb+d0),C=pt(b,sd*(wb+l1),yb+d1),D=pt(a,sd*(wa+l1),ya+d1),uv=[[a,l0+d0*1.],[b,l0+d0],[b,l1+d1],[a,l1+d1]];
     if(sd>0)g.quad(A,D,C,B,[uv[0],uv[3],uv[2],uv[1]],q,k,[ao,ao,ao,ao]);else g.quad(A,B,C,D,uv,q,k,[ao,ao,ao,ao])}}};
  for(const sd of[-1,1]){sweep(sd,[[0,-.3],[0,.05],[.02,.07],[.40,.07],[.43,.04],[.43,-.12],[.37,-.2],[.37,-.42],[.30,-.5]],2);
   const rl=sd<0?R.railL:R.railR,idx=s=>rl[Math.min(R.N-1,Math.round(s/DS))];let a=s0;
   while(a<s1){const t=idx(a);let b=a;while(b<s1&&idx(b)===t)b=Math.min(s1,b+.5);
    if(t===1){sweep(sd,[[.08,.83],[.05,.87],[.05,.93],[.10,.97],[.31,.97],[.36,.93],[.36,.87],[.33,.83],[.08,.83]],2,a,b);sweep(sd,[[.09,.07],[.09,.10],[.32,.10],[.32,.07]],2,a,b);
     for(let s=Math.ceil(a/.4)*.4;s<b;s+=.4){if(Math.abs(((s+3.2)%6.4)-3.2)<.3)continue;bals.push(pt(s,sd*(at(R.hw,s)+.205),yN(s)+.085))}}
    if(t===2)sweep(sd,[[.03,.07],[.03,.50],[-.02,.53],[-.02,.60],[.05,.64],[.36,.64],[.43,.60],[.43,.53],[.38,.50],[.38,.07]],2,a,b);
    if(t===1||t===2){const H=t===1?1.02:.74;const ped=s=>{const p=pt(s,sd*(at(R.hw,s)+.205),yN(s)),h=at(R.h,s);M.makeRotationY(-h).setPosition(p[0],p[1]+H/2,p[2]);g.add(box(.44,H,.44),M,2,s);M.setPosition(p[0],p[1]+H+.04,p[2]);g.add(box(.56,.09,.56),M,2,s);if(t===1){M.setPosition(p[0],p[1]+H+.26,p[2]);g.add(ball,M,2,s)}};
     for(let s=Math.ceil(a/6.4)*6.4;s<b;s+=6.4)ped(s);if(a>s0||idx(Math.max(0,a-.6))!==t)ped(a+.1);if(b<s1)ped(b-.1)}
    a=b}}
  // supporting masonry: solid plinth, arcaded viaduct, or corbelled shelf on the needle
  const BAY=13,cuts=[];{const st=.8;for(let s=s0;s<s1-.01;s+=st)cuts.push(s);cuts.push(s1);for(let b=Math.floor(s0/BAY)*BAY;b<s1+BAY;b+=BAY)for(const e of[b-1.5,b+1.5])if(e>s0&&e<s1)cuts.push(e-.001,e+.001);cuts.sort((a,b)=>a-b)}
  const low=s=>{const w=at(R.hw,s)+.3,y=yN(s);let m=1e9;for(const l of[-w,0,w]){const p=pt(s,l,0);m=Math.min(m,hAt(p[0],p[2]))}return m};
  // nothing may stand on the staircase itself: where a lower flight runs beneath, span over it
  const over=s=>{const p=pt(s,0,0),y=yN(s),w=at(R.hw,s);for(let i=0;i<R.N;i+=6){if(Math.abs(i*DS-s)<40||R.y[i]>y-4)continue;const dx=R.x[i]-p[0],dz=R.z[i]-p[2],q=w+R.hw[i]+3.2;if(dx*dx+dz*dz<q*q)return true}return false};
  const bot=s=>{const y=yN(s),t=low(s),gap=y-t;if(gap>6&&over(s))return{i:y-2.4,o:y-2.4};if(kindAt(s)==='pillar'&&gap>6){const r=((s%3.2)+3.2)%3.2<.8?.55:0;return{i:y-3.3-r,o:y-.95-r*1.2,p:1}}
   if(gap<6.5)return{i:t-1.2,o:t-1.2};const q=((s%BAY)+BAY)%BAY,d=Math.min(q,BAY-q);if(d<=1.5)return{i:t-2.5,o:t-2.5};const u=(q-1.5)/(BAY-3)*2-1,v=y-1.5-5*(1-Math.sqrt(Math.max(0,1-u*u)));return{i:Math.max(v,t-1),o:Math.max(v,t-1)}};
  for(let i=0;i<cuts.length-1;i++){const a=cuts[i],b=cuts[i+1],A=bot(a),B=bot(b),wa=at(R.hw,a)+.3,wb=at(R.hw,b)+.3,ya=yN(a)-.18,yb=yN(b)-.18;const pil=A.p||B.p,La=A.p?A.i:A.o,Lb=B.p?B.i:B.o; // needle is on the left
   g.quad(pt(a,wa,ya),pt(a,wa,A.o),pt(b,wb,B.o),pt(b,wb,yb),[[a,ya],[a,A.o],[b,B.o],[b,yb]],0,1,[1,.85,.85,1]);
   g.quad(pt(a,-wa,ya),pt(b,-wb,yb),pt(b,-wb,Lb),pt(a,-wa,La),[[a,ya],[b,yb],[b,Lb],[a,La]],0,1,[1,1,.85,.85]);
   g.quad(pt(a,wa,A.o),pt(a,-wa,La),pt(b,-wb,Lb),pt(b,wb,B.o),Math.abs(A.o-B.o)>2*(b-a)?[[wa,A.o],[-wa,La],[-wb,Lb],[wb,B.o]]:[[a,wa],[a,-wa],[b,-wb],[b,wb]],0,1,Math.abs(A.o-B.o)>2*(b-a)?[.85,.85,.85,.85]:[.55,.5,.5,.55])}
  const m=g.mesh(mat);const gr=new THREE.Group();gr.add(m);const ch={s:(s0+s1)/2,g:gr,p:new THREE.Vector3(...pointAt((s0+s1)/2).slice(0,3))};
  if(bals.length){ch.b=bal.map((b,k)=>{const im=new THREE.InstancedMesh(b,mat,bals.length);bals.forEach((p,i)=>im.setMatrixAt(i,M.makeTranslation(p[0],p[1],p[2])));im.castShadow=k===0;im.receiveShadow=true;im.computeBoundingSphere();gr.add(im);return im})}
  chunks.push(ch);root.add(gr)}
 // ceremonial gates + lake colonnade
 const G=new Geo(),flute=(h,r)=>{const g=new THREE.CylinderGeometry(r*.84,r,h,48,6),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),d=Math.hypot(x,z);if(d<.01)continue;const a=Math.atan2(z,x),k=1-.05*Math.pow(Math.abs(Math.cos(a*8)),.6)+ .03*Math.sin((P.getY(i)/h+.5)*3.1);P.setX(i,x*k);P.setZ(i,z*k)}g.computeVertexNormals();return g};
 const col=(p,h,r)=>{const add=(g,y)=>{M.makeTranslation(p[0],p[1]+y,p[2]);G.add(g,M,2,p[0])};add(box(r*3,.35,r*3),.17);add(new THREE.TorusGeometry(r*1.12,r*.2,10,32).rotateX(Math.PI/2),.45);add(flute(h-1.3,r),.45+(h-1.3)/2);add(lathe([[r*.84,0],[r*.95,.05],[r*.9,.12],[r*1.05,.2],[r*1.35,.42],[r*1.4,.5],[0,.5]],28),h-.86);add(box(r*3,.3,r*3),h-.2)};
 const gate=(s,H=7.6)=>{const h=at(R.h,s),w=at(R.hw,s)+1.25,y=yN(s);for(const l of[-w,w])for(const d of[-1.1,1.1]){const p=pt(s+d,l,0),b=y-.4;M.makeRotationY(-h).setPosition(p[0],b-2,p[2]);G.add(box(1.7,5,1.7),M,1);col([p[0],b+.5,p[2]],H,.44)}
  const c=pt(s,0,0),b=y+H+.05;const put=(w1,h1,d1,yy)=>{M.makeRotationY(-h).setPosition(c[0],b+yy,c[2]);G.add(box(d1,h1,w1),M,2,yy)};const W=w*2+1.9;put(W,.5,3.4,.3);put(W-.1,.62,3.2,.86);for(let i=0;i<Math.floor(W/.42);i++){const l=-W/2+.21+i*.42;const q=pt(s,l,0);M.makeRotationY(-h).setPosition(q[0],b+1.24,q[2]);G.add(box(3.4,.16,.2),M,2)}put(W+.5,.2,4,1.42);
  const sh=new THREE.Shape([new THREE.Vector2(-W/2-.2,0),new THREE.Vector2(W/2+.2,0),new THREE.Vector2(0,1.9)]);const pe=new THREE.ExtrudeGeometry(sh,{depth:3.2,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:2});pe.translate(0,0,-1.6).rotateY(Math.PI/2);M.makeRotationY(-h).setPosition(c[0],b+1.52,c[2]);G.add(pe,M,2,3)};
 const S=n=>SEGS.find(x=>x.name===n).s0;gate(27);gate(S('High viaduct')+4);gate(S('The plunge')+14,8.4);gate(S('Lake terrace')-3);
 {const s=R.L-17,c=pt(s,0,treadY(R.L)-.01),h=at(R.h,s);const D=lathe([[0,0],[13.5,0],[13.6,-.1],[13.6,-.5],[13.2,-.6],[13.2,-9]].reverse(),72);M.makeTranslation(c[0],treadY(R.L)+.006,c[2]);G.add(D,M,2,5);for(let i=0;i<=12;i++){const a=h-1.75+i*3.5/12;col([c[0]+Math.cos(a)*12,c[1],c[2]+Math.sin(a)*12],6,.36)}
  const ring=new THREE.RingGeometry(11.4,12.6,64,1,-1.8-h,3.6);const ex=new THREE.Shape();ex.absarc(0,0,12.6,-1.82,1.82,false);ex.absarc(0,0,11.4,1.82,-1.82,true);const e=new THREE.ExtrudeGeometry(ex,{depth:.8,bevelEnabled:true,bevelSize:.1,bevelThickness:.1,bevelSegments:2,curveSegments:48});e.rotateX(Math.PI/2);M.makeRotationY(-h).setPosition(c[0],c[1]+6.9,c[2]);G.add(e,M,2,8)}
 const gm=G.mesh(mat);root.add(gm);
 root.userData.update=cam=>{for(const c of chunks){const d=c.p.distanceTo(cam);if(c.b){c.b[0].visible=d<75;c.b[1].visible=d>=75&&d<330}c.g.children[0].castShadow=d<75}};
 return root}
// ---------- water ----------
export function buildWater(scene){const L=T.lake;
 const g=new THREE.CircleGeometry(260,96).rotateX(-Math.PI/2);const m=patch(new THREE.MeshStandardMaterial({color:0x0b2a2a,roughness:.06,metalness:0,transparent:true,envMapIntensity:1.5}),{key:'lake',time:1,fp:'uniform sampler2D uRockN;uniform float dummy;',
  color:`float dep=max(0.,-texture2D(uLM,vWP.xz/1440.+.5).b);vec3 wc=mix(vec3(.10,.20,.15),vec3(.010,.060,.062),1.-exp(-dep*.55));diffuseColor=vec4(wc,smoothstep(0.,1.5,dep)*.93);float fo=smoothstep(.55,.0,dep+.18*sin(uTime*1.1+vWP.x*.5+vWP.z*.4));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.55,.52),fo*.3);`,
  normal:`{float dd=length(vWP-cameraPosition);vec2 a=texture2D(uRockN,vWP.xz*.045+uTime*vec2(.006,.004)).xy-.5,b=texture2D(uRockN,vWP.zx*.11-uTime*vec2(.011,.007)).xy-.5,c=texture2D(uRockN,vWP.xz*.31+uTime*vec2(.02,-.013)).xy-.5;vec2 q=(a*.10+b*.09+c*.07*(1.-smoothstep(20.,90.,dd)))*.8;normal=normalize(mat3(viewMatrix)*normalize(vec3(q.x,1.,q.y)));}`});
 const w=new THREE.Mesh(g,m);w.position.set(L.x,0,L.z);w.receiveShadow=true;scene.add(w);
 // waterfalls: climb steepest ascent from candidate pools, keep the most dramatic
 const trace=(x,z,maxH)=>{const P=[];for(let i=0;i<220;i++){const h=hAt(x,z);if(dAt(x,z)<11||h>maxH||T.pillars.some(p=>Math.hypot(p.x-x,p.z-z)<p.r*1.7))break;P.push([x,h,z]);const g=grad(x,z,4),l=Math.hypot(...g);if(l<.03&&i>5)break;x+=g[0]/(l||1)*2;z+=g[1]/(l||1)*2}return P};
 const cand=[];const score=P=>{if(P.length<12)return 0;return P[P.length-1][1]-P[0][1]+0};
 for(let a=0;a<6.28;a+=.09){let r=20;while(r<150&&hAt(L.x+Math.cos(a)*r,L.z+Math.sin(a)*r)<.3)r+=1;cand.push(trace(L.x+Math.cos(a)*r,L.z+Math.sin(a)*r,190))}
 cand.sort((a,b)=>score(b)-score(a));const pick=[cand[0]];const more=[];const rr=rng(5);for(let i=0;i<500;i++){const x=(rr()-.5)*900,z=(rr()-.5)*900,h=hAt(x,z);if(h>70||h<2)continue;const P=trace(x,z,h+260);if(P.length>25)more.push(P)}more.sort((a,b)=>score(b)/b.length-score(a)/a.length);for(const P of more){if(pick.length>=6)break;if(pick.every(q=>Math.hypot(q[0][0]-P[0][0],q[0][2]-P[0][2])>150))pick.push(P)}
 const Ps=[],uv=[],sl=[],ix=[];let c=0;const falls=[];
 for(const P0 of pick){const P=P0.slice().reverse();if(P.length<3)continue;let v=0,ms=0,mi=0;for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,st=(a[1]-b[1])/l,w=lerp(1.6,4.6,smooth(0,.7,i/P.length));if(i)v+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]);if(st>ms)ms=st;
   for(let k=0;k<5;k++){const q=(k/4*2-1)*w,x=P[i][0]-dz/l*q,z=P[i][2]+dx/l*q;Ps.push(x,Math.max(hAt(x,z),P[i][1]-.8)+.5*(1-Math.abs(q/w)**3)+.02,z);uv.push(k/4,v);sl.push(smooth(.25,1.1,st))}
   if(i)for(let k=0;k<4;k++){const q=c+(i-1)*5+k;ix.push(q,q+1,q+5,q+1,q+6,q+5)}}c+=P.length*5;const e=P[P.length-1],mid=P[P.length*.6|0];falls.push({p:new THREE.Vector3(...e),top:P[0][1],mid:new THREE.Vector3(...mid)})}
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(Ps,3));fg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));fg.setAttribute('aS',new THREE.Float32BufferAttribute(sl,1));fg.setIndex(ix);fg.computeVertexNormals();
 const fm=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.25,transparent:true,side:THREE.DoubleSide,depthWrite:false}),{key:'fall',time:1,vp:'attribute float aS;varying float vS;varying vec2 vU;',vb:'vS=aS;vU=uv;',fp:'varying float vS;varying vec2 vU;uniform sampler2D uRock;float ff;',
  color:`float sp=mix(2.2,9.,vS);float a=texture2D(uRock,vec2(vU.x*.9,(vU.y-uTime*sp)*.035)).a,b=texture2D(uRock,vec2(vU.x*1.7+.3,(vU.y-uTime*sp*1.35)*.06)).a,d=texture2D(uRock,vec2(vU.x*3.1,(vU.y-uTime*sp*.8)*.02+.5)).a;ff=clamp(a*.9+b*.7+d*.5-.62,0.,1.);float e=1.-pow(abs(vU.x*2.-1.),2.5);float wh=mix(smoothstep(.55,1.,ff)*.6,smoothstep(.02,.62,ff),vS);
  diffuseColor.rgb=mix(vec3(.05,.12,.11),vec3(.86,.92,.95),wh);diffuseColor.a=clamp(e*1.6,0.,1.)*mix(.72,clamp(.38+ff*1.1,0.,1.),vS);`,rough:'roughnessFactor=mix(.08,.6,vS);',normal:'normal=normalize(normal+vec3((ff-.4)*.5,0.,0.));'});
 const f=new THREE.Mesh(fg,fm);f.renderOrder=2;scene.add(f);
 // spray + valley mist: soft billboards
 const N=falls.length*9+46,ip=new Float32Array(N*4),ii=new Float32Array(N*2);let k=0;const r=rng(8);falls.forEach(F=>{for(let i=0;i<9;i++){const t=i<5?0:(i-4)/5;ip.set([lerp(F.p.x,F.mid.x,t)+(r()-.5)*7,lerp(F.p.y,F.mid.y,t)+2+r()*4,lerp(F.p.z,F.mid.z,t)+(r()-.5)*7,7+r()*7],k*4);ii.set([r(),.21],k*2);k++}});
 while(k<N){const x=(r()-.5)*1150,z=(r()-.5)*1150,h=hAt(x,z);if(h>130)continue;ip.set([x,h+16+r()*34,z,70+r()*80],k*4);ii.set([r(),.17],k*2);k++}
 const mg=new THREE.InstancedBufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));mg.setIndex([0,1,2,0,2,3]);mg.setAttribute('ip',new THREE.InstancedBufferAttribute(ip,4));mg.setAttribute('ii',new THREE.InstancedBufferAttribute(ii,2));mg.instanceCount=N;
 const mm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.uTime,uRock:U.uRock,uLM:U.uLM},vertexShader:`attribute vec4 ip;attribute vec2 ii;varying vec2 q;varying float A,S,Lt;varying vec3 W;uniform sampler2D uLM;uniform float uTime;void main(){q=position.xy;{vec4 lm=texture2D(uLM,ip.xz/1440.+.5);Lt=mix(.42,.95,smoothstep(lm.r-8.,lm.r+10.,ip.y));}S=ii.x;vec3 c=ip.xyz+vec3(sin(uTime*.05+ii.x*20.)*ip.w*.12,0.,0.);vec4 v=viewMatrix*vec4(c,1.);float d=-v.z;v.xy+=q*ip.w*vec2(1.25,ii.y>.2?1.:.42);W=c-cameraPosition;A=ii.y*smoothstep(ip.w*.25,ip.w*1.5,d);gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying vec2 q;varying float A,S,Lt;varying vec3 W;uniform float uTime;uniform sampler2D uRock;${FOG}void main(){float r=1.-smoothstep(.0,1.,length(q));float n=texture2D(uRock,q*.16+S+uTime*.004).a*.7+texture2D(uRock,q*.35-S-uTime*.007).a*.4;float a=r*r*smoothstep(.15,.85,n+r*.3)*A*1.7;gl_FragColor=vec4(mix(vec3(.95,.97,1.)*Lt,airlight(normalize(W)),haze(W,.00105,cameraPosition)),a);}`});
 const mi=new THREE.Mesh(mg,mm);mi.frustumCulled=false;mi.renderOrder=5;scene.add(mi);return{falls,lake:new THREE.Vector3(L.x,0,L.z)}}
