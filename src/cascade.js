// The great cascade: a mountain stream drops in three leaps, floods a basin beside the stairs, runs across the
// treads and goes over the far edge into the valley.
import * as THREE from 'three';
import {clamp,lerp,smooth,rng,noise2} from './util.js';
import {R,at,pointAt,treadY,stepIndex} from './route.js';
import {T,hAt} from './terrain.js';
import {U,patch,FOG} from './gfx.js';
import {flow} from './ground.js';
const V3=THREE.Vector3;
// shared shader for broken, falling water. aF = across(0-1), metres along the flow, steepness, sheet seed
export const torrentMat=()=>torrentMat.m||=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.3,transparent:true,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:1.2}),{key:'torrent',time:1,vp:'attribute vec4 aF;varying vec4 vF;',vb:'vF=aF;',fp:'varying vec4 vF;uniform sampler2D uRock,uRockN;float ff,wh;',
 color:`float st=vF.z,sp=mix(1.7,8.5,st),v=vF.y-uTime*sp;vec2 x=vec2(vF.x*1.0+vF.w*.37,0.);float wob=(texture2D(uRock,vec2(vF.x*.7+vF.w,v*.012)).a-.5)*.10;
 float a=texture2D(uRock,vec2(vF.x*1.6+wob+vF.w,v*mix(.10,.028,st))).a,b=texture2D(uRock,vec2(vF.x*4.1-wob+.3+vF.w,v*mix(.17,.040,st)*1.3)).a,d=texture2D(uRock,vec2(vF.x*9.+vF.w*3.,v*mix(.3,.055,st))).a;
 ff=clamp(a*.75+b*.65+d*.45-.50,0.,1.);float e=min(vF.x,1.-vF.x)*2.;float ed=smoothstep(0.,.42,e+(a-.55)*.55*st+(b-.5)*.18);
 wh=mix(smoothstep(.42,.80,ff),smoothstep(.0,.42,ff)*.9+.1,st);vec3 deep=vec3(.035,.085,.075);diffuseColor.rgb=mix(deep,vec3(.88,.94,.96),wh);diffuseColor.a=ed*mix(.74,clamp(.42+ff*1.25,0.,1.),st);`,
 rough:'roughnessFactor=mix(.05,.55,wh);',normal:'{vec2 q=(texture2D(uRockN,vec2(vF.x*1.7+vF.w,(vF.y-uTime*mix(1.7,8.5,vF.z))*.09)).xy-.5);normal=normalize(normal+mat3(viewMatrix)*vec3(q.x,0.,q.y)*.9);}',
 post:'reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.34,.40,.44)*wh;'});
export class Torrent{constructor(){this.p=[];this.f=[];this.i=[];this.c=0}
 // P: [x,y,z,half width,rx,rz] ; steepness from the drop itself
 sheet(P,seed,M=8,bulge=.25){let v=0;for(let i=0;i<P.length;i++){const p=P[i],a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[2]-a[2])||.01,st=smooth(.45,1.7,(a[1]-b[1])/l);if(i)v+=Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2]);for(let m=0;m<=M;m++){const q=m/M*2-1,o=bulge*(1-q*q)*st+.10*noise2(m*.9+seed*7,v*.18)*st,nx=p[6]||0,nz=p[7]||0;this.p.push(p[0]+p[4]*q*p[3]+nx*o,p[1]+(p[8]?.06*(1-q*q):0),p[2]+p[5]*q*p[3]+nz*o);this.f.push(m/M,v,st,seed)}if(i)for(let m=0;m<M;m++){const k=this.c+(i-1)*(M+1)+m;this.i.push(k,k+M+1,k+1,k+1,k+M+1,k+M+2)}}this.c+=P.length*(M+1)}
 mesh(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('aF',new THREE.Float32BufferAttribute(this.f,4));g.setIndex(this.i);g.computeVertexNormals();const m=new THREE.Mesh(g,torrentMat());m.renderOrder=2;m.frustumCulled=false;return m}}
