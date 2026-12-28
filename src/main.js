import * as THREE from 'three';
import {clamp,lerp,smooth,damp,noise2} from './util.js';
import {buildRoute,R,at,pointAt,treadY,query,SEGS} from './route.js';
import {T,layout,buildTerrain,hAt,shAt,SUN,inPillar,wetAt} from './terrain.js';
import {U,bakeTextures,makeLM,buildSky,Post,sunV,patch} from './gfx.js';
import {terrainMat,marbleMat,buildTerrainMesh,buildPillars,buildStairs,buildWater} from './world.js';
import {buildVeg} from './veg.js';
import {buildBike,DATUM} from './bikemodel.js';
import {buildRider} from './rider.js';
import {Bike,autopilot} from './physics.js';
import {Crash} from './crash.js';
import {Sound} from './audio.js';
import {buildGround,buildViews,GR,VIEWS,flow} from './ground.js';
import {wind,Env} from './env.js';
import {buildPeaks} from './peaks.js';
import {buildBeams} from './beams.js';
import {buildFx} from './fx.js';
import {buildWoods} from './woods.js';
import {film,FILM,begin,sweep,INTRO,READY} from './intro.js';
import {Stream} from './stream.js';
import {Tod} from './tod.js';
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const bar=$('bar'),mc=new MessageChannel(),wait=[];mc.port1.onmessage=()=>wait.shift()?.();const yieldNow=()=>new Promise(r=>{wait.push(r);mc.port2.postMessage(0)});
let base=0,span=0;const stage=(a,b)=>{base=a;span=b-a},tick=async t=>{bar.style.transform=`scaleX(${base+span*t})`;await yieldNow()};
async function boot(){const tm0=performance.now(),mark={};const mk=n=>mark[n]=Math.round(performance.now()-tm0);
 const canvas=$('c');let r;try{r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}catch(e){$('load').innerHTML='<p>This game needs WebGL 2. Turn on hardware acceleration in your browser, then reload.</p>';return}
 r.toneMapping=THREE.NoToneMapping;r.outputColorSpace=THREE.LinearSRGBColorSpace;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.info.autoReset=false;
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.12,9000),post=new Post(r);
 stage(0,.02);await tick(1);buildRoute();$('ds').textContent=$('ns').textContent=R.edges.length.toLocaleString('en');$('nd').textContent=Math.round(R.edges.length*.13);layout();stage(.02,.3);await buildTerrain(tick);mk('terrain');stage(.3,.4);bakeTextures(r);await tick(.6);const tm=terrainMat(),mm=marbleMat();buildGround();buildViews();const veg=buildVeg(r,scene,tm,mm);await tick(1);
 mk('veg');makeLM();stage(.4,.62);await buildSky(r,scene,tick);mk('sky');stage(.62,.8);const land=buildTerrainMesh(tm);scene.add(land);const peaks=buildPeaks(scene),woods=buildWoods(scene,peaks);await tick(.3);scene.add(buildPillars(tm));await tick(.5);const stairs=buildStairs(mm);scene.add(stairs);const beams=buildBeams(scene,veg);await tick(.9);const water=buildWater(scene),cas=veg.cascade,fin=veg.finale,fx=buildFx(scene,[...cas.spl,...fin.spl]),tod=new Tod();water.falls.push(...cas.falls,...fin.falls);{const q=post.vol.uniforms.mA.value,b=cas.basin||[0,-999,0];q[0].set(b[0],b[1]+3,b[2],13);q[1].set(fin.foot.x,5,fin.foot.z,17);q[2].set(...(cas.falls[1]?cas.falls[1].p.toArray():[0,-999,0]),8)}stage(.8,.95);await tick(0);
 mk('world');const bm=buildBike();scene.add(bm.root);await tick(.4);const rider=buildRider(scene);await tick(1);
 mk('rider');const sun=new THREE.DirectionalLight(new THREE.Color(1,.865,.68),6.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const SH=27;Object.assign(sun.shadow.camera,{left:-SH,right:SH,top:SH,bottom:-SH,near:1,far:190});sun.shadow.bias=-.0001;sun.shadow.normalBias=.026;sun.shadow.radius=1.6;scene.add(sun,sun.target);post.sun=sun;
 // ---------- particles: marble dust, stone chips, spray
 const PN=260,pp=new Float32Array(PN*4),pc=new Float32Array(PN*4),pd=[...Array(PN)].map(()=>({t:1,l:1}));let pi=0;const pg=new THREE.InstancedBufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));pg.setIndex([0,1,2,0,2,3]);const a0=new THREE.InstancedBufferAttribute(pp,4),a1=new THREE.InstancedBufferAttribute(pc,4);a0.usage=a1.usage=THREE.DynamicDrawUsage;pg.setAttribute('ip',a0);pg.setAttribute('ic',a1);pg.instanceCount=PN;
 const pm=new THREE.Mesh(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uRock:U.uRock},vertexShader:'attribute vec4 ip,ic;varying vec2 q;varying vec4 c;void main(){q=position.xy;c=ic;vec4 v=viewMatrix*vec4(ip.xyz,1.);v.xy+=q*ip.w;gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec2 q;varying vec4 c;uniform sampler2D uRock;void main(){float r=length(q);float s=c.a>1.?step(r,.8):(1.-smoothstep(.1,1.,r))*smoothstep(.1,.8,texture2D(uRock,q*.13+c.r*3.).a+.2-r*.3);gl_FragColor=vec4(c.rgb,min(c.a,1.)*s);}'}));pm.frustumCulled=false;pm.renderOrder=6;scene.add(pm);
 const puff=(p,v,size,col,al,life,grow,g)=>{const i=pi++%PN;pd[i]={p:p.clone(),v,size,al,life,grow,g,t:0,col}};
 const dust=(p,n,k,col=[.86,.82,.74])=>{for(let i=0;i<n;i++)puff(p.clone().add(V((Math.random()-.5)*.3,.03,(Math.random()-.5)*.3)),V((Math.random()-.5)*2*k,Math.random()*1.4*k,(Math.random()-.5)*2*k),.07+.1*k,col,.22,.5+Math.random()*.6,1.3,-.2)},chips=(p,n,k)=>{for(let i=0;i<n;i++)puff(p.clone(),V((Math.random()-.5)*5*k,1+Math.random()*3.5*k,(Math.random()-.5)*5*k),.006+Math.random()*.012,[.75,.72,.66],2,.5+Math.random()*.5,0,-9.8)};
 const parts=dt=>{for(let i=0;i<PN;i++){const o=pd[i];if(!o.p||o.t>=1){pp[i*4+3]=0;continue}o.t+=dt/o.life;o.v.y+=o.g*dt;if(o.g>-1)o.v.multiplyScalar(1-2*dt);o.p.addScaledVector(o.v,dt);pp.set([o.p.x,o.p.y,o.p.z,o.size+o.grow*o.t*o.life],i*4);const lit=smooth(shAt(o.p.x,o.p.z)-4,shAt(o.p.x,o.p.z)+9,o.p.y)*.6+.4;pc.set([o.col[0]*lit,o.col[1]*lit,o.col[2]*lit,o.al>1?2:o.al*(1-o.t)],i*4)}a0.needsUpdate=a1.needsUpdate=true};
 // ---------- state
 const st=new Stream(r),b=new Bike(),snd=new Sound(),key={};let mode='title',crash=null,tTitle=0,swoop=0,camMode=0,doneT=0,paused=false,touch=null;const camP=V(),camL=V(),camV=V(),fwdS=V(1,0,0);let fov=60,rollS=0,shY=0,shX=0,time=0,spS=0;const m1=new THREE.Matrix4(),m2=new THREE.Matrix4();
 const input=()=>{if(touch){return{pedal:touch.brake?0:1,brake:touch.brake?1:0,steer:clamp(touch.x*1.6,-1,1),tuck:0,hop:false}}return{pedal:key.KeyW||key.ArrowUp?1:0,brake:key.KeyS||key.ArrowDown?1:0,steer:(key.KeyD||key.ArrowRight?1:0)-(key.KeyA||key.ArrowLeft?1:0),tuck:key.ShiftLeft||key.ShiftRight?1:0,hop:!!key.Space}};
 const ui=m=>{document.body.dataset.mode=m};
 let todSnap=true,leave=0;const calm=matchMedia('(prefers-reduced-motion: reduce)');let tIntro=0,fov0=50;const pv=V(),lv=V();
 // Start works only from the title screen, and only once: title -> intro -> ready -> ride
 const go=()=>{if(mode!=='title'||leave)return;snd.start();$('go').blur();if(calm.matches){leave=.32;return}begin(camP,camL,pv,lv);fov0=fov;tIntro=0;for(const k in key)key[k]=false;mode='intro';ui('intro')};
 const depart=()=>{for(const k in key)key[k]=false;b.reset();b.rest=b.restT=b.finA=b.finS=0;crash=null;doneT=0;paused=false;mode='ride';ui('ride')};const ride=()=>{leave=0;snd.start();b.reset();b.rest=b.restT=b.finA=b.finS=0;todSnap=mode!=='title';veg.life.reset();crash=null;bm.root.visible=true;const cut=mode==='title';swoop=0;mode='ride';doneT=0;paused=false;ui('ride');snapCam();if(cut)cutT=0};
 const placeBike=()=>{const M=bm.root.matrix;M.makeTranslation(b.x,b.y,b.z).multiply(m1.makeRotationY(-b.yaw)).multiply(m1.makeTranslation(0,-DATUM,0)).multiply(m2.makeRotationX(b.roll)).multiply(m1.makeTranslation(0,DATUM,0)).multiply(m2.makeRotationZ(b.pitch)).multiply(m1.makeTranslation(0,-DATUM,0));bm.root.matrixWorldNeedsUpdate=true};
 const chase=(out,look,dt)=>{const v=b.speed,cv=V(Math.cos(b.yaw),0,Math.sin(b.yaw));if(Math.hypot(b.vx,b.vz)>2)cv.lerp(V(b.vx,0,b.vz).normalize(),.6).normalize();const sl=at(R.sl,b.s);cv.y=-sl*.72;fwdS.lerp(cv,1-Math.exp(-dt*(4.2+v*.10)));const f=fwdS.clone().normalize(),far=camMode===1?1.6:1;const D=(3.45+v*.036)*far,H=(1.42+.010*v)*far;out.set(b.x,b.y+.62,b.z).addScaledVector(f,-D);out.y+=H;
  const n=pointAt(Math.min(R.L,b.s+7+v*.55));look.set(b.x+f.x*5,b.y+.75+f.y*5,b.z+f.z*5);if(b.off<.3)look.lerp(V(n[0],n[1]+.9,n[2]),.34);return out};
 const clear=p=>{p.y=Math.max(p.y,hAt(p.x,p.z)+.7);const q=query(p.x,p.z,p.y-1);if(q&&Math.abs(q.l)<q.hw+.6){const y=treadY(q.s);if(y<p.y+2.5)p.y=Math.max(p.y,y+.95)}const k=inPillar(p.x,p.y,p.z);if(k&&k.d<k.r+.5){p.x+=k.nx*(k.r+.5-k.d);p.z+=k.nz*(k.r+.5-k.d)}};
 const snapCam=()=>{fwdS.set(Math.cos(b.yaw),-.05,Math.sin(b.yaw));chase(camP,camL,1);camP.y+=.0};
 let cutT=9;const live={p:V(),l:V()};const titleCam=(p,l)=>film(14-1.3*Math.cos(tTitle*.14),live,p,l);
 const ear=(x,y,z)=>{const p=tmpE.set(x,y,z),d=p.distanceTo(cam.position);p.applyMatrix4(cam.matrixWorldInverse);return{d,pan:p.x/(d+1)}},tmpE=V();
 // the three loudest falls, each kept as its own voice
 const hearFalls=()=>{const a=[];for(const f of water.falls){let m=null;for(const q of[f.p,f.mid]){const e=ear(q.x,q.y,q.z);if(!m||e.d<m.d)m=e}m.big=f.top-f.p.y>12?1:.55;m.k=m.big*Math.pow(clamp(1-m.d/(m.big>.9?230:90)),2.2);a.push(m)}a.sort((p,q)=>q.k-p.k);return a.slice(0,3)};
 let dripT=0,callT=3;const callers=()=>{const L=veg.life,near=(l,R)=>{let b=null,bd=R;for(const q of l){const e=ear(q[0],q[1],q[2]);if(e.d<bd){bd=e.d;b=e}}return b};return{monkey:near(L.monkeys,70),eagle:near(L.nests,160)}};
 const tmp=V(),tl=V(),airL=V(),lookM=new THREE.Matrix4();let hudT=0;const camV0=V(),camPrev=V(1e9,0,0),face=V();
 const world=(dt,force)=>{land.userData.update(cam.position);if(dt>0){tmp.copy(cam.position).sub(camPrev).divideScalar(dt);if(tmp.lengthSq()>1.6e5)tmp.set(0,0,0);camV0.lerp(tmp,force?1:.3)}camPrev.copy(cam.position);cam.getWorldDirection(face);stairs.userData.update(cam.position);veg.update(cam.position,camV0,force,face,sun.target.position);st.update(cam.position,b,face,force)};
 function frame(dt,inp,draw=true){
  time+=dt;U.uTime.value=time;wind(b.T0+time,mode==='title'?cam.position.x:b.x,mode==='title'?cam.position.y:b.y,mode==='title'?cam.position.z:b.z,mode==='title'?null:b.s,Env);b.T0=time-b.t;U.uWd.value.set(damp(U.uWd.value.x,Env.x,2,dt),damp(U.uWd.value.y,Env.z,2,dt));U.uWind.value=damp(U.uWind.value,.55+.16*Env.speed,2,dt);U.uSway.value.set(Math.sin(time*.8)*.10+Math.sin(time*1.9)*.05,Math.cos(time*.67)*.10+Math.sin(time*2.3)*.04).multiplyScalar(U.uWind.value);U.uDrift.value.x+=U.uWd.value.x*dt*.8;U.uDrift.value.z+=U.uWd.value.y*dt*.8;
  if(mode==='ride'){if(b.done){const a=autopilot(b);if(Math.abs(b.l)<1.3||b.s>R.L-14)b.finS=1;const go=!b.finS;inp={pedal:go&&b.speed<3?.5:0,brake:b.speed>(go?3.6:.6)?clamp(.35+b.speed*.09):go?0:1,steer:b.speed>1?a.steer:0,tuck:0,hop:false};if(b.speed>6&&b.s>R.L-26){b.vx*=1-1.6*dt;b.vz*=1-1.6*dt}}b.rest=damp(b.rest||0,b.done&&b.speed<.5&&doneT>1.2?1:0,2.2,dt);b.restT=b.rest>.5?(b.restT||0)+dt:0;b.step(dt,inp);
   for(const[t,v]of b.ev){snd.event(t,v);if(t==='crash')continue;if(t==='stone'){tmp.set(b.x,b.y-.43,b.z);chips(tmp,3+v*8|0,.5+v*.5);dust(tmp,2,.5)}if(t==='twig'){tmp.set(b.x,b.y-.42,b.z);for(let i=0;i<5;i++)puff(tmp.clone(),V((Math.random()-.5)*2+b.vx*.4,1+Math.random()*1.6,(Math.random()-.5)*2+b.vz*.4),.012+Math.random()*.02,[.26,.17,.09],2,.8,0,-9)}if(t==='thud'&&v>.18){tmp.set(b.x,b.y-.42,b.z);dust(tmp,5+v*8|0,.6+v);chips(tmp,v*16|0,.6+v)}if(t==='scrape'&&v>.1){tmp.set(b.x,b.y,b.z);dust(tmp,4,.6);chips(tmp,v*18|0,1)}}b.ev.length=0;
   if(b.skid>.45&&b.speed>5&&Math.random()<dt*30)dust(tmp.set(b.x-Math.cos(b.yaw)*.6,b.y-.42,b.z-Math.sin(b.yaw)*.6),1,.7);if(b.rough>.3&&b.speed>3&&Math.random()<dt*24)dust(tmp.set(b.x-Math.cos(b.yaw)*.6,b.y-.42,b.z-Math.sin(b.yaw)*.6),1,1,[.34,.28,.18]);
   if(b.speed>13&&b.air===0&&Math.random()<dt*b.speed*.35)dust(tmp.set(b.x-Math.cos(b.yaw)*.65,b.y-.43,b.z-Math.sin(b.yaw)*.65),1,.28);
   // shallow water sheets off the tyres; dry leaves lift in the wake
   {const we=wetAt(b.s),on=b.air===0&&b.off<.3;if(on&&we>.35&&b.speed>3){let n=dt*b.speed*4*we;while(Math.random()<n--){const w=Math.random()<.5?.62:-.45,sd=Math.random()<.5?-1:1,c=Math.cos(b.yaw),s=Math.sin(b.yaw),k=.6+b.speed*.09;puff(V(b.x+c*w,b.y-.42,b.z+s*w),V(b.vx*.45-s*sd*k*(.4+Math.random()),.7+Math.random()*k,b.vz*.45+c*sd*k*(.4+Math.random())),.012+Math.random()*.028,[.80,.88,.90],.5,.35+Math.random()*.3,.12,-7)}}snd.wet=on?we*smooth(1,9,b.speed):0;
    const cq=T.canopy[clamp(Math.round((b.z+T.S/2)/2),0,T.n-1)*T.n+clamp(Math.round((b.x+T.S/2)/2),0,T.n-1)];if(on&&b.speed>6&&Math.random()<dt*b.speed*.5*(.15+cq)){const h=Math.random();puff(V(b.x-Math.cos(b.yaw)*.7,b.y-.40,b.z-Math.sin(b.yaw)*.7),V(b.vx*.35+(Math.random()-.5)*2,1+Math.random()*1.8,b.vz*.35+(Math.random()-.5)*2),.022+Math.random()*.02,h<.5?[.34,.19,.07]:h<.8?[.42,.30,.09]:[.14,.24,.05],2,1.1,0,-3.2)}}
   if(b.done){if(!doneT)b.finT=b.t;doneT+=dt;if(doneT>1.4&&!b.finA){b.finA=1;snd.finale()}if(doneT>7.5&&document.body.dataset.mode!=='done'){$('dt').textContent=fmt(b.finT);{let best=0;try{best=+localStorage.getItem('marmo-best')||0;if(b.finT>60&&(!best||b.finT<best))localStorage.setItem('marmo-best',b.finT)}catch(e){}$('db').textContent=!best?'':b.finT<best?`Your fastest yet, by ${(best-b.finT).toFixed(1)} s.`:`Your fastest is ${fmt(best)}.`}$('dv').textContent=Math.round(b.top*3.6)+' km/h';ui('done')}}
   placeBike();bm.pose(b);rider.pose(b,bm,dt,time);
   if(b.crashed){crash=new Crash(b,rider,bm,b.why);mode='crash';$('why').textContent=b.why;$('cs').textContent=`${Math.round(b.speed*3.6)} km/h, ${Math.round(R.top-at(R.y,b.s))} m down`;tmp.set(b.x,b.y-.3,b.z);dust(tmp,12,1.4);chips(tmp,16,1.3)}}
  else if(mode==='intro'||mode==='ready'){placeBike();bm.pose(b);rider.pose(b,bm,dt,time)}
  else if(mode==='crash'){crash.step(dt);let q=0;for(const[t,v,p]of crash.ev){if(q++<3)snd.event(t,v);if(t==='splash')for(let i=0;i<4;i++)puff(p.clone(),V((Math.random()-.5)*3,2+Math.random()*4*v,(Math.random()-.5)*3),.12,[.85,.9,.92],.5,.7,1.2,-6);else if(v>.25){dust(p,2,.8);if(t==='clang')chips(p,3,.8)}}crash.ev.length=0;b.steerVis=damp(b.steerVis,.5,3,dt);b.f.spin+=crash.fs*dt;b.r.spin+=crash.rs*dt;crash.fs*=1-.5*dt;crash.rs*=1-.7*dt;b.f.om=crash.fs;b.r.om=crash.rs;b.f.c=b.r.c=damp(b.f.c,0,6,dt);bm.pose(b);crash.apply(rider,bm);if(crash.t>1.5&&document.body.dataset.mode!=='crash')ui('crash')}
  else{tTitle+=dt;if(leave>0&&(leave-=dt)<=0)return ride();placeBike();bm.pose(b);rider.pose(b,bm,dt,time)}
  cutT+=dt;post.fin.uniforms.fade.value=leave>0?clamp(leave/.32):smooth(0,.7,cutT);
  // ---------- camera
  const v=mode==='ride'?b.speed:0;spS=damp(spS,v,5,dt);
  if(mode==='title'){tmp.copy(camP);tl.copy(camL);fov=titleCam(camP,camL);if(dt>0){pv.copy(camP).sub(tmp).divideScalar(dt);lv.copy(camL).sub(tl).divideScalar(dt);if(pv.length()>40){pv.set(0,0,0);lv.set(0,0,0)}}}
  else if(mode==='intro'||mode==='ready'){tIntro+=dt;chase(live.p,live.l,0);clear(live.p);fov=sweep(tIntro,live,fov0,camP,camL);if(mode==='intro'&&tIntro>=INTRO)mode='ready';if(tIntro>=INTRO+READY)depart()}
  else if(mode==='crash'){const p=crash.p[crash.P].x;const d=tmp.copy(camP).sub(p);d.y=Math.max(d.y,2);d.setLength(clamp(d.length(),5,8.5));tl.copy(p).add(d);camP.lerp(tl,1-Math.exp(-dt*2.6));camL.lerp(p,1-Math.exp(-dt*7));clear(camP);fov=damp(fov,56,2,dt)}
  else if(b.done&&doneT>.9){ // finish: swing round behind the rider to face the water
   const e=smooth(.9,4.5,doneT),a=Math.atan2(fin.foot.z-b.z,fin.foot.x-b.x)+.16-.10*smooth(6,40,doneT),up=smooth(6,26,doneT),D0=lerp(4.6,8.6,up);let D=D0;for(;D>2.6;D-=.2){const q=query(b.x-Math.cos(a)*D,b.z-Math.sin(a)*D,b.y);if(!q||Math.abs(q.l)<q.hw-.9)break}tmp.set(b.x-Math.cos(a)*D,b.y+lerp(.7,lerp(1.0,1.75,up),D/D0),b.z-Math.sin(a)*D);tl.set(b.x+Math.cos(a)*20,b.y+lerp(-1.2,lerp(2.6,5.0,up),D/D0),b.z+Math.sin(a)*20);clear(tmp);
   camP.lerp(tmp,1-Math.exp(-dt*2.4*e));camL.lerp(tl,1-Math.exp(-dt*2.4*e));clear(camP);fov=damp(fov,lerp(58,57,up),1.5,dt)}
  else{chase(tmp,tl,dt);clear(tmp);{const kx=9+v*.42;camP.x=damp(camP.x,tmp.x,kx,dt);camP.z=damp(camP.z,tmp.z,kx,dt);camP.y=damp(camP.y,tmp.y,7+v*.28,dt);camL.x=damp(camL.x,tl.x,kx,dt);camL.y=damp(camL.y,tl.y,8+v*.2,dt);camL.z=damp(camL.z,tl.z,kx,dt);
     // keep the lag bounded so speed never outruns the framing
     tl.copy(camP).sub(tmp);if(tl.length()>1.5+v*.03){tl.setLength(1.5+v*.03);camP.copy(tmp).add(tl)}}
    fov=damp(fov,58+27*smooth(4,36,v)+(b.tuck*2),3,dt)}
  const amp=smooth(12,38,v)*.0055+b.shake*.012;shX=noise2(time*13,1)*amp;shY=noise2(time*15,9)*amp;rollS=damp(rollS,mode==='ride'?-b.roll*.16:0,4,dt);
  cam.position.copy(camP);cam.up.set(0,1,0);cam.lookAt(camL);cam.rotateX(shY);cam.rotateY(shX);cam.rotateZ(rollS);const asp=innerWidth/innerHeight;cam.fov=asp<1?Math.min(95,fov*1.25):fov;cam.aspect=asp;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  {const k=mode==='title'?0:beams.sample(b.x,b.y+.5,b.z,b.s);U.uBm.value.set(b.x,b.y+.45,b.z,damp(U.uBm.value.w,k,12,dt))}
  // airflow drives hair + cloth
  U.uSpd.value=damp(U.uSpd.value,clamp(v/26,.06,1.25),4,dt);airL.set(-b.vx,-b.vy*.5,-b.vz);if(airL.length()>.5)airL.normalize();const he=rider.J.head.elements;U.uAir.value.set(airL.x*he[0]+airL.y*he[1]+airL.z*he[2],airL.x*he[4]+airL.y*he[5]+airL.z*he[6],airL.x*he[8]+airL.y*he[9]+airL.z*he[10]);
  // ---------- shadows follow the rider, snapped to texels
  const fo=mode==='title'?tl.copy(camL):mode==='crash'?tl.copy(crash.p[crash.P].x):tl.set(b.x,b.y,b.z).addScaledVector(fwdS,14);const lx=V().crossVectors(V(0,1,0),sunV).normalize(),ly=V().crossVectors(sunV,lx),tx=2*SH/2048;const u=Math.round(fo.dot(lx)/tx)*tx,w=Math.round(fo.dot(ly)/tx)*tx,q=fo.dot(sunV);sun.target.position.set(0,0,0).addScaledVector(lx,u).addScaledVector(ly,w).addScaledVector(sunV,q);sun.position.copy(sun.target.position).addScaledVector(sunV,95);sun.target.updateMatrixWorld();
  parts(dt);world(dt);veg.life.update(time,dt,cam.position,b);
  const n=T.n,ci=clamp(Math.round((cam.position.z+T.S/2)/2),0,n-1)*n+clamp(Math.round((cam.position.x+T.S/2)/2),0,n-1);{const cr=[];for(const c of T.cross){const p=pointAt(c.s+c.len*.5,0);cr.push(ear(p[0],p[1],p[2]))}cr.sort((p,q)=>p.d-q.d);let dr=null;dripT-=dt;if(dripT<0){dripT=.12+Math.random()*.5;const l=fx.drips,i0=Math.random()*l.length|0;for(let k=0;k<l.length;k++){const q=l[(i0+k)%l.length];if(Math.abs(q[0]-cam.position.x)<13&&Math.abs(q[2]-cam.position.z)<13&&Math.abs(q[1]-cam.position.y)<6){dr=ear(q[0],q[1],q[2]);break}}}
   const L=[];if(mode!=='title')for(const[t,v,p]of veg.life.ev)L.push([t,v,ear(p.x,p.y,p.z)]);callT-=dt;let cl=null;if(callT<0){callT=2.5+Math.random()*5;cl=callers()}
   snd.frame(dt,b,{falls:hearFalls(),cross:cr[0],drip:dr,life:L,calls:cl,env:Env,dusk:tod.w,ride:mode==='ride',rest:b.done,forest:T.canopy[ci]})}
  {{const aer=mode==='title'||mode==='intro';tod.update(mode==='title'?.3:mode==='intro'?.3*(1-smooth(1.2,INTRO,tIntro)):b.s/R.L,b.done?doneT:0,dt,todSnap||aer)}todSnap=false;const c=tod.v,w=tod.w;U.uTod.value.set(c[0],c[1],c[2],w);sun.color.setRGB(c[0],c[1]*.94,c[2]*.82);sun.intensity=6.4*c[3];scene.environmentIntensity=lerp(.86,.60,w);post.fin.uniforms.tn.value.set(c[4],c[5],c[6]);post.vol.uniforms.mk.value=c[7]*lerp(1,.30,smooth(470,700,cam.position.y));fx.flock(b.done&&mode==='ride'?doneT-2.5:0)}
  hudT-=dt;if(hudT<0){hudT=.08;$('sp').textContent=Math.round(v*3.6);$('mk').style.transform=`translateY(${clamp(b.s/R.L)*100}%)`;$('wob').style.opacity=smooth(.3,.9,b.wobble)}
  {const sh=1-smooth(shAt(cam.position.x,cam.position.z)-8,shAt(cam.position.x,cam.position.z)+6,cam.position.y),dk=(mode==='title'?0:1-smooth(12,45,cam.position.y-hAt(cam.position.x,cam.position.z)))*Math.max(T.canopy[ci],sh*.6),f=post.fin.uniforms.ev;f.value=damp(f.value,1+.6*dk,dt>0?1.3:99,dt);if(post.evSnap){f.value=1+.6*dk;post.evSnap=0}}
  if(draw){r.info.reset();timed(()=>post.render(scene,cam,mode==='ride'?smooth(14,40,v):0,time))}}
 const fmt=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
 // ---------- resolution governor
 let q=1,cnt=0;const size=()=>{const w=innerWidth,h=innerHeight;r.setPixelRatio(q);r.setSize(w,h,false);post.size(Math.max(2,w*q|0),Math.max(2,h*q|0))};size();addEventListener('resize',size);
 // The card's own timer tells how much room is left; the frame clock tells whether frames are really being missed.
 // Resolution falls only when both agree, rises only on proven headroom, and never moves more than once in a while.
 const tune={},gl=r.getContext(),tx=gl.getExtension('EXT_disjoint_timer_query_webgl2');let tq=null,busy=false,gpu=0,tk=0,chg=0,fms=16;
 const timed=f=>{if(!tx||tq||tk++%5){f();return}tq=gl.createQuery();busy=true;gl.beginQuery(tx.TIME_ELAPSED_EXT,tq);f();gl.endQuery(tx.TIME_ELAPSED_EXT);busy=false};
 const poll=()=>{if(!tq||busy||!gl.getQueryParameter(tq,gl.QUERY_RESULT_AVAILABLE))return;if(!gl.getParameter(tx.GPU_DISJOINT_EXT)){const v=gl.getQueryParameter(tq,gl.QUERY_RESULT)/1e6;if(v<200)gpu=gpu?gpu+(v-gpu)*.12:v}gl.deleteQuery(tq);tq=null};
 const govern=(ms,now)=>{poll();if(ms>120)return;fms+=(ms-fms)*.05;if(++cnt<45||now-chg<1200)return;cnt=0;const top=Math.min(devicePixelRatio||1,1.6);let n=q;
  if(fms>18.4&&(!tx||gpu>12.5))n=Math.max(.7,q*clamp(Math.sqrt(12.5/Math.max(gpu,12.5*fms/16.7)),.74,.95));else if(fms<17.4&&tx&&gpu>0&&gpu<8.8&&now-chg>4000)n=Math.min(top,q*Math.min(1.12,Math.sqrt(11.5/gpu)));else if(!tx&&fms<17.2&&now-chg>12000)n=Math.min(top,q*1.06);
  if(Math.abs(n-q)>.03){q=n;chg=now;gpu=0;size()}};
 // ---------- controls
 addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;const k=e.code;if(mode==='intro'||mode==='ready')return;if(mode==='title'&&(k==='Enter'||k==='Space'||k==='KeyW')){go();return}
  if(k==='KeyR'||(k==='Enter'||k==='Space')&&['crash','done'].includes(document.body.dataset.mode)){ride();return}if(k==='KeyM')$('mute').textContent=snd.mute()?'Sound off':'Sound on';if(k==='KeyC')camMode^=1;if((k==='KeyP'||k==='Escape')&&mode==='ride'){paused=!paused;document.body.classList.toggle('paused',paused)}key[k]=true});
 addEventListener('keyup',e=>key[e.code]=false);addEventListener('blur',()=>{for(const k in key)key[k]=false});
 $('go').onclick=go;$('a1').onclick=ride;$('a2').onclick=ride;$('mute').onclick=e=>{e.target.textContent=snd.mute()?'Sound off':'Sound on';e.target.blur()};
 const tc=e=>{if(mode!=='ride')return;e.preventDefault();const t=e.touches;touch=t.length?{x:(t[0].clientX/innerWidth-.5)*2,brake:t.length>1}:null};for(const k of['touchstart','touchmove','touchend'])canvas.addEventListener(k,tc,{passive:false});
 // ---------- go
 const M0=(p,l)=>{cam.position.copy(p);cam.lookAt(l);cam.updateMatrixWorld();world(0,true);post.render(scene,cam,0,1)};
 veg.register(st);for(const q of[land,stairs])st.base(q,true);scene.traverse(m=>{if(m.isMesh&&m.parent===scene)st.base(m)});st.seal(scene);
 b.reset();for(let i=0;i<30;i++)b.step(1/60,{pedal:0,brake:1,steer:0,tuck:0,hop:false});b.t=0;b.ev.length=0;stage(.9,1);{const P=[];for(let s=2;s<240;s+=24){const q=pointAt(s,0);P.push(V(q[0],q[1]+2,q[2]))}await st.load(P,t=>tick(t*.7))}mk('upload');r.getContext().finish();camP.set(0,0,0);chase(camP,camL,1);fwdS.set(Math.cos(b.yaw),0,Math.sin(b.yaw));cam.position.copy(camP);cam.lookAt(camL);cam.updateMatrixWorld();world(0,true);st.compile(scene,()=>post.render(scene,cam,0,1));await tick(.85);M0(camP,camL);bm.root.visible=true;placeBike();bm.pose(b);rider.pose(b,bm,.016,0);await tick(.95);frame(.016,input());gl.finish();
 // Measure this machine on the real opening view, then choose settings it can hold from the first frame on
 {const probe=async n=>{const v=[],px=new Uint8Array(4);for(let i=0;i<n;i++){const t=performance.now();let u=null;if(tx){u=gl.createQuery();gl.beginQuery(tx.TIME_ELAPSED_EXT,u)}post.render(scene,cam,0,1);if(u){gl.endQuery(tx.TIME_ELAPSED_EXT);gl.flush();while(!gl.getQueryParameter(u,gl.QUERY_RESULT_AVAILABLE)&&performance.now()-t<400)await tick(.97);v.push(gl.getQueryParameter(u,gl.QUERY_RESULT_AVAILABLE)?gl.getQueryParameter(u,gl.QUERY_RESULT)/1e6:99);gl.deleteQuery(u)}else{r.setRenderTarget(null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);v.push(performance.now()-t)}}const w=v.slice(n>>1).sort((a,b)=>a-b);return w[w.length>>1]};
  const top=Math.min(devicePixelRatio||1,1.6);let g=await probe(22);tune.first=g;tune.second=g;q=clamp(Math.sqrt(10/g),.8,top);size();post.render(scene,cam,0,1);gl.finish()}
 mk('compile');await tick(1);ui('title');
 let lt=performance.now(),auto=/[?&]auto/.test(location.search);const loop=t=>{requestAnimationFrame(loop);const ms=t-lt;lt=t;if(window.MARMO.manual)return;if(paused){return}frame(clamp(ms/1000,.001,.05),auto?autopilot(b):input());govern(ms,t)};requestAnimationFrame(loop);
 window.MARMO={THREE,mark,tune,st,go,get tIntro(){return tIntro},snd,b,cam,scene,rider,bm,post,r,R,T,veg,water,peaks,woods,beams,frame,autopilot:()=>autopilot(b),ride,film:t=>{mode='title';tTitle=t},setQ:x=>{q=x;size()},get q(){return q},get gpu(){return gpu},get fms(){return fms},get mode(){return mode},get crash(){return crash},manual:false,noSwoop:()=>{swoop=0;cutT=9;leave=0;post.evSnap=1;snapCam()},at:(p,l,f=60)=>{cam.position.set(...p);cam.lookAt(...l);cam.fov=f;cam.updateProjectionMatrix();cam.updateMatrixWorld();world(0,true);r.info.reset();post.render(scene,cam,0,1)}};
}
boot();
