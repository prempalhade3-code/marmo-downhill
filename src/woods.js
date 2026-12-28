// The forest that covers the ranges beyond the playable valley: tens of thousands of crowns standing on the real slopes.
import * as THREE from 'three';
import {clamp,lerp,smooth,rng,noise2} from './util.js';
import {U} from './gfx.js';
export function buildWoods(scene,peaks){const r=rng(9099),P=[],Q=[],{look,shade}=peaks;
 for(let d=715;d<5200;){const sp=lerp(13.5,33,smooth(700,2700,d))+Math.max(0,d-2700)*.013,n=Math.floor(6.283*d/sp);
  for(let i=0;i<n;i++){const a=(i+r())/n*6.283,D=d+(r()-.5)*sp*1.3;let k=1;let x=Math.cos(a)*D,z=Math.sin(a)*D;if(D<1300){k=lerp(1/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),1,smooth(690,1300,D));x*=k;z*=k}
   if(Math.max(Math.abs(x),Math.abs(z))<722)continue;const h=look(x,z),e=sp*.7;if(h<2)continue;const gx=(look(x+e,z)-look(x-e,z))/(2*e),gz=(look(x,z+e)-look(x,z-e))/(2*e),sl=Math.hypot(gx,gz);
   // a few sheer faces stay bare; everything else carries forest
   const bare=noise2(x*.0042+7,z*.0042)+.4*noise2(x*.016,z*.016+4);if(sl>1.15&&bare>.30+Math.max(0,2.2-sl)*.22)continue;if(sl>3.4&&r()<.6)continue;
   const m=noise2(x*.0046+50,z*.0046),kind=r()<smooth(520,1100,h+m*200)*.55?1:m>.12?(r()<.6?2:0):m<-.2?(r()<.55?0:3):(r()<.5?0:3),big=r()<.09?1.45:1;
   const s=sp/8*(1.05+r()*.62)*big;P.push(x,h-s*(1.2+Math.min(sl,2)*1.6),z,s);Q.push(kind,(.70+r()*.5)*(1+m*.18),clamp(noise2(x*.006+3,z*.006)*1.3+(r()-.5)*.9,-1,1),shade(x,z))}d+=sp*.80}
 const N=P.length/4,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-4,-.6,0,4,-.6,0,4,15.4,0,-4,15.4,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('ip',new THREE.InstancedBufferAttribute(new Float32Array(P),4));g.setAttribute('iq',new THREE.InstancedBufferAttribute(new Float32Array(Q),4));g.instanceCount=N;
 const me=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{t:{value:U.uTree},uTod:U.uTod},vertexShader:`attribute vec4 ip,iq;varying vec2 q,l;varying vec3 ti,W,Rr;varying float Sh;void main(){vec3 d=cameraPosition-ip.xyz;float D=length(d);vec3 f=normalize(vec3(d.x,0.,d.z)+vec3(1e-4,0.,0.));vec3 r=vec3(f.z,0.,-f.x)*(fract(ip.x*3.7)<.5?-1.:1.)*(1.+.45*fract(ip.x*.37+ip.z*.71));vec3 up=normalize(vec3(0.,1.,0.)+f*clamp(d.y/max(D,1.),-.4,.8)*-.75);
  vec3 p=ip.xyz+(r*position.x+up*position.y*.78)*ip.w;q=vec2((iq.x+(position.x+4.)/8.)/6.,(position.y+.6)/16.);l=vec2(position.x/4.,position.y/15.4);ti=iq.y*(iq.z>0.?mix(vec3(1.),vec3(1.20,1.08,.60),iq.z):mix(vec3(1.),vec3(.62,.92,.86),-iq.z));W=p-cameraPosition;Rr=r;Sh=iq.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec2 q,l;varying vec3 ti,W,Rr;varying float Sh;uniform sampler2D t;uniform vec4 uTod;${peaks.HAZE}void main(){vec4 c=texture2D(t,q);float D=length(W);if(c.a<mix(.42,.22,smoothstep(700.,2600.,D)))discard;vec3 al=c.rgb/max(c.a,.25)*ti;vec3 v=-W/D;float lu=dot(al,vec3(.3,.6,.1));vec3 n=normalize(Rr*l.x*.85+vec3(0.,l.y*.9+.05+(lu-.09)*3.,0.)+v*.40);al*=vec3(.80,1.12,.74)*(.8+lu*2.4);float df=max(dot(n,SUND)*.78+.22,0.),h=smoothstep(.1,.75,l.y);
  vec3 col=al*(uTod.rgb*vec3(1.,.90,.62)*3.9*df*Sh*(.35+.65*h)+vec3(.30,.46,.42)*(.25+.75*h)*(.6+.4*Sh));gl_FragColor=vec4(veil(col,W),1.);}`}));me.frustumCulled=false;me.renderOrder=.65;scene.add(me);return{N}}