// densify a (b,y,w) profile with a smooth curve
const curve=(K,n)=>{const c=new THREE.CatmullRomCurve3(K.map(k=>new V3(...k)),false,'centripetal');return c.getPoints(n)};
export function buildCascade(scene,put){const H=T.hero;if(!H)return{spl:[],falls:[]};const s0=H.s+1,h=at(R.h,s0),X=at(R.x,s0),Z=at(R.z,s0),Y=at(R.y,s0),w=at(R.hw,s0),sd=H.side,c=Math.cos(h),s=Math.sin(h),ox=-s*sd,oz=c*sd,r=rng(616),tt=new Torrent();
 // a = along the stairs, b = out from their edge
 const F=(a,b,y)=>{const n=smooth(7,1.5,b),p=n>0?pointAt(s0+a,sd*(w+b)):null,x=X+c*a+ox*(w+b),z=Z+s*a+oz*(w+b),yy=lerp(Y,at(R.y,s0+a),n)+y;return[n>0?lerp(x,p[0],n):x,yy,n>0?lerp(z,p[2],n):z]};
 const run=(K,a0,seed,k=1,n=70,M=10)=>{tt.sheet(curve(K,n).map(q=>{const p=F(a0+(k<1?noise2(q.x*.2,seed*9)*1.2:noise2(q.x*.09,seed)*.8),q.x,q.y),L=F(a0+1,q.x,q.y);return[...p,q.z*k,c,s,-ox,-oz,q.x<8?1:0]}),seed,M)};
 const main=[[27,35.0,2.4],[24.6,35.7,2.7],[23.4,35.3,2.9],[22.4,32.6,3.0],[21.8,29.5,3.2],[21.4,27,3.8],[21.0,25.0,4.6],[19,24.75,4.6],[17.0,24.0,3.9],[15.9,22.2,3.8],[15.2,17.5,4.2],[14.7,12.6,4.9],[14.3,10.7,5.8],[12.4,10.45,5.6],[10.6,9.9,5.0],[9.7,8.3,5.0],[9.1,4.6,5.5],[8.7,1.4,6.2],[8.0,.80,6.6],[6,.62,6.2],[4,.46,5.2],[2,.36,4.2],[.8,.32,3.5],[.1,.30,3.2],[-.5,.17,3.0],[-1.3,.05,2.7]];
 run(main,0,.13,1,150,14);run(main.slice(1,19).map(k=>[k[0]-.25,k[1]+.05,k[2]*.62]),-.6,.57,1,100,8);
 for(let i=0;i<9;i++){const a=(i%2?1:-1)*(5.5+r()*9),t=i%3,K=t===0?[[24,35.4,.25],[22.4,33,.3],[21.9,29,.45],[21.4,25,.7]]:t===1?[[17,24.2,.25],[15.8,21.5,.3],[15.1,16,.4],[14.4,10.8,.7]]:[[10.8,10.2,.3],[9.6,8,.35],[9,4,.45],[8.5,.9,.7]];run(K,a,1.1+i*.31,.9+r()*.9,26,4)}
 // over the edge on the valley side
 const e=H.s+H.len,he=at(R.h,e),eo=[Math.sin(he)*sd,-Math.cos(he)*sd],we=at(R.hw,e),G=(a,b,y)=>{const p=pointAt(e+a,-sd*(we+b));return[p[0],at(R.y,e+a)+y,p[2]]};
 const foot=(()=>{const p=G(-1,3.4,0);return hAt(p[0],p[2])-at(R.y,e)})(),D=Math.min(-4,foot);const out=[[-2.2,.05,2.0],[-1.0,.08,2.3],[-.1,.27,2.5],[.45,.24,2.6],[.9,-.15,2.6],[1.6,-1.6,2.6],[2.2,-3.8,2.7],[2.7,D*.7,2.9],[3.3,D+.25,3.4],[5.2,D-.4,3.2]];
 for(const[a0,k,seed]of[[-1.2,1,.23],[-.9,.6,.71]])tt.sheet(curve(out,60).map(q=>{const p=G(a0+noise2(q.x*.5,seed*5)*.3,q.x,q.y);return[...p,q.z*k,Math.cos(he),Math.sin(he),eo[0],eo[1],0]}),seed,10,.2);
 scene.add(tt.mesh());
 // ---- rock dressing: ledges, boulders in the basin, green things that like the spray
 const B=(a,b,y,k)=>{const p=F(a,b,y),g=hAt(p[0],p[2]);if(b>9&&Math.abs(a)<7)return;put('rock'+(r()*3|0),p[0],b<9?Math.min(p[1],g+.5):g-k*.15,p[2],k,r()*6.28,null,r()*.8)};
 for(let i=0;i<46;i++){const t=i%4,a=(r()<.5?-1:1)*(4.6+r()*12),q=t===0?[22.6+r()*2,42.4-r()*4]:t===1?[20-r()*3,24.6]:t===2?[13.5-r()*3,10.4]:[8.5-r()*4,.4];B(a,q[0],q[1],.7+r()*1.9)}
 for(let i=0;i<13;i++){const a=(r()-.5)*11;B(a,3.2+r()*5,.35,.28+r()*.5)}for(const a of[-6,6.6])for(let i=0;i<4;i++)B(a+(r()-.5)*1.5,1.6+i*1.5,.5,.9+r()*.5);
 for(let i=0;i<90;i++){const t=i%3,a=(r()<.5?-1:1)*(5+r()*11),q=t===0?[8.3-r()*5,.3]:t===1?[13.8-r()*3.4,10.3]:[20.5-r()*3.6,24.5],p=F(a,q[0],q[1]);put(r()<.6?'fern':r()<.6?'taro':'reed',p[0],hAt(p[0],p[2])-.05,p[2],.7+r()*1.1,r()*6.28,[.55+r()*.3,.85+r()*.3,.5])}
 // ---- where water strikes: [x,y,z,spread,strength]
 const spl=[];const S=(p,rad,k)=>spl.push([...p,rad,k]);for(let i=-2;i<=2;i++){S(F(i*2.2,21.2,25),1.6,1);S(F(i*2.4,14.5,10.8),1.8,1);S(F(i*2.7,8.7,.9),1.9,1.1)}for(let i=0;i<5;i++)S(F((i-2)*1.4,.2,.35),.7,.5);for(let i=-2;i<=2;i++)S(G(-1+i*1.2,3.2,D+.4),1.1,1);
 for(let n=stepIndex(H.s);n<stepIndex(H.s+H.len);n++){const st=R.edges[n];for(let l=-H.hw;l<H.hw;l+=.55)if(flow(st,l)[0]>.5&&r()<.75){const p=pointAt(st+.05,l);S([p[0],treadY(st+.1)+.03,p[2]],.32,.22)}}
 const a=F(0,8.5,1),b=F(0,15,14),d=G(0,3,D);return{spl,falls:[{p:new V3(...a),top:Y+35,mid:new V3(...b),big:0},{p:new V3(...d),top:Y,mid:new V3(...G(0,1.5,-2)),big:0}],c:new V3(...F(3,6,3)),basin:F(0,5,.6)}}
