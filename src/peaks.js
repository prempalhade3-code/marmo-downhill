// The ranges beyond the valley. Named massifs of different build stand in front of ridge after ridge of lower hills,
// on a polar grid so the near slopes get the triangles.
import * as THREE from 'three';
import {clamp,lerp,smooth,rng,noise2,fbm2,ridge2} from './util.js';
import {T,hAt,SUN} from './terrain.js';
import {U,FOG} from './gfx.js';
import {VIEWS} from './ground.js';
import {R,at,pointAt} from './route.js';
const V3=THREE.Vector3;
export function buildPeaks(scene){const q=rng(4242),M=[];
 // kind 0 forested dome, 1 horn, 2 long cliffed ridge, 3 broken tower group
 const add=(az,d,H,r,k,e=1,rot=0)=>M.push({x:Math.cos(az)*d,z:Math.sin(az)*d,H,r,k,e,c:Math.cos(rot),s:Math.sin(rot),sd:q()*90});
 for(let i=0;i<15;i++){const az=i/15*6.283+q()*.25,k=[0,2,1,0,3,2][i%6];add(az,1050+q()*420,(k===1?390:k===3?350:250)+q()*110,230+q()*150,k,k===2?2.1:1.15,az+1.57+(q()-.5)*.9)}
 for(let i=0;i<15;i++){const az=i/15*6.283+.2+q()*.3,k=[1,2,0,1,3][i%5];add(az,1950+q()*700,(k===1?720:520)+q()*220,410+q()*260,k,k===2?2.3:1.25,az+1.57+(q()-.5)*.8)}
 for(let i=0;i<13;i++){const az=i/13*6.283+.1+q()*.35,k=i%3===0?2:1;add(az,3700+q()*1100,1250+q()*620,860+q()*520,k,k===2?2.2:1.3,az+1.57+(q()-.5)*.5)}
 // the views over the route each get a mountain worth looking at
 VIEWS.forEach((v,i)=>{const p=pointAt(v.s),d=1150+(i%3)*620;M.push({x:p[0]+Math.cos(v.A)*d,z:p[2]+Math.sin(v.A)*d,H:(330+(i%4)*60)*(1+(i%3)*.42),r:230+(i%3)*130,k:[1,3,2,0][i%4]||1,e:1.2,c:Math.cos(v.A+1.57),s:Math.sin(v.A+1.57),sd:i*7.7})});
 const hf=(x,z)=>{const d=Math.max(Math.abs(x),Math.abs(z)),D=Math.hypot(x,z),wx=x+fbm2(x*.0016,z*.0016,3)*320,wz=z+fbm2(x*.0016+7,z*.0016+3,3)*320;let h=40+110*fbm2(x*.0021+2,z*.0021,4)+90*ridge2(x*.0016,z*.0016+4,5);const oc=D<1500?4:D<2800?3:2,rd=ridge2(wx*.0027,wz*.0027,oc)*(oc<3?1.12:1),fine=fbm2(x*.008,z*.008,3)*smooth(4200,1200,D);
  for(const m of M){let a=wx-m.x,b=wz-m.z;const u=(a*m.c+b*m.s)/m.e,w=-a*m.s+b*m.c,an=Math.atan2(w,u),t=Math.hypot(u,w)/m.r*(1+.22*noise2(Math.cos(an)*1.6+m.sd,Math.sin(an)*1.6)+.10*noise2(Math.cos(an)*4+m.sd,Math.sin(an)*4));if(t>2.6)continue;let f;
   if(m.k===0)f=Math.exp(-t*t*1.15)*(1+.10*(rd-.5));else if(m.k===1)f=Math.pow(1/(1+t*t*1.75),1.2)*(1+.42*(rd-.5)*smooth(.02,.6,t));else if(m.k===2)f=(smooth(1.35,.30,t)*.62+Math.exp(-t*t*2.4)*.42)*(1+.30*(rd-.5));else f=Math.exp(-t*t*1.25)*(.78+.42*noise2(x*.0036+m.sd,z*.0036)+.24*(rd-.5));
   f-=.05;if(f>0){const H=m.H*f;h=Math.max(h,H)+Math.min(h,H)*.10}}
  // cliff bands on the steep middle
  const b=62+18*noise2(x*.002,z*.002),qv=h/b,fr=qv-Math.floor(qv);h=lerp(h,(Math.floor(qv)+smooth(.2,.8,fr))*b,.24*smooth(140,420,h)*smooth(-.2,.3,noise2(x*.0019+30,z*.0019)));h+=fine*20*smooth(60,300,h);
  const e=smooth(700,1040,d);return lerp(hAt(clamp(x,-716,716),clamp(z,-716,716))-3-smooth(690,720,d)*8,h,e)};
 const A=720,B=150,P=[],ix=[],HH=new Float32Array((A+1)*(B+1)),rad=j=>690*Math.pow(6400/690,Math.pow(j/B,1.12)),N=[];
 const xy=(i,j)=>{const a=i/A*6.283185,r=rad(j),c=Math.cos(a),s=Math.sin(a),k=lerp(1/Math.max(Math.abs(c),Math.abs(s)),1,smooth(690,1300,r));return[c*r*k,s*r*k]};
 for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const p=xy(i%A,j);const h=j?hf(p[0],p[1]):hAt(clamp(p[0],-716,716),clamp(p[1],-716,716))-26;HH[j*(A+1)+i]=h;P.push(p[0],h,p[1])}
 for(let j=0;j<B;j++)for(let i=0;i<A;i++){const k=j*(A+1)+i;ix.push(k,k+1,k+A+1,k+1,k+A+2,k+A+1)}
 // look up the grid again for shade: is something between this slope and the sun?
 const look=(x,z)=>{const D=Math.hypot(x,z),m=Math.max(Math.abs(x),Math.abs(z));if(m<700)return hAt(x,z);const a=((Math.atan2(z,x)/6.283185+1)%1)*A,t=smooth(690,1300,D),r=D<1300?lerp(m,D,t):D,j=Math.pow(Math.log(Math.max(r,691)/690)/Math.log(6400/690),1/1.12)*B;if(j>=B-1)return 0;const i=a|0,J=j|0,u=a-i,v=j-J,k=J*(A+1)+i;return lerp(lerp(HH[k],HH[k+1],u),lerp(HH[k+A+1],HH[k+A+2],u),v)};
 const sh=new Float32Array(P.length/3);for(let k=0;k<sh.length;k++){let x=P[k*3],y=P[k*3+1]+8,z=P[k*3+2],o=1,st=26;for(let n=0;n<15;n++){x+=SUN[0]*st;y+=SUN[1]*st;z+=SUN[2]*st;o=Math.min(o,clamp(.5+(y-look(x,z))/(8+n*5)));if(o<=0||y>2700)break;st*=1.32}sh[k]=o}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aS',new THREE.BufferAttribute(sh,1));g.setIndex(ix);g.computeVertexNormals();{const n=g.attributes.normal;for(let j=0;j<=B;j++){const a=j*(A+1),b=a+A;for(const c of['X','Y','Z']){const v=(n['get'+c](a)+n['get'+c](b))/2;n['set'+c](a,v);n['set'+c](b,v)}}}
 const shade=(x,z)=>{const D=Math.hypot(x,z),m=Math.max(Math.abs(x),Math.abs(z));const a=Math.round(((Math.atan2(z,x)/6.283185+1)%1)*A),t=smooth(690,1300,D),r=D<1300?lerp(m,D,t):D,j=clamp(Math.round(Math.pow(Math.log(Math.max(r,691)/690)/Math.log(6400/690),1/1.12)*B),0,B);return .12+.88*sh[j*(A+1)+a]};
 const HAZE=`${FOG}
 vec3 veil(vec3 c,vec3 w){float d=length(w);vec3 r=w/d;float low=exp(-max(cameraPosition.y+r.y*d*.75,0.)*.0042);float h=1.-exp(-d*.000120-d*.00020*low);h=min(h,.70);return mix(c,airlight(r)*mix(vec3(.66,.88,.94),vec3(.90,.98,1.),h)*.80,h);}`;
 const mat=new THREE.ShaderMaterial({uniforms:{uGrd:U.uGrd,uRock:U.uRock,uTod:U.uTod},vertexShader:'attribute float aS;varying float vS;varying vec3 W,N,L;void main(){vS=aS;W=position;N=normal;L=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
 fragmentShader:`varying float vS;varying vec3 W,N,L;uniform sampler2D uGrd,uRock;uniform vec4 uTod;${HAZE}
 vec4 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}
 void main(){float D=length(L);vec3 n=normalize(N),w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec4 r1=tri(uRock,W*.0034,w),r2=tri(uRock,W*.0121,w),r3=tri(uRock,W*vec3(.041,.030,.041),w),m=texture2D(uGrd,W.xz*.0009),c1=texture2D(uRock,W.zx*.0190+.3),c2=texture2D(uRock,W.xz*.047);float nr=1.-smoothstep(900.,2600.,D);
  vec3 rock=mix(vec3(.085,.098,.075),vec3(.27,.275,.215),r1.a*.55+r2.a*.45)*(.55+.65*mix(r2.a,r3.a,nr*.6));rock=mix(rock,rock*vec3(.62,.72,.50),smoothstep(.45,.7,r1.g+.2*m.a)*.6);rock*=.70+.42*smoothstep(.35,.6,texture2D(uRock,vec2((W.x+W.z)*.0052,W.y*.0009)).a);
  float tree=c2.a*.6+c1.a*.4;vec3 wood=mix(vec3(.012,.034,.013),vec3(.070,.125,.030),tree)*mix(vec3(.78,.95,1.06),vec3(1.18,1.05,.72),m.a);vec3 mead=vec3(.13,.17,.050)*(.7+.5*c1.a);
  float hi=W.y+(m.a-.5)*320.+(r1.a-.5)*180.;float veg=smoothstep(.20,.40,n.y+(r1.a-.5)*.34+(r2.a-.5)*.22);wood*=.55+.95*smoothstep(.3,.7,texture2D(uRock,W.xz*.0105+W.y*.004).a);vec3 c=mix(rock,mix(wood,mead*vec3(.62,.85,.6),smoothstep(.66,.78,m.a+(r2.a-.5)*.4)*.35),veg);
  float snow=smoothstep(2350.,2700.,hi)*smoothstep(.42,.62,n.y+(r2.a-.5)*.3);c=mix(c,vec3(.80,.84,.90),snow);
  vec3 nn=normalize(n+vec3(r2.a-r1.a,0.,r2.g*1.4-r2.a*.7-.1)*.55*(1.-veg*.6)+veg*vec3(tree-.5,0.,c1.a-.5)*.9);float df=max(dot(nn,SUND),0.);
  vec3 col=c*(uTod.rgb*vec3(1.,.87,.68)*3.0*df*vS+mix(vec3(.24,.32,.30),vec3(.42,.54,.68),nn.y*.5+.5)*(.55+.45*vS)*mix(.75,1.1,r2.a));gl_FragColor=vec4(veil(col,L),1.);}`});
 // twelve sectors, so the ranges behind the camera cost nothing
 {const SN=12,by=[...Array(SN)].map(()=>[]);for(let k=0;k<ix.length;k+=6)by[Math.floor((k/6%A)/A*SN)].push(...ix.slice(k,k+6));for(const l of by){const q=new THREE.BufferGeometry();for(const n in g.attributes)q.setAttribute(n,g.attributes[n]);q.setIndex(l);const bx=new THREE.Box3(),v=new THREE.Vector3();for(const i of l)bx.expandByPoint(v.fromBufferAttribute(g.attributes.position,i));q.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());const me=new THREE.Mesh(q,mat);me.renderOrder=.7;scene.add(me)}}
 // ---- white water on the far walls: find steep, tall descents and let a ribbon follow each
 const F=[],Q=[],I=[];let c=0,cnt=0;const pick=[];for(let n=0;n<5200;n++){const a=q()*6.283,d=760+Math.pow(q(),1.5)*2500;let x=Math.cos(a)*d,z=Math.sin(a)*d,h=look(x,z);if(h<230||Math.max(Math.abs(x),Math.abs(z))<740)continue;const L=[[x,h,z]];let run=0;for(let i=0;i<70;i++){const e=9,gx=(look(x+e,z)-look(x-e,z))/(2*e),gz=(look(x,z+e)-look(x,z-e))/(2*e),l=Math.hypot(gx,gz);if(l<.10)break;x-=gx/l*9;z-=gz/l*9;const y=look(x,z);if(y>h+1)break;run=(L[0][1]-y);h=y;L.push([x,y,z])}if(L.length>7&&run/(L.length*9)>.72&&run>90)pick.push([run*(run/(L.length*9))/Math.pow(d,.35),L,d])}
 pick.sort((a,b)=>b[0]-a[0]);const used=[];for(const[,L,d]of pick){if(used.length>=5)break;const p=L[0];if(used.some(u=>Math.hypot(u[0]-p[0],u[2]-p[2])<760))continue;used.push(p);const w0=2.6+d*.0022+q()*3;let v=0;for(let i=0;i<L.length;i++){const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,w=w0*(.55+.9*i/L.length)*(1+.3*noise2(i*.6,cnt));if(i)v+=Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1],L[i][2]-L[i-1][2]);for(const e of[-1,1]){F.push(L[i][0]-dz/l*w*e+dx/l*5,L[i][1]+7,L[i][2]+dx/l*w*e+dz/l*5);Q.push(e,v,i/L.length)}if(i)I.push(c-2,c,c-1,c-1,c,c+1);c+=2}cnt++}
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(F,3));fg.setAttribute('q',new THREE.Float32BufferAttribute(Q,3));fg.setIndex(I);
 const fm=new THREE.Mesh(fg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-60,uniforms:{uTime:U.uTime,uRock:U.uRock,uTod:U.uTod},vertexShader:'attribute vec3 q;varying vec3 v,L;void main(){v=q;L=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v,L;uniform float uTime;uniform vec4 uTod;uniform sampler2D uRock;${HAZE}void main(){float a=texture2D(uRock,vec2(v.x*.21,(v.y-uTime*26.)*.0042)).a,b=texture2D(uRock,vec2(v.x*.5+.3,(v.y-uTime*34.)*.009)).a;float e=1.-smoothstep(.35,1.,abs(v.x)+(a-.5)*.7);float A=e*smoothstep(.18,.6,a*.6+b*.6)*smoothstep(0.,.12,v.z)*smoothstep(1.,.86,v.z)*.62;vec3 c=vec3(.74,.84,.86)*mix(vec3(1.),uTod.rgb,.4)*1.05;gl_FragColor=vec4(veil(c,L),A);}`}));fm.frustumCulled=false;fm.renderOrder=.8;scene.add(fm);
 return{massifs:M.length,falls:cnt,look,shade,HAZE}}
