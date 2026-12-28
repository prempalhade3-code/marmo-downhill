// Predictive world streaming. Everything placed in the world is registered here once, hashed into a coarse grid,
// put on the graphics card before it can come into view, and switched on at a distance where it still has no visible size.
import * as THREE from 'three';
import {clamp,lerp} from './util.js';
import {R,pointAt} from './route.js';
const CS=64,V3=THREE.Vector3;
export const bytes=m=>{let n=0;const a=x=>{if(x)n+=x.count*x.itemSize*4};for(const k in m.geometry.attributes)a(m.geometry.attributes[k]);if(m.geometry.index)n+=m.geometry.index.count*(m.geometry.index.array.BYTES_PER_ELEMENT||4);if(m.isInstancedMesh){a(m.instanceMatrix);a(m.instanceColor)}return n};
const drop=function(){this.array=new this.array.constructor(0)};
export class Stream{
 constructor(r){this.r=r;this.items=[];this.fixed=[];this.hash=[new Map(),new Map()];this.R=[0,0];this.act=new Set();this.wait=0;this.total=0;this.sent=0;this.late=0;this.lateLog=[];this.last=new V3(1e9,0,0);this.pred=[];this.tick=0;this.horizon=6;this.pos=new V3();
  this.ws=new THREE.Scene();this.ws.matrixWorldAutoUpdate=false;this.ws.overrideMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,depthWrite:false,depthTest:false});this.wc=new THREE.PerspectiveCamera(1,1,.1,1);this.wc.position.set(0,-9e4,0);this.wc.updateMatrixWorld();this.wt=new THREE.WebGLRenderTarget(4,4,{depthBuffer:true})}
 // o: mesh | far (metres to the surface of the bounding sphere) | lod(d) | geos: every geometry the mesh may switch to
 add(m,far,lod=null,geos=null,c=null,rad=0){if(!c){const b=m.isInstancedMesh?(m.boundingSphere||(m.computeBoundingSphere(),m.boundingSphere)):(m.geometry.boundingSphere||(m.geometry.computeBoundingSphere(),m.geometry.boundingSphere));c=b.center;rad=b.radius}
  const o={m,far,lod,geos,c,r:rad,ready:false,by:bytes(m),d:0,t:0};m.visible=false;m.userData.st=1;m.matrixAutoUpdate=false;m.updateMatrix();const k=far>200?1:0;this.R[k]=Math.max(this.R[k],far+rad);const h=this.hash[k],q=Math.floor(c.x/CS)*4096+Math.floor(c.z/CS);(h.get(q)||h.set(q,[]).get(q)).push(o);this.items.push(o);return o}
 // things that are drawn whenever they are in frame, whatever the distance
 base(root,still=false){root.traverse(m=>{if(m.isMesh&&!m.userData.st){m.userData.st=1;this.fixed.push(m);if(still){m.matrixAutoUpdate=false;m.updateMatrix()}else m.userData.keep=1}})}
 // before the first ride: everything that is always drawn, then all that the first stretch needs
 async load(pts,tick){let n=0,t=performance.now();const L=[...this.fixed.filter(m=>!m.isSkinnedMesh),...this.items.filter(o=>pts.some(p=>this.gap(o,p)<o.far))];for(const o of L){o.m?this.prep(o):this.send(o,o.userData.geos);if(performance.now()-t>24){await tick(n/L.length);t=performance.now()}n++}
  // a quick machine takes the rest of the world now as well; a slow one goes on while riding, nearest deadline first
  const t1=performance.now();for(const o of this.items){if(performance.now()-t1>1500)break;this.prep(o);if(performance.now()-t>24){await tick(1);t=performance.now()}}}
 // draw one of every kind of material once, light and shadow, so no program is built during play
 compile(scene,draw){const seen=new Set(),back=[],keep=this.root.children;this.root.children=this.items.map(o=>o.m);scene.traverse(m=>{if(!m.isMesh)return;const k=[m.material.uuid,m.isInstancedMesh?1:0,m.instanceColor?1:0,m.receiveShadow,m.isSkinnedMesh?1:0].join();if(seen.has(k))return;seen.add(k);for(let p=m;p&&p!==scene;p=p.parent){back.push([p,p.visible,p.frustumCulled,p.castShadow]);p.visible=true}m.frustumCulled=false;if(!m.material.transparent&&!m.material.isShaderMaterial)m.castShadow=true});for(const m of this.root.children)if(!back.some(b=>b[0]===m))m.visible=false;draw();this.root.children=keep;for(const[p,v,f,c]of back.reverse()){p.visible=v;p.frustumCulled=f;p.castShadow=c}return seen.size}
 *near(p,pad=0){for(let k=0;k<2;k++){const R=this.R[k]+pad,h=this.hash[k],n=Math.ceil(R/CS),x=Math.floor(p.x/CS),z=Math.floor(p.z/CS),lim=(R+CS*1.5)**2;for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){if((a*a+b*b)*CS*CS>lim)continue;const l=h.get((x+a)*4096+z+b);if(l)yield*l}}}
 gap(o,p){const a=o.c.x-p.x,b=o.c.y-p.y,c=o.c.z-p.z;return Math.sqrt(a*a+b*b+c*c)-o.r}
 // send one object's buffers to the graphics card without showing it
 send(m,geos){const v=m.visible,f=m.frustumCulled,g=m.geometry,n=m.isInstancedMesh?m.count:0;m.visible=true;m.frustumCulled=false;if(m.isInstancedMesh)m.count=Math.min(1,m.count)||1;this.ws.children=[m];const p=this.r.getRenderTarget(),au=this.r.shadowMap.autoUpdate;this.r.shadowMap.autoUpdate=false;this.r.setRenderTarget(this.wt);for(const q of geos||[g]){m.geometry=q;this.r.render(this.ws,this.wc)}this.r.setRenderTarget(p);this.r.shadowMap.autoUpdate=au;m.geometry=g;m.visible=v;m.frustumCulled=f;if(n)m.count=n;this.ws.children=[]}
 prep(o){if(o.ready)return 0;o.ready=true;this.wait--;this.sent+=o.by;this.send(o.m,o.geos);return o.by}
 // the renderer only ever walks the objects that are switched on, not the whole world
 seal(scene){this.root=new THREE.Group();this.root.matrixAutoUpdate=false;const s=new Set(this.items.map(o=>o.m));scene.children=scene.children.filter(m=>!s.has(m));for(const m of s){m.parent=this.root;m.updateMatrixWorld(true)}this.root.children=[];scene.add(this.root);
  this.wait=this.items.length;this.total=this.items.reduce((a,o)=>a+o.by,0);
  // main memory keeps no second copy once the card has the data
  const seen=new Set(),free=a=>{if(a&&!seen.has(a)&&a.usage===THREE.StaticDrawUsage&&a.count*a.itemSize>3000){seen.add(a);a.onUpload(drop)}};for(const o of this.items)if(o.m.isInstancedMesh){free(o.m.instanceMatrix);free(o.m.instanceColor)}else{for(const k in o.m.geometry.attributes)free(o.m.geometry.attributes[k])}
  for(const m of this.fixed){if(m.frustumCulled&&!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();if(m.userData.keep)continue;if(!m.isInstancedMesh&&!m.geometry.isInstancedBufferGeometry)for(const g of m.userData.geos||[m.geometry])for(const k in g.attributes)free(g.attributes[k])}}
 // where the rider will be: along the route when on it, straight on when off it, allowing for the speed still to be gained
 predict(b,cam,fwd){const P=this.pred;P.length=0;const v=Math.hypot(b.vx,b.vz);this.acc=lerp(this.acc||0,clamp((v-(this.v0??v))*60,-8,8),.05);this.v0=v;
  // slower machine or longer queue: start earlier. Never less than 4 s, never more than 10 s.
  this.horizon=clamp(4+this.wait*.004+v*.12,4,10);P.push({p:cam.clone(),t:0});const on=b.off<1&&Number.isFinite(b.s),T=this.horizon;for(const f of[.12,.25,.45,.7,1]){const t=T*f,a=Math.max(this.acc,1.2)*Math.exp(-t*.25),dist=Math.min((v+.5*a*t)*t,30*t);
   if(on){const q=pointAt(Math.min(R.L-1,b.s+dist),0);P.push({p:new V3(q[0],q[1]+2,q[2]),t})}else P.push({p:new V3(cam.x+(v>1?b.vx/v:fwd.x)*dist,cam.y+b.vy*Math.min(t,1),cam.z+(v>1?b.vz/v:fwd.z)*dist),t})}return P}
 queue(fwd){const q=new Map();for(const w of this.pred)for(const o of this.near(w.p)){if(o.ready)continue;const g=this.gap(o,w.p);if(g>o.far)continue;let t=w.t;if(!w.t){const dx=o.c.x-w.p.x,dz=o.c.z-w.p.z,n=Math.hypot(dx,dz)||1;if((dx*fwd.x+dz*fwd.z)/n<-.2)t=.5}const e=q.get(o);if(e===undefined||t<e)q.set(o,t)}return[...q].sort((a,b)=>a[1]-b[1]||a[0].by-b[0].by).map(e=>e[0])}
 update(cam,b,fwd,force){
  if(force||this.last.distanceToSquared(cam)>36){this.last.copy(cam);const n=new Set();for(const o of this.near(cam,8))if(this.gap(o,cam)<o.far+8)n.add(o);for(const o of this.act)if(!n.has(o))o.m.visible=false;this.act=n;this.dirty=1}
  for(const o of this.act){const d=this.gap(o,cam),on=d<o.far;if(on){if(!o.ready){this.late++;if(this.lateLog.length<40)this.lateLog.push([Math.round(b.s),o.m.material.customProgramCacheKey?.().slice(0,8),Math.round(d)]);this.prep(o)}if(o.lod)o.lod(d)}if(o.m.visible!==on){o.m.visible=on;this.dirty=1}}
  if(this.dirty){this.dirty=0;const L=this.root.children;L.length=0;for(const o of this.act)if(o.m.visible)L.push(o.m)}
  // bounded work each frame: nearest deadline first, then the rest of the world while there is time to spare
  if(this.wait>0){this.predict(b,cam,fwd);if(!this.Q||!this.Q.length||this.tick++%20===0)this.Q=this.queue(fwd);let left=1.1e6;const t0=performance.now();while(left>0&&performance.now()-t0<2){let o=this.Q.shift();while(o&&o.ready)o=this.Q.shift();if(!o){this.cur=this.cur||0;while(this.cur<this.items.length&&this.items[this.cur].ready)this.cur++;o=this.items[this.cur];if(!o)break}left-=Math.max(this.prep(o),4e4)}}}
}
