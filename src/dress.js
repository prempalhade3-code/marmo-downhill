// Scenery for everything ground.js scatters: rock, gravel, mud, timber and broken masonry, all sitting on the real treads.
import * as THREE from 'three';
import {sectors} from './woods.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {clamp,lerp,smooth,rng,noise2,noise3} from './util.js';
import {R,DS,RISER,at,pointAt,treadY,stepIndex} from './route.js';
import {T,hAt,dAt} from './terrain.js';
import {U,patch} from './gfx.js';
import {GR} from './ground.js';
import {Wood,barkMat} from './forest.js';
const V3=THREE.Vector3;
// a sheet that follows every tread and riser between two stations
export class Sheet{constructor(){this.p=[];this.u=[];this.a=[];this.i=[];this.c=0}
 lay(s0,s1,l0,l1,M,fn,lift=.006){s0=Math.max(.5,s0);s1=Math.min(R.L-.5,s1);let prev=null;const row=(s,y,k)=>{const w=at(R.hw,s)-.02,ids=[];for(let m=0;m<=M;m++){const l=clamp(lerp(l0,l1,m/M),-w,w),p=pointAt(s,l);this.p.push(p[0],y,p[2]);this.u.push(l,s);this.a.push(...fn(s,l,k));ids.push(this.c++)}if(prev)for(let m=0;m<M;m++)this.i.push(prev[m+1],ids[m+1],ids[m],prev[m+1],ids[m],prev[m]);prev=ids};
  for(let n=stepIndex(s0);n<=stepIndex(s1);n++){const a=Math.max(s0,n?R.edges[n-1]:0),b=Math.min(s1,R.edges[n]??R.L),y=R.top-n*RISER+lift;const k=Math.max(1,Math.ceil((b-a)/.45));for(let i=0;i<=k;i++)row(lerp(a-.012+lift*.5,b-.004,i/k),y,0);if(b<s1-.01){row(b+lift*.7,y-.03,1);row(b+lift*.7,y-RISER,1)}}}
 geo(n=4,name='aD'){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute(name,new THREE.Float32BufferAttribute(this.a,n));g.setIndex(this.i);g.computeVertexNormals();g.computeBoundingSphere();return g}}
