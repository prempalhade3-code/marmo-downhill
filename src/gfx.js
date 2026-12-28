// Shared rendering core: atmosphere, baked procedural textures, volumetric cloud sky, material patching.
import * as THREE from 'three';
import {T,SUN} from './terrain.js';
export const sunV=new THREE.Vector3(...SUN);
export const U={uTree:null,uTime:{value:0},uLM:{value:null},uWind:{value:1},uCam:{value:new THREE.Vector3()},uFocus:{value:new THREE.Vector3()},uMar:{value:null},uRock:{value:null},uRockN:{value:null},uGrd:{value:null},uGrdN:{value:null},uAir:{value:new THREE.Vector3()},uLit:{value:null},uBark:{value:null},uBarkN:{value:null},uWea:{value:null},uWet:{value:[]},uWw:{value:[1,1,1,1,1,1,1]},uWd:{value:new THREE.Vector2(1,.5)},uDrift:{value:new THREE.Vector3()},uTod:{value:new THREE.Vector4(1,1,1,0)},uSway:{value:new THREE.Vector2()},uBm:{value:new THREE.Vector4(0,-999,0,0)},uSpd:{value:0}};
const S3=SUN.map(v=>v.toFixed(4)).join(',');
export const FOG=`
const vec3 SUND=vec3(${S3});
vec3 airlight(vec3 r){float s=max(dot(r,SUND),0.);return mix(vec3(.50,.645,.80),vec3(.70,.77,.83),exp(-abs(r.y)*5.))*.92+vec3(1.,.70,.40)*(pow(s,5.)*.24+pow(s,40.)*.25);}
float haze(vec3 w,float dens,vec3 cam){float d=length(w);vec3 r=w/max(d,1e-3);float b=.0062,t=r.y*b;float ig=abs(t)<1e-5?d:(1.-exp(-d*t))/t;return 1.-exp(-dens*.62*exp(-b*max(cam.y,0.))*ig-.00013*d*(1.-exp(-d*.0016)));}
vec3 air2(vec3 r,float h){return airlight(r)*mix(vec3(.66,.88,.94),vec3(.92,.99,1.),h)*mix(.80,.95,h);}`;
// shallow streams that cross the stairs: x = water, y = dampness around it
export const WET=`uniform vec4 uWet[7];uniform float uWw[7];
vec2 wetf(float s,float l){vec2 o=vec2(0.);for(int i=0;i<7;i++){vec4 w=uWet[i];float L=abs(w.y),t=(s-w.x)/L;if(t<-.6||t>2.2)continue;float sd=sign(w.y),lc=sd*(w.w+.3)*(1.-2.*smoothstep(w.z,1.,t)*1.02)+(sin(s*.83)*.34+sin(s*2.1+1.)*.16)*smoothstep(0.,.2,t)*smoothstep(1.,.8,t);float wd=(.62+.24*sin(s*.61+w.x)+.13*sin(s*1.9))*uWw[i];float d=abs(l-lc)/wd,in1=smoothstep(-.03,.02,t)*smoothstep(1.04,.99,t);o.x=max(o.x,(1.-smoothstep(.72,1.,d))*in1);float dm=(1.-smoothstep(.9,3.4,d))*smoothstep(-.25,.02,t)*smoothstep(1.5,.95,t);dm=max(dm,smoothstep(1.,1.12,t)*smoothstep(2.1,1.1,t)*(1.-smoothstep(1.5,4.5,abs(l+sd*w.w*.7)))*.55);o.y=max(o.y,dm);}return o;}`;
const C=THREE.ShaderChunk;
C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif';
C.fog_vertex='#ifdef USE_FOG\nvFogW=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif';
C.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogDensity;varying vec3 vFogW;\n'+FOG+'\n#endif';
C.fog_fragment='#ifdef USE_FOG\n{float hh=haze(vFogW,fogDensity,cameraPosition);gl_FragColor.rgb=mix(gl_FragColor.rgb,air2(normalize(vFogW),hh),hh);}\n#endif';
export const WIND=`
uniform float uTime;uniform float uWind;uniform vec2 uWd;
vec3 windAt(vec3 w,float k){float g=sin(w.x*.045+w.z*.03+uTime*.9)*.5+.5;g=.35+g*g*.9;return vec3(sin(uTime*1.7+w.x*.32+w.z*.21)+.55*sin(uTime*3.9+w.x*.9),.25*sin(uTime*2.3+w.z*.7),cos(uTime*1.4+w.z*.29)*.7+.4*sin(uTime*4.6+w.z*1.1))*g*k*uWind+vec3(uWd.x,-.10*length(uWd),uWd.y)*.13*g*k;}`;
// opts: vp/vb(GLSL vertex pars/body after begin_vertex) fp, color, rough, normal, post(after lights), key
const OPT=new WeakMap();
export function patch(m,o={}){OPT.set(m,o);m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.u||{});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;\n'+(o.wind?WIND:'')+(o.vp||''))
   .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.vb||''))
   .replace('#include <project_vertex>','#include <project_vertex>\nvWP=transpose(mat3(viewMatrix))*mvPosition.xyz+cameraPosition;\n#ifndef FLAT_SHADED\nvWN=transpose(mat3(viewMatrix))*transformedNormal;\n#endif\n'+(o.ve||''));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;uniform sampler2D uLM;uniform vec4 uBm;uniform vec2 uSway;'+(o.wind||o.time?'uniform float uTime;':'')+'\n'+(o.fp||''))
   .replace('#include <map_fragment>','#include <map_fragment>\n'+(o.color||''))
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(o.rough||''))
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(o.normal||''))
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {vec4 lm=texture2D(uLM,vWP.xz/${T.S.toFixed(1)}+.5);float sv=smoothstep(lm.r-4.,lm.r+9.,vWP.y);float up=clamp((vWP.y-lm.b)/26.,0.,1.);float ao=mix(lm.g,1.,up)*mix(1.-lm.a*.16,1.,clamp((vWP.y-lm.b-2.)/14.,0.,1.));
   reflectedLight.directDiffuse*=sv;reflectedLight.directSpecular*=sv;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao*mix(.55,1.,sv);
   {float cn=lm.a*(1.-clamp((vWP.y-lm.b-6.)/16.,0.,1.));reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.86,1.04,.74),cn);vec4 cs=texture2D(uLM,(vWP.xz+SUND.xz*13.)/1440.+.5);float k=smoothstep(.12,.70,cs.a)*(1.-clamp((vWP.y-cs.b-9.)/9.,0.,1.));if(k>.01){vec2 q=vWP.xz-SUND.xz/SUND.y*vWP.y+uSway;float n=sin(q.x*.9+sin(q.y*.7)*1.7)*sin(q.y*1.1+sin(q.x*.53)*2.1)*.55+sin(q.x*2.3+sin(q.y*1.9)*1.5)*sin(q.y*2.7+sin(q.x*1.7)*1.3)*.30+sin(q.x*5.3+q.y*2.1)*sin(q.y*6.1-q.x*1.3)*.14;float c=mix(1.,smoothstep(.16,.44,n)*.95+.05,k);reflectedLight.directDiffuse*=c;reflectedLight.directSpecular*=c;}}
   if(uBm.w>.01){float bd=length(vWP-uBm.xyz);if(bd<1.6)reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.84,.6)*1.25*uBm.w*smoothstep(1.6,1.,bd)*max(dot(normalize(vNormal),normalize(mat3(viewMatrix)*SUND)),0.);}
   ${o.post||''}}`);
 };m.customProgramCacheKey=()=>o.key||JSON.stringify([o.vp,o.vb,o.fp,o.color,o.rough,o.normal,o.post,o.wind,o.time]);return m}
// ---- distance behaviour. Nothing is switched on or off while it has a visible size:
// R: every instance shrinks to nothing over the last third of its own range (range follows its size on screen, spread per instance)
// D: merged geometry thins out pixel by pixel far away.  T: two detail levels share the pixels of a tree while one hands over to the other.
// B: cards leave a bush one by one with distance while the remaining ones widen.
// leaf-sized clumps, fixed to the plant itself, so a hand-over has no screen pattern
export const CLUMP='fract(sin(dot(floor(vLP*CS+.5),vec3(12.9898,78.233,37.719)))*43758.5453)';
export const reach=(far,px,sc,x,z)=>{const h=x*.37+z*.71;return Math.min(far,px*sc)*(.62+.38*(h-Math.floor(h)))};
export function variant(m,kind,a,b=0,c=0,d=0){const o=OPT.get(m)||{},n={...o,u:{...o.u,uR:{value:new THREE.Vector4(a,b,c,d)}}};if(o.key)n.key=o.key+kind;const k=x=>kind.includes(x);
 if(k('R')||k('T')||k('B'))n.vp=(o.vp||'')+'uniform vec4 uR;'+(k('T')?'varying float vD;varying vec3 vLP;':'')+(k('B')?'attribute vec4 aK;':'');
 if(k('B'))n.vb=`{float D=distance(instanceMatrix[3].xyz,cameraPosition),f=clamp(pow(12./max(D,12.),1.1),.07,1.),g=1.-smoothstep(f,f*1.25+.004,aK.w);transformed=aK.xyz+(transformed-aK.xyz)*g*min(pow(f,-.4),2.1);}`+(o.vb||'');
 if(k('R'))n.vb=(n.vb||o.vb||'')+`
{vec3 io=instanceMatrix[3].xyz;float fr=min(uR.x,uR.y*length(instanceMatrix[0].xyz))*(.62+.38*fract(io.x*.37+io.z*.71));transformed*=1.-smoothstep(.66,1.,distance(io,cameraPosition)/fr);}`;
 if(k('T')){n.vb=(o.vb||'')+'\nvD=distance(instanceMatrix[3].xyz,cameraPosition);vLP=position;if(vD<uR.x||vD>uR.w)transformed*=0.;';n.fp=(o.fp||'')+'uniform vec4 uR;varying float vD;varying vec3 vLP;\n#define CS 2.7\n';n.color=`{float ig=${CLUMP};if(ig>=smoothstep(uR.x,uR.y,vD)||ig<smoothstep(uR.z,uR.w,vD))discard;}`+(o.color||'')}
 if(k('D')){n.vp=(o.vp||'')+'varying vec3 vLP;';n.vb=(o.vb||'')+'\nvLP=position;\n';n.fp=(o.fp||'')+'uniform vec4 uR;varying vec3 vLP;\n#define CS 2.1\n';n.color=`{float e=length(vWP-cameraPosition)/uR.x;if(e>.6&&${CLUMP}<smoothstep(.6,1.,e))discard;}`+(o.color||'')}
 return patch(m.clone(),n)}
// ---------- GPU baking ----------
const NOISE=`
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float pn(vec2 p,float P){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
#define G(o) dot(h2(mod(i+o,P))*2.-1.,f-o)
return mix(mix(G(vec2(0,0)),G(vec2(1,0)),u.x),mix(G(vec2(0,1)),G(vec2(1,1)),u.x),u.y)*1.5;}
float fb(vec2 u,float P,int o){float a=.5,s=0.;for(int i=0;i<8;i++){if(i>=o)break;s+=a*pn(u*P+float(i)*3.,P);P*=2.;a*=.5;}return s;}
float rg(vec2 u,float P,int o){float a=.5,s=0.;for(int i=0;i<8;i++){if(i>=o)break;float n=1.-abs(pn(u*P,P))*1.6;s+=a*n*n;P*=2.;a*=.5;}return s;}
vec3 vor(vec2 u,float P){vec2 p=u*P,i=floor(p),f=fract(p);float a=9.,b=9.;float id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),q=h2(mod(i+g,P));vec2 r=g+q-f;float d=dot(r,r);if(d<a){b=a;a=d;id=q.x;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b)-sqrt(a),id);}`;
let quad,cam;const run=(r,mat,rt)=>{quad||=new THREE.Mesh(new THREE.PlaneGeometry(2,2));cam||=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.material=mat;quad.frustumCulled=false;const p=r.getRenderTarget();r.setRenderTarget(rt);r.render(quad,cam);r.setRenderTarget(p)};
const V='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function bake(r,size,body,type=THREE.UnsignedByteType,u={}){const rt=new THREE.WebGLRenderTarget(size,size,{type,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,depthBuffer:false});rt.texture.anisotropy=5;
 run(r,new THREE.ShaderMaterial({vertexShader:V,fragmentShader:'varying vec2 vUv;'+NOISE+body,uniforms:u,depthTest:false}),rt);return rt.texture}
const nrm=(r,size,tex,k)=>bake(r,size,`uniform sampler2D t;void main(){float e=1./${size}.;float a=texture2D(t,vUv-vec2(e,0.)).a,b=texture2D(t,vUv+vec2(e,0.)).a,c=texture2D(t,vUv-vec2(0.,e)).a,d=texture2D(t,vUv+vec2(0.,e)).a;gl_FragColor=vec4(normalize(vec3((a-b)*${k.toFixed(1)},(c-d)*${k.toFixed(1)},1.))*.5+.5,1.);}`,THREE.UnsignedByteType,{t:{value:tex}});
export function bakeTextures(r){ // colours are stored as sqrt(linear)
 U.uRock.value=bake(r,1024,`void main(){vec2 u=vUv;vec2 w=u+vec2(fb(u,4.,4),fb(u+.37,4.,4))*.06;float st=fb(vec2(w.x,w.y*3.),4.,6);vec2 w2=w+vec2(fb(u+.1,16.,4),fb(u+.6,16.,4))*.035;vec3 v=vor(w2*vec2(1.,2.),4.),v2=vor(w2.yx*vec2(1.,2.)+.2,9.);
  float cr=mix(.74,1.,smoothstep(0.,.045,v.y))*mix(.86,1.,smoothstep(0.,.05,v2.y));float h=.42+st*.55+(rg(w2,6.,6)-.45)*.55+(v.z-.5)*.26+(v2.z-.5)*.13;h*=cr;float f=fb(u,32.,5);h=clamp(h+f*.26,0.,1.);
  vec3 c=mix(vec3(.105,.10,.092),vec3(.36,.345,.31),smoothstep(.15,.85,h+f*.2));c=mix(c,vec3(.33,.27,.19),smoothstep(.05,.4,fb(u+.6,3.,5))*.45);c=mix(c,vec3(.42,.43,.38),smoothstep(.22,.4,fb(u+.15,12.,4))*.5);c=mix(c,vec3(.13,.17,.06),smoothstep(.1,.42,fb(u+.8,7.,5))*.55);
  gl_FragColor=vec4(sqrt(c*(.7+.3*cr)),h);}`);
 U.uRockN.value=nrm(r,1024,U.uRock.value,9);
 U.uGrd.value=bake(r,1024,`void main(){vec2 u=vUv;float a=0.;for(int i=0;i<4;i++){float fi=float(i);vec2 w=u+vec2(fb(u+fi*.21,8.,2))*.03;a=max(a,(1.-abs(pn(vec2(w.x*(1.+mod(fi,2.)*.0),w.y)*vec2(110.-fi*16.,20.+fi*22.)+fi*9.,2048.))*2.4)*(.6+.4*pn(u*(26.+fi*4.),26.+fi*4.)));}
  float p=fb(u,6.,5),cl=fb(u+.5,24.,4);float h=clamp(.25+a*.6+cl*.35,0.,1.);vec3 g=mix(vec3(.028,.055,.012),vec3(.15,.23,.05),h);g=mix(g,vec3(.23,.24,.07),smoothstep(.02,.45,p)*.5*h);
  g=mix(g,vec3(.12,.085,.05)*(.6+h*.6),smoothstep(.22,.42,fb(u+.33,9.,5))*.8);gl_FragColor=vec4(sqrt(g),h);}`);
 U.uGrdN.value=nrm(r,1024,U.uGrd.value,4);
 // weathering: r cracks, g lichen, b moss, a pitted height
 U.uWea.value=bake(r,1024,`void main(){vec2 u=vUv;vec2 w=u+vec2(fb(u,5.,5),fb(u+.43,5.,5))*.09;vec3 v=vor(w,3.),v2=vor(w*1.+.31,7.);float gate=smoothstep(-.05,.3,fb(u+.77,4.,3));float c=max((1.-smoothstep(.0,.016,v.y))*smoothstep(-.1,.2,fb(u+.2,3.,3)),(1.-smoothstep(0.,.02,v2.y))*gate*.7);
  float l=0.;for(int i=0;i<3;i++){float fi=float(i);vec3 q=vor(u+vec2(fb(u+fi*.3,20.,3))*.018,9.+fi*8.);l=max(l,smoothstep(.36,.27,q.x+.07*fb(u,40.,3))*step(.62,q.z));}
  float m=fb(u+.5,5.,7)+.35*fb(u+.1,40.,4);float p=.5+.6*fb(u+.9,12.,6)-.5*(1.-smoothstep(.05,.3,vor(u+fb(u,30.,2)*.02,46.).x))*step(.0,fb(u+.33,8.,3));gl_FragColor=vec4(clamp(c,0.,1.),l,clamp(m+.5,0.,1.),clamp(p,0.,1.));}`);
 // deep, plated bark; tiles both ways
 U.uBark.value=bake(r,1024,`void main(){vec2 u=vUv;vec2 w=u+vec2(fb(vec2(u.x,u.y),4.,5)*.05,fb(u+.3,4.,4)*.05);vec2 q=vec2(w.x*3.,w.y);vec3 v=vor(q*vec2(1.,1.),6.);vec2 g=vec2(w.x,w.y);float rd=0.,a=.6;float P=14.;for(int i=0;i<4;i++){float n=abs(pn(vec2(g.x*P,g.y*P*.25),P));rd+=a*pow(1.-n*1.5<0.?0.:1.-n*1.5,2.);P*=2.;a*=.5;}
  float gro=smoothstep(.0,.22,v.y);float h=clamp(gro*.62+.2+fb(u,28.,5)*.45-rd*.24,0.,1.);vec3 c=mix(vec3(.030,.022,.016),vec3(.19,.145,.105),h);c=mix(c,vec3(.27,.255,.215),smoothstep(.1,.42,fb(u+.6,6.,5))*.55*h);c=mix(c,vec3(.13,.075,.045),smoothstep(.05,.4,fb(u+.2,9.,4))*.4);gl_FragColor=vec4(sqrt(c),h);}`);
 U.uBarkN.value=nrm(r,1024,U.uBark.value,7);U.uLit.value=litter();
 U.uMar.value=bake(r,2048,`float vein(vec2 u,float P,float w,float s){vec2 q=u+vec2(fb(u+s,P,6),fb(u+s+.41,P,6))*.16;float n=abs(fb(q+s,P,5));return pow(1.-smoothstep(0.,w,n),1.6);}
  void main(){vec2 u=vUv;float cloud=fb(u+vec2(fb(u,3.,4))*.2,3.,6);vec3 c=mix(vec3(.80,.775,.725),vec3(.66,.655,.64),smoothstep(-.25,.4,cloud));
  float m=vein(u,2.,.05,.1)*smoothstep(-.3,.3,fb(u+.7,3.,3)),n=vein(u,4.,.035,.6)*.6,f=vein(u,9.,.05,.3)*.32;c=mix(c,vec3(.27,.28,.29),clamp(m*.75+f*.5,0.,.85));c=mix(c,vec3(.50,.36,.19),n*.62);
  c*=.965+.06*fb(u,64.,3);gl_FragColor=vec4(sqrt(c),clamp(m+n+f,0.,1.));}`)}
function litter(){const S=1024,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');let q=4711;const r=()=>{q=q*16807%2147483647;return q/2147483647};
 const cols=[[28,42,20],[34,48,27],[22,50,17],[40,55,34],[46,58,42],[16,46,24],[80,38,20],[96,42,17],[30,30,13],[24,26,11]];
 const leaf=(x,y,a,l,w,k,al)=>{for(const ox of[-S,0,S])for(const oy of[-S,0,S]){if(x+ox<-80||x+ox>S+80||y+oy<-80||y+oy>S+80)continue;g.save();g.translate(x+ox,y+oy);g.rotate(a);const o=cols[k];g.globalAlpha=al;g.fillStyle='rgba(8,6,3,.5)';g.beginPath();g.ellipse(3,4,w*.8,l*.52,0,0,7);g.fill();const G=g.createLinearGradient(-w,0,w,0);G.addColorStop(0,`hsl(${o[0]},${o[1]}%,${o[2]*.7}%)`);G.addColorStop(.5,`hsl(${o[0]},${o[1]}%,${o[2]*1.12}%)`);G.addColorStop(1,`hsl(${o[0]+5},${o[1]}%,${o[2]}%)`);g.fillStyle=G;g.beginPath();g.moveTo(0,-l*.5);g.bezierCurveTo(w,-l*.25,w*.9,l*.3,0,l*.5);g.bezierCurveTo(-w*.9,l*.3,-w,-l*.25,0,-l*.5);g.fill();g.strokeStyle=`hsla(${o[0]},30%,${o[2]*1.7}%,.6)`;g.lineWidth=1.3;g.beginPath();g.moveTo(0,-l*.5);g.lineTo(0,l*.62);for(let t=-.3;t<.4;t+=.17){g.moveTo(0,l*t);g.lineTo(w*.5,l*(t-.13));g.moveTo(0,l*t);g.lineTo(-w*.5,l*(t-.13))}g.stroke();g.restore()}};
 for(let i=0;i<900;i++)leaf(r()*S,r()*S,r()*6.3,26+r()*46,7+r()*11,(i<600?[0,1,2,8,9][r()*5|0]:r()*8|0),i<350?.75:1);
 g.globalAlpha=1;for(let i=0;i<70;i++){const x=r()*S,y=r()*S,a=r()*6.3,l=40+r()*90;g.strokeStyle=`hsl(26,24%,${14+r()*16}%)`;g.lineWidth=1.5+r()*3;for(const o of[-S,0,S])for(const p of[-S,0,S]){g.beginPath();g.moveTo(x+o,y+p);g.lineTo(x+o+Math.cos(a)*l,y+p+Math.sin(a)*l);g.stroke()}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
export function makeLM(){const n=T.n,d=new Uint16Array(n*n*4),h=THREE.DataUtils.toHalfFloat;for(let i=0;i<n*n;i++){d[i*4]=h(T.sh[i]);d[i*4+1]=h(T.ao[i]);d[i*4+2]=h(T.H[i]);d[i*4+3]=h(T.canopy?T.canopy[i]:0)}
 const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;U.uLM.value=t}
// ---------- Sky: clouds are ray-marched once into a panorama ----------
export async function buildSky(r,scene,tick){
 const W=4096,Hh=1024,rt=new THREE.WebGLRenderTarget(W,Hh,{type:THREE.HalfFloatType,depthBuffer:false});rt.texture.wrapS=THREE.RepeatWrapping;
 const mat=new THREE.ShaderMaterial({depthTest:false,vertexShader:V,fragmentShader:`varying vec2 vUv;${FOG}
 float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float dn(vec3 p,int o){float h=(p.y-1100.)/1500.;if(h<0.||h>1.)return 0.;vec3 q=p*.00052+vec3(3.1,0.,7.7);float a=.5,s=0.;for(int i=0;i<6;i++){if(i>=o)break;s+=a*n3(q);q=q*2.13+vec3(1.7,.3,2.9);a*=.5;}
  float cov=.47+.10*n3(p*.00013+9.);return clamp((s-cov-h*h*.22)*smoothstep(0.,.12,h)*5.,0.,1.);}
 void main(){float az=vUv.x*6.2831853,el=pow(vUv.y,1.5)*1.5707963;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));float s=max(dot(d,SUND),0.);
  vec3 c=mix(vec3(.075,.215,.54),vec3(.30,.50,.76),exp(-d.y*3.2));c=mix(c,airlight(d),exp(-d.y*9.));c+=vec3(1.,.72,.42)*(pow(s,8.)*.10+pow(s,64.)*.35+pow(s,900.)*4.);
  if(d.y>.012){float t0=1100./d.y,t1=min(2600./d.y,t0+9000.);float n=46.,st=(t1-t0)/n;float T=1.,j=hs(vec3(gl_FragCoord.xy,1.));vec3 L=vec3(0.);float md=0.,mw=0.;
   for(float i=0.;i<n;i++){float t=t0+(i+j)*st;vec3 p=d*t;float q=dn(p,6);if(q>.01){float l=0.;for(int k=1;k<5;k++)l+=dn(p+SUND*float(k*k)*42.,4)*float(k)*42.;float a=1.-exp(-q*st*.0052);
     float ph=.55+.9*pow(s,6.)+1.6*pow(s,40.);vec3 li=vec3(1.,.93,.82)*2.0*ph*(exp(-l*.011)+.24*exp(-l*.0022))+mix(vec3(.30,.38,.50),vec3(.52,.62,.76),clamp((p.y-1100.)/1300.,0.,1.));L+=T*a*li;md+=T*a*t;mw+=T*a;T*=1.-a;if(T<.02)break;}}
   float fd=mw>0.?md/mw:0.;L=mix(L,airlight(d)*(1.-T),1.-exp(-fd*.00011));float hz=smoothstep(.012,.05,d.y);c=mix(c,c*T+L,hz);}
  gl_FragColor=vec4(min(c,vec3(30.)),1.);}`});
 const TX=16;rt.scissorTest=true;for(let i=0;i<TX;i++){rt.scissor.set(i*W/TX,0,W/TX,Hh);run(r,mat,rt);r.getContext().flush();await tick(i/TX)}rt.scissorTest=false;
 const SK=`uniform sampler2D t;varying vec3 vD;${FOG}
 vec3 sky(vec3 d){float el=asin(clamp(d.y,-1.,1.));vec2 u=vec2(atan(d.z,d.x)/6.2831853,pow(max(el,0.)/1.5707963,1./1.5));vec3 c=textureLod(t,vec2(fract(u.x),clamp(u.y,.001,.999)),0.).rgb;return d.y<0.?mix(airlight(d),vec3(.10,.13,.07),smoothstep(0.,-.35,d.y)*G):c;}`;
 const dome=new THREE.Mesh(new THREE.SphereGeometry(6000,64,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:rt.texture},uTod:U.uTod,uMoon:{value:new THREE.Vector3(Math.cos(T.fin.a+.30)*.93,.52,Math.sin(T.fin.a+.30)*.93).normalize()}},defines:{G:'0.'},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:SK+`uniform vec4 uTod;uniform vec3 uMoon;float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 void main(){vec3 d=normalize(vD);vec3 c=sky(d);float s=dot(d,SUND),lum=dot(c,vec3(.3,.6,.1));c+=vec3(1.,.86,.62)*smoothstep(.99985,.99994,s)*40.*step(length(c),6.)*(1.-smoothstep(.1,.5,uTod.w));
 if(uTod.w>0.){float w=uTod.w,e=max(d.y,0.),cl=smoothstep(.45,1.1,lum);vec3 sun=mix(vec3(.10,.15,.36),vec3(.95,.50,.34),exp(-e*4.2))+vec3(1.1,.42,.10)*exp(-e*11.)*.6,nt=mix(vec3(.022,.045,.13),vec3(.20,.27,.46),exp(-e*4.))+vec3(.42,.20,.16)*exp(-e*14.);vec3 k=mix(sun*(1.+cl*vec3(.75,.28,.18)),nt*(1.+cl*.55),smoothstep(.35,1.,w));
  float n=smoothstep(.6,1.,w);vec3 sc=floor(d*190.);float st=h3(sc);k+=vec3(.9,.95,1.)*step(.9972,st)*smoothstep(.62,.0,length(fract(d*190.)-.5))*n*(1.-cl)*1.6*smoothstep(.08,.3,e);
  float m=dot(d,uMoon);k+=(vec3(1.7,1.62,1.45)*smoothstep(.99978,.99984,m)*(.82+.18*h3(floor(d*900.)*.1))+vec3(.30,.36,.50)*(pow(max(m,0.),700.)*.7+pow(max(m,0.),60.)*.22))*smoothstep(.45,.95,w);c=mix(c,k,smoothstep(0.,.45,w));}
 gl_FragColor=vec4(c,1.);}`}));dome.renderOrder=1000;dome.frustumCulled=false;scene.add(dome);
 const es=new THREE.Scene(),ed=new THREE.Mesh(new THREE.SphereGeometry(10,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{t:{value:rt.texture}},defines:{G:'1.'},vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SK+'void main(){vec3 d=normalize(vD);gl_FragColor=vec4(min(sky(d),vec3(5.)),1.);}'}));es.add(ed);
 const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(es,.0,.1,50).texture;scene.environmentIntensity=.86;pm.dispose();
 scene.fog=new THREE.FogExp2(0xb0c4d8,.00082);return rt.texture}
// ---------- Post: bloom, god rays, speed blur, filmic grade ----------
export class Post{constructor(r){this.r=r;this.k=1;const mk=(f,u)=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:'varying vec2 vUv;'+f,uniforms:u,depthTest:false,depthWrite:false});
  this.down=mk(`uniform sampler2D t;uniform vec2 p;uniform float th;void main(){vec3 c=(texture2D(t,vUv+p*vec2(-.5,-.5)).rgb+texture2D(t,vUv+p*vec2(.5,-.5)).rgb+texture2D(t,vUv+p*vec2(-.5,.5)).rgb+texture2D(t,vUv+p*vec2(.5,.5)).rgb)*.25;c=min(c,vec3(12.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,l);}gl_FragColor=vec4(c,1.);}`,{t:{value:null},p:{value:new THREE.Vector2()},th:{value:0}});
  this.up=mk(`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture2D(t,vUv+vec2(x,y)*p).rgb*float((2-abs(x))*(2-abs(y)));gl_FragColor=vec4(c/16.,1.);}`,{t:{value:null},p:{value:new THREE.Vector2()}});this.up.blending=THREE.AdditiveBlending;
  this.fin=mk(`uniform sampler2D t,b,dT,vt;uniform vec2 sun,px,vp;uniform float sp,sv,tm,fade,asp,ev;uniform vec3 tn;
  vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
  void main(){vec2 u=vUv,q=u-vec2(.5,.47);float r=length(q*vec2(asp,1.));vec3 c=texture2D(t,u).rgb;{vec3 n=texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb;vec3 k=c/(1.+c),e=n*.25;e=e/(1.+e);k=clamp(k+clamp((k-e)*.55,-.07,.07),0.,.98);c=mix(k/(1.-k),c,step(3.,max(c.r,c.b)));}float m=smoothstep(.34,1.05,r)*sp;
   if(m>.002){float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);float w=1.;for(int i=1;i<8;i++){float k=(float(i)+j-.5)/7.;c+=texture2D(t,u-q*k*m*.075).rgb;w+=1.;}c/=w;}
   {vec4 f=vec4(0.);float zc=texture2D(dT,u).r,w=0.;float lz=1./(1.0001-zc);for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 o=u+(vec2(x,y)*1.2-.6)*vp;float zz=1./(1.0001-texture2D(dT,o).r);float k=1./(.04+abs(zz-lz)/lz);f+=texture2D(vt,o)*k;w+=k;}f/=w;c=c*(1.-f.a)+f.rgb;}
   c+=texture2D(b,u).rgb*.055;
   if(sv>.01){vec2 d=(sun-u)*vec2(1.);float g=0.,j=fract(sin(dot(gl_FragCoord.xy,vec2(39.34,11.135)))*4758.5453);for(int i=0;i<20;i++){vec2 k=u+d*(float(i)+j)/20.*.9;float z=texture2D(dT,k).r;g+=step(.99999,z)*(1.-float(i)/26.);}g/=20.;c+=vec3(1.,.80,.52)*g*sv*.30*exp(-length(d*vec2(asp,1.))*1.6);}
   c*=1.-.30*smoothstep(.45,1.15,r);c=aces(c*tn*1.28*ev);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,.99);c+=(vec3(.006,.010,.020))*(1.-l);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.16);
   c+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(c*fade,1.);}`,{t:{value:null},b:{value:null},dT:{value:null},vt:{value:null},vp:{value:new THREE.Vector2()},sun:{value:new THREE.Vector2()},px:{value:new THREE.Vector2()},sp:{value:0},sv:{value:0},tm:{value:0},fade:{value:1},ev:{value:1},tn:{value:new THREE.Vector3(1,1,1)},asp:{value:1}});
  // Low mist, marched against the scene depth and lit by the same sun: mountain shade, canopy gaps, and the real shadow map up close
  this.vol=mk(`uniform sampler2D dT,uLM,uRock;uniform sampler2DShadow sm;uniform mat4 pi,cw,smM;uniform vec3 cp;uniform float uTime,hasS,mk;uniform vec4 mA[3];uniform vec4 uTod;${FOG}
  void main(){float z=texture2D(dT,vUv).r;vec4 v=pi*vec4(vUv*2.-1.,z*2.-1.,1.);v.xyz/=v.w;vec3 rd=(cw*vec4(v.xyz,0.)).xyz;float D=length(rd);rd/=D;D=z>.99999?760.:min(D,760.);
   float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float s=max(dot(rd,SUND),0.);float ph=.34+.55*pow(s,3.)+1.5*pow(s,14.);vec3 L=vec3(0.);float T=1.,pt=0.;const float N=13.;float an=(degrees(acos(clamp(-dot(rd,SUND),-1.,1.)))-39.6)/3.2;vec3 rb=clamp(vec3(1.-abs(an-.86)*3.6,1.-abs(an-.56)*3.4,1.-abs(an-.24)*3.4),0.,1.);rb.r+=.35*clamp(1.-abs(an-.08)*7.,0.,1.);
   for(float i=0.;i<N;i++){if(T<.02)break;float t1=(i+1.)/N,t=(i+j)/N;t1=D*t1*t1*(.35+.65*t1);t=D*t*t*(.35+.65*t);float dt=t1-pt;pt=t1;vec3 p=cp+rd*t;vec4 lm=texture2D(uLM,p.xz/1440.+.5);float h=max(p.y-max(lm.b,0.),0.);
    float n=texture2D(uRock,p.xz*.0031+vec2(uTime*.0007,0.)).a*.65+texture2D(uRock,p.xz*.0127-vec2(uTime*.0013,uTime*.0006)+p.y*.004).a*.35;float bank=smoothstep(.40,.62,n);
    float d=exp(-h*.15)*bank*.0125*(.45+.9*lm.a)+lm.a*exp(-h*.06)*.0034+exp(-h*.035)*smoothstep(.36,.66,n)*.0022+exp(-max(p.y,0.)*.024)*.0010+.00007;d*=smoothstep(2.,16.,t)*mk;float mm=0.;for(int q=0;q<3;q++){vec3 e=(p-mA[q].xyz)/mA[q].w;e.y*=.8;mm+=exp(-dot(e,e)*2.2);}d+=mm*(.016+.022*n)*smoothstep(3.,14.,t);
    float lit=smoothstep(lm.r-6.,lm.r+12.,p.y);float up=max(15.-h,0.);vec2 q=(p.xz+SUND.xz/SUND.y*up);float cv=texture2D(uLM,q/1440.+.5).a*step(.01,up);vec2 e=q*.105;float ck=smoothstep(.50,.66,texture2D(uRock,e*.19).a*.6+texture2D(uRock,e*.61+.3).a*.4);lit*=mix(1.,ck*1.5,cv);
    if(hasS>.5&&t<62.){vec4 sc=smM*vec4(p,1.);vec3 c=sc.xyz/sc.w;if(c.x>.01&&c.x<.99&&c.y>.01&&c.y<.99&&c.z<1.){float sh=texture(sm,vec3(c.xy,c.z-.0006));lit*=mix(sh,1.,smoothstep(.36,.49,max(abs(c.x-.5),abs(c.y-.5))));}}
    float a=1.-exp(-d*dt);L+=T*a*(rb*min(mm,1.)*1.5*(.35+.65*lit)*(1.-uTod.w)+vec3(1.,.86,.62)*uTod.rgb*2.6*ph*lit*(1.-.8*uTod.w)+mix(vec3(.40,.50,.50),vec3(.34,.46,.36),lm.a)*mix(.55,1.,lm.g));T*=1.-a;}
   gl_FragColor=vec4(L,1.-T);}`,{dT:{value:null},uLM:U.uLM,uRock:U.uRock,uTime:U.uTime,sm:{value:null},pi:{value:new THREE.Matrix4()},cw:{value:new THREE.Matrix4()},smM:{value:new THREE.Matrix4()},cp:{value:new THREE.Vector3()},hasS:{value:0},mk:{value:1},uTod:U.uTod,mA:{value:[new THREE.Vector4(0,-999,0,1),new THREE.Vector4(0,-999,0,1),new THREE.Vector4(0,-999,0,1)]}});
  this.volOn=true;this.l=[]}
 size(w,h){this.main?.dispose();this.vt?.dispose();this.vt=new THREE.WebGLRenderTarget(Math.max(2,w/3|0),Math.max(2,h/3|0),{type:THREE.HalfFloatType,depthBuffer:false});this.l.forEach(x=>x.dispose());this.main=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:this.ms??4,depthTexture:new THREE.DepthTexture(w,h)});this.l=[];for(let i=0;i<6;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);this.l.push(new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false}))}}
 render(scene,cam,sp,t){const r=this.r,l=this.l,m=this.main;r.setRenderTarget(m);r.render(scene,cam);r.autoClear=false;const info={...r.info.render};this.info=info;
  {const u=this.vol.uniforms,s=this.sun?.shadow;u.dT.value=m.depthTexture;u.pi.value.copy(cam.projectionMatrixInverse);u.cw.value.copy(cam.matrixWorld);u.cp.value.copy(cam.position);const dt=s?.map?.depthTexture;u.sm.value=dt||(this.noS||=(()=>{const t=new THREE.DepthTexture(1,1);t.compareFunction=THREE.LessEqualCompare;return t})());u.hasS.value=dt?1:0;if(dt)u.smM.value.copy(s.matrix);run(r,this.vol,this.vt)}
  let src=m;for(let i=0;i<l.length;i++){this.down.uniforms.t.value=src.texture;this.down.uniforms.p.value.set(1/src.width,1/src.height);this.down.uniforms.th.value=i?0:1.15;run(r,this.down,l[i]);src=l[i]}
  for(let i=l.length-1;i>0;i--){this.up.uniforms.t.value=l[i].texture;this.up.uniforms.p.value.set(1/l[i].width,1/l[i].height);run(r,this.up,l[i-1])}
  const f=this.fin.uniforms,p=cam.position.clone().addScaledVector(sunV,1000).project(cam),dir=cam.getWorldDirection(new THREE.Vector3()).dot(sunV);f.sun.value.set(p.x*.5+.5,p.y*.5+.5);f.sv.value=THREE.MathUtils.smoothstep(dir,.25,.85)*(1-U.uTod.value.w);f.t.value=m.texture;f.b.value=l[0].texture;f.dT.value=m.depthTexture;f.vt.value=this.vt.texture;f.vp.value.set(1/this.vt.width,1/this.vt.height);f.sp.value=sp;f.px.value.set(1/m.width,1/m.height);f.tm.value=t%7;f.asp.value=m.width/m.height;run(r,this.fin,null);r.autoClear=true}}
