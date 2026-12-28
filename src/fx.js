// Small moving water and air, all on the GPU: spray where water strikes, drips from the canopy with their
// rings on the stone, pollen by the flowers, fireflies after sunset, and a flock that crosses the lake at the end.
import * as THREE from 'three';
import {clamp,lerp,rng,smooth} from './util.js';
import {R,at,pointAt,treadY,SEGS,DS} from './route.js';
import {T,hAt} from './terrain.js';
import {U} from './gfx.js';
import {canopyAt} from './env.js';
export function buildFx(scene,spl,extra=[]){const r=rng(77),O=[],K=[],add=(p,w,k)=>{O.push(...p,w);K.push(...k)};
 for(const[x,y,z,sp,st]of spl){const big=sp>1;for(let i=0,n=big?16:st>.4?7:2;i<n;i++)add([x,y,z],sp,[r(),0,st,.45+r()*.5*Math.max(.6,st)]);if(big)for(let i=0;i<4;i++)add([x,y,z],sp,[r(),1,st,3+r()*3])}
 // drips gather in clusters under heavy leaves, never everywhere
 const drips=[];const drip=(x,y,z,H)=>{const s=r(),life=1.5+r()*2.8;add([x,y+H,z],H,[s,2,1,life]);add([x,y+.016,z],H,[s,3,1,life])};
 for(let s=9;s<R.L-24;s+=2.4){const w=at(R.hw,s),p=pointAt(s,0),c=canopyAt(p[0],p[2]);if(r()>.10+.55*smooth(.2,.8,c))continue;const l0=(r()*2-1)*(w-.8),H=4.4+r()*3,q=pointAt(s,l0);drips.push([q[0],q[1],q[2]]);for(let i=0,n=3+r()*4|0;i<n;i++){const S=s+(r()-.5)*1.7,l=clamp(l0+(r()-.5)*1.8,-w+.2,w-.2),e=pointAt(S,l);drip(e[0],treadY(S)+.005,e[2],H+r()*.6)}}
 for(let i=0;i<900;i++){const s=8+r()*(R.L-12);if(SEGS[R.seg[Math.round(s/DS)]].kind!=='land')continue;const w=at(R.hw,s),p=pointAt(s,(r()<.5?-1:1)*(w+r()*5-1.4)),h=Math.max(hAt(p[0],p[2]),Math.abs(p[1])<1e4?p[1]-2:0);add([p[0],h+.4+r()*2.2,p[2]],1,[r(),4,1,7+r()*7])}
 for(let i=0;i<220;i++){const p=pointAt(R.L-52+r()*50,(r()*2-1)*13);add([p[0],Math.max(hAt(p[0],p[2]),.2)+.5+r()*3,p[2]],1,[r(),5,1,6+r()*7])}
 const N=K.length/4,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('o',new THREE.InstancedBufferAttribute(new Float32Array(O),4));g.setAttribute('k',new THREE.InstancedBufferAttribute(new Float32Array(K),4));g.instanceCount=N;
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:U.uTime,uWd:U.uWd,uRock:U.uRock,uLM:U.uLM,uTod:U.uTod},vertexShader:`attribute vec4 o,k;varying vec2 q;varying float A,Ty,S,Lt;uniform float uTime;uniform vec2 uWd;uniform vec4 uTod;uniform sampler2D uLM;
 float h1(float n){return fract(sin(n*91.7)*4375.5);}
 void main(){q=position.xy;Ty=k.y;S=k.x;A=0.;float c=uTime/k.w+k.x*7.,t=fract(c)*k.w,id=floor(c)+k.x*113.;vec3 p=o.xyz,r=vec3(h1(id),h1(id+.37),h1(id+.71));float far=distance(cameraPosition,p),sz=0.;vec4 v;vec4 lm=texture2D(uLM,p.xz/1440.+.5);Lt=mix(.55,1.05,smoothstep(lm.r-6.,lm.r+8.,p.y));
 float lim=Ty<.5?(o.w>1.?170.:42.):Ty<1.5?420.:Ty<3.5?30.:Ty<4.5?26.:60.;if(far>lim){gl_Position=vec4(2.,2.,2.,1.);return;}float ff=1.-smoothstep(lim*.7,lim,far);
 if(Ty<.5){p.xz+=(r.xz*2.-1.)*o.w*.7;vec3 w=vec3((h1(id+2.)*2.-1.)*2.2,1.2+3.2*r.y,(h1(id+3.)*2.-1.)*2.2)*k.z;w.xz+=uWd*.25;p+=w*t-vec3(0.,4.9*t*t,0.);sz=(.012+.03*r.z*r.z)*(o.w>1.?1.7:.75);A=.75*(1.-smoothstep(.7,1.,t/k.w));}
 else if(Ty<1.5){p.xz+=(r.xz*2.-1.)*o.w*.8+uWd*t*.35;p.y+=.3+t*(.35+.5*r.y);sz=o.w*(.7+.55*t);float e=t/k.w;A=.16*k.z*smoothstep(0.,.2,e)*(1.-smoothstep(.45,1.,e))*smoothstep(sz*.5,sz*2.5,far);}
 else if(Ty<2.5){float d=4.9*t*t;if(d<o.w){p.y-=d;v=viewMatrix*vec4(p,1.);float vv=9.8*t;v.xy+=vec2(q.x*(.007+.0007*far),q.y*(.02+vv*.012));A=.85*ff;gl_Position=projectionMatrix*v;return;}}
 else if(Ty<3.5){float a=t-sqrt(o.w/4.9);if(a>0.&&a<.5){float R=.03+.42*a;p.xz+=q*R;A=.8*(1.-a/.5)*ff;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);return;}}
 else{float a=k.x*6.28+uTime*(.3+k.x*.4);p+=vec3(sin(a)*.7+uWd.x*(t-k.w*.5)*.10,sin(a*1.7)*.35,cos(a*1.3)*.7+uWd.y*(t-k.w*.5)*.10);float e=t/k.w;float w=smoothstep(0.,.2,e)*smoothstep(1.,.8,e);if(Ty<4.5){sz=.006+.006*r.x;A=.8*w*(1.-uTod.w);}else{sz=.055;A=w*uTod.w*smoothstep(.1,.6,sin(uTime*(1.4+k.x)+k.x*40.));}}
 A*=ff;v=viewMatrix*vec4(p,1.);v.xy+=q*sz;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec2 q;varying float A,Ty,S,Lt;uniform sampler2D uRock;uniform float uTime;void main(){if(A<.004)discard;float r=length(q),a;vec3 c=vec3(.86,.93,.96)*Lt;
 if(Ty<.5)a=1.-smoothstep(.55,1.,r);else if(Ty<1.5){float n=texture2D(uRock,q*.17+S*3.+uTime*.01).a;a=pow(max(0.,1.-r),1.4)*smoothstep(.2,.75,n+.25-r*.2);}else if(Ty<2.5){a=(1.-q.x*q.x)*(1.-q.y*q.y);c*=1.25;}else if(Ty<3.5)a=smoothstep(.62,.85,r)*(1.-smoothstep(.88,1.,r));else if(Ty<4.5){a=1.-smoothstep(.3,1.,r);c=vec3(1.,.82,.36)*1.4*Lt;}else{a=pow(max(0.,1.-r),2.5);c=vec3(1.9,2.3,.55)*2.2;}gl_FragColor=vec4(c,a*A);}`}));
 m.frustumCulled=false;m.renderOrder=6;scene.add(m);
 // flock: leaves the forest on the left, wheels across the falls and away over the ridge
 const B=44,fo=[];for(let i=0;i<B;i++){const row=Math.ceil(i/2),sd=i%2?1:-1;fo.push(-row*1.9-r()*1.3,(r()-.5)*2.6,sd*row*1.25+(r()-.5)*1.4,r())}
 const bg=new THREE.InstancedBufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute([.42,0,0,-.30,0,.07,-.30,0,-.07,-.30,0,0,-.52,0,.10,-.52,0,-.10,.16,0,.04,-.12,0,.05,.04,0,.44,-.13,0,.40,-.12,0,.92,.16,0,-.04,-.12,0,-.05,.04,0,-.44,-.13,0,-.40,-.12,0,-.92],3));bg.setIndex([0,1,2,3,4,5,6,7,8,7,9,8,8,9,10,11,13,12,12,13,14,13,15,14]);bg.setAttribute('f',new THREE.InstancedBufferAttribute(new Float32Array(fo),4));bg.instanceCount=B;
 const e=T.fin,c=Math.cos(e.a),s=Math.sin(e.a),A=[e.x-c*48+s*-85,15,e.z-s*48-c*-85],fu={uT:{value:0},uTime:U.uTime,A:{value:new THREE.Vector3(...A)},D:{value:new THREE.Vector2(-s,c)}};
 const fm=new THREE.Mesh(bg,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:fu,vertexShader:`attribute vec4 f;uniform float uT,uTime;uniform vec3 A;uniform vec2 D;void main(){float fl=sin(uTime*(8.+f.w*2.)+f.w*30.)*step(.25,sin(uTime*.7+f.w*9.)+.8);vec3 p=position*1.25;float z=abs(p.z);p.y+=fl*z*.55-z*z*.08;float d=uT*10.5+f.x;vec2 sd=vec2(-D.y,D.x);float bend=sin(d*.022)*16.;vec3 w=A+vec3(D.x,0.,D.y)*d+vec3(sd.x,0.,sd.y)*(bend+f.z)+vec3(0.,f.y+d*.12+sin(uT*.8+f.w*6.)*.7,0.);w+=vec3(D.x,0.,D.y)*p.x+vec3(sd.x,0.,sd.y)*p.z+vec3(0.,p.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:'void main(){gl_FragColor=vec4(.86,.85,.80,1.);}'}));fm.frustumCulled=false;fm.visible=false;scene.add(fm);
 return{N,drips,flock:t=>{fm.visible=t>0&&t<40;fu.uT.value=t}}}