const solidC=(g,c)=>{const n=g.attributes.position.count,q=new Float32Array(n*3);for(let i=0;i<n;i++)q.set(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(q,3));return g};
export function dress(scene,{put,G,rockMat,marble}){const r=rng(808),q=new THREE.Quaternion(),E=(a,b,c)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(a,b,c,'YXZ'));
 // clusters of river-dark pebbles and of sharp limestone splinters
 const cluster=(n,rad,sharp,sd)=>{const Q=rng(sd),gs=[];for(let i=0;i<n;i++){const s=(.010+Q()*Q()*.026),g=sharp?new THREE.TetrahedronGeometry(s*1.5,0):new THREE.IcosahedronGeometry(s,1);const P=g.attributes.position;for(let k=0;k<P.count;k++){const x=P.getX(k),y=P.getY(k),z=P.getZ(k),m=1+noise3(x*60+i,y*60,z*60)*.4;P.setXYZ(k,x*m*1.25,y*m*.72,z*m)}g.computeVertexNormals();const a=Q()*6.283,d=Math.sqrt(Q())*rad;g.rotateY(Q()*6).translate(Math.cos(a)*d,s*.42,Math.sin(a)*d);g.deleteAttribute('uv');const v=.62+Q()*.6;solidC(g,sharp?[.52*v,.50*v,.45*v]:[.30*v,.28*v,.24*v]);gs.push(g)}return mergeGeometries(gs)};
 const gm=patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),{key:'peb',fp:'uniform sampler2D uRock;',color:'diffuseColor.rgb*=.6+.8*texture2D(uRock,vWP.xz*3.).a;'});
 // broken pieces of rail and coping
 const block=(w,h,d,sd)=>{const g=new THREE.BoxGeometry(w,h,d,4,3,4),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),n=1+noise3(x*4+sd,y*4,z*4)*.22-.10*Math.max(0,(Math.abs(x)/w+Math.abs(y)/h+Math.abs(z)/d)*2-2.1);P.setXYZ(i,x*n,y*n,z*n)}g.computeVertexNormals();const a=new Float32Array(P.count*4);for(let i=0;i<P.count;i++)a.set([sd,2,.9,0],i*4);g.setAttribute('aI',new THREE.BufferAttribute(a,4));return g};
 Object.assign(G,{peb0:[cluster(20,.42,0,3),gm,48,0],peb1:[cluster(17,.36,1,4),gm,48,0],peb2:[cluster(9,.5,0,5),gm,36,0],block0:[block(.55,.34,.40,1),marble,140,1],block1:[block(.95,.20,.38,2),marble,140,1],block2:[block(.36,.46,.36,3),marble,140,1]});
 const deck=(s,l)=>{const p=pointAt(s,l);return[p[0],treadY(s),p[2]]};
 for(const o of[...GR.solid,...GR.bump])if(o.rock){const p=deck(o.s0,o.l0),k=o.r/.86;if(o.r>.10)put('rock'+(r()*3|0),p[0],p[1]+o.r*.28,p[2],k,r()*6.28,null,r()*.7);else put('rock'+(r()*3|0),p[0],p[1]+o.r*.4,p[2],k,r()*6.28,null,r()*1.5);
  if(o.r>.2)for(let i=0;i<4;i++){const a=r()*6.28,d=o.r*(1.0+r()*.5),l=o.l0+Math.sin(a)*d,w=at(R.hw,o.s0);if(Math.abs(l)<w-.05){const c=deck(o.s0+Math.cos(a)*d,l);put(r()<.5?'peb1':r()<.5?'fern':'sprout',c[0],c[1],c[2],r()<.5?.3:.22+r()*.2,r()*6.28,r()<.5?null:[.7,.95,.5])}}}
 // the fan of gravel under each fall, thinning toward the open side; the scar and boulders above it
 for(const f of GR.falls){const w=at(R.hw,f.s);for(let i=0;i<120;i++){const s=f.s-5+r()*12,l=f.sd*(w-.1-Math.pow(r(),1.5)*w*1.3),p=deck(s,l);put(r()<.65?'peb1':'peb0',p[0],p[1]+.002,p[2],.7+r()*.7,r()*6.28,null)}
  for(let i=0;i<11;i++){const s=f.s-6+r()*12,p=pointAt(s,f.sd*(w+1.6+r()*7)),k=.35+Math.pow(r(),2)*1.7;if(dAt(p[0],p[2])>k*.95+.5)put('rock'+(r()*3|0),p[0],hAt(p[0],p[2])+k*.2,p[2],k,r()*6.28,null,r())}}
 for(let s=3;s<R.L-4;s+=.8){const w=at(R.hw,s);if(r()<.55){const l=(r()<.5?-1:1)*(w-.05-Math.pow(r(),3)*w*.95),p=deck(s,l);put(r()<.6?'peb2':r()<.5?'peb0':'peb1',p[0],p[1],p[2],.6+r()*.6,r()*6.28,null)}}
 // where a length of balustrade is gone, some of it is still lying about
 for(let i=8;i<R.N-8;i++)for(const[A,sd]of[[R.railL,-1],[R.railR,1]])if(A[i]===1&&A[i+1]===0||A[i]===0&&A[i+1]===1){const s=i*DS;for(let k=0;k<4;k++){const S=s+(A[i]?1:-1)*(.3+k*.8+r()),e=k%2?-.35-r()*.3:.9+r()*2,w=at(R.hw,S),p=pointAt(S,sd*(w+(e>0?e:e)));const y=e>0?hAt(p[0],p[2])+.1:treadY(S)+.12;if(e>0&&Math.abs(y-p[1])>6)continue;put('block'+(k%3),p[0],y,p[2],.7+r()*.5,0,null,0,E((r()-.5)*.8,r()*6,(r()-.5)*.8))}}
 // ---- heavy limbs down across the stone
 const W=new Wood(),bark=barkMat();for(const o of GR.solid)if(o.wood){const P=[],rr=[],m=12;for(let j=0;j<=m;j++){const t=j/m,s=lerp(o.s0,o.s1,t),l=lerp(o.l0,o.l1,t),p=pointAt(s,l),w=at(R.hw,s),i=Math.round(s/DS),rl=(o.sd<0?R.railL:R.railR)[i],lift=Math.abs(l)>w?(rl===1?1.12:rl===2?.80:.1):(rl?(rl===1?1.1:.8)*smooth(w-1.9,w,Math.abs(l)):0);P.push(new V3(p[0],Math.max(treadY(s-.15),treadY(s))+o.r*.72+lift+.05*Math.abs(noise2(j*.8,s)),p[2]));rr.push(o.r*(1.18-.62*t)*(1+.12*noise2(j*1.3,s)))}
  {const a=pointAt(o.s0-.6,o.l0+o.sd*3.4);P.unshift(new V3(a[0],Math.max(hAt(a[0],a[2])+.3,P[0].y-1.4),a[2]));rr.unshift(o.r*1.35)}W.tube(P,rr,9);
  for(let k=0;k<7;k++){const j=3+(r()*9|0),p=P[j],a=r()*6.28,L=.5+r()*1.0,up=.3+r()*.8,e=new V3(p.x+Math.cos(a)*L,p.y+up*L,p.z+Math.sin(a)*L);W.tube([p,p.clone().lerp(e,.5).add(new V3((r()-.5)*.15,.05,(r()-.5)*.15)),e],[rr[j]*.42,rr[j]*.26,.008],5)}
  for(let k=0;k<26;k++){const t=r(),s=lerp(o.s0,o.s1,t)+(r()-.5)*2.2,l=lerp(o.l0,o.l1,t)+(r()-.5)*1.6,w=at(R.hw,s);if(Math.abs(l)>w-.05)continue;const p=deck(s,l);put(k<7?'bark':k<13?'twig0':'leaf0',p[0],p[1]+.004,p[2],.7+r()*.7,r()*6.28,k<7?null:k<13?[1,1,1]:[.28,.15,.05])}}
 for(const o of GR.bump)if(o.stick){const P=[];for(let j=0;j<=6;j++){const t=j/6,s=lerp(o.s0,o.s1,t),p=deck(s,clamp(lerp(o.l0,o.l1,t),-at(R.hw,s)+.1,at(R.hw,s)-.1));P.push(new V3(p[0],p[1]+o.r*.8+.02*Math.sin(j*1.7),p[2]))}W.tube(P,P.map((_,j)=>o.r*(1.1-.6*j/6)),6)}
 {const m=new THREE.Mesh(W.geo(),bark);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
 // ---- mud, and the pale dust that rockfall leaves
 const S=new Sheet();for(const z of GR.zones)S.lay(z.s-z.a*1.15,z.s+z.a*1.15,z.l-z.b*1.2,z.l+z.b*1.2,16,(s,l)=>{const a=(s-z.s)/z.a,b=(l-z.l)/z.b;return[Math.sqrt(a*a+b*b)+.22*noise2(s*.9+z.s,l*.9),z.k==='mud'?1:0]},.007);
 // drifts of soil caught in the inner edge, all the way down
 for(let s=6;s<R.L-60;s+=14+r()*22){const sd=r()<.5?-1:1,w=at(R.hw,s),a=2+r()*4,b=.5+r()*.8;S.lay(s-a,s+a,sd*(w-b*1.2),sd*w,6,(x,l)=>[Math.hypot((x-s)/a,(l-sd*w)/b)*.9+.3*noise2(x*1.3,l*2),.5],.005)}
 const mm=patch(new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:THREE.DoubleSide}),{key:'mud',vp:'attribute vec2 aD;varying vec2 vD;varying vec2 vU;',vb:'vD=aD;vU=uv;',fp:'varying vec2 vD,vU;uniform sampler2D uRock,uRockN,uWea;float wm;',color:`float n=texture2D(uRock,vWP.xz*.55).a,n2=texture2D(uWea,vWP.xz*1.3).a;float a=smoothstep(1.02,.62,vD.x+(n-.5)*.7);wm=step(.75,vD.y);float tr=smoothstep(.05,.0,abs(abs(vU.x-floor(vU.x/1.7+.5)*1.7)-.12-.05*sin(vU.y*.7)))*wm;vec3 mud=mix(vec3(.040,.026,.015),vec3(.105,.070,.040),n*.6+n2*.4)*(1.-.35*tr);vec3 dst=mix(vec3(.34,.32,.27),vec3(.50,.47,.40),n);vec3 soil=mix(vec3(.055,.040,.024),vec3(.13,.095,.055),n2);diffuseColor=vec4(vD.y>.75?mud:vD.y>.25?soil:dst,a*(vD.y>.75?.96:vD.y>.25?.80:.42*smoothstep(.3,.7,n2)));`,rough:'roughnessFactor=mix(.95,mix(.18,.55,n2),wm);',normal:'{vec2 q=(texture2D(uRockN,vWP.xz*.9).xy-.5)*mix(.5,1.3,wm);normal=normalize(normal+mat3(viewMatrix)*vec3(q.x,0.,q.y));}'});
 const me=new THREE.Mesh(S.geo(2),mm);me.receiveShadow=true;me.renderOrder=.9;sectors(scene,me,90);
}
