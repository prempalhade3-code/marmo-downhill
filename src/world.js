// Terrain, rock needles, marble architecture, water.
import * as THREE from 'three';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {clamp,lerp,smooth,rng,fbm2,noise2,ridge2} from './util.js';
import {R,DS,RISER,at,pointAt,SEGS,stepIndex,treadY} from './route.js';
import {T,hAt,grad,dAt,pillarW,SUN} from './terrain.js';
import {U,patch,FOG,WET} from './gfx.js';
// ---------- triplanar rock shared by cliffs, needles and boulders ----------
export const ROCKF=`uniform sampler2D uRock,uRockN,uGrd,uGrdN;
vec3 tw(vec3 n){vec3 w=pow(abs(n),vec3(5.));return w/(w.x+w.y+w.z);}
vec4 tri(sampler2D t,vec3 p,vec3 w){vec4 o=vec4(0.);if(w.x>.012)o+=texture2D(t,p.zy)*w.x;if(w.y>.012)o+=texture2D(t,p.xz)*w.y;if(w.z>.012)o+=texture2D(t,p.xy)*w.z;return o;}
vec3 triN(sampler2D t,vec3 p,vec3 w,vec3 n,float k){vec3 a=vec3(0.),b=a,c=a;if(w.x>.012)a=(texture2D(t,p.zy).xyz*2.-1.)*k;if(w.y>.012)b=(texture2D(t,p.xz).xyz*2.-1.)*k;if(w.z>.012)c=(texture2D(t,p.xy).xyz*2.-1.)*k;return vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z;}`;
export const terrainMat=()=>patch(new THREE.MeshStandardMaterial({roughness:.95}),{key:'terr',fp:ROCKF+'uniform sampler2D uLit,uWea;vec3 gN;float gRg;',color:`
 vec3 N=normalize(vWN),w=tw(N);vec3 p=vWP;float dist=length(vWP-cameraPosition);
 vec4 mac=texture2D(uGrd,p.xz*.0031),mac2=texture2D(uRock,p.xz*.0083);
 vec4 r1=tri(uRock,p*vec3(.085,.085,.085),w),r2=tri(uRock,p*.0213+.3,w);float far=smoothstep(30.,260.,dist);
 vec3 rc=mix(r1.rgb*r1.rgb,r2.rgb*r2.rgb,.35+.5*far);float rh=mix(r1.a,r2.a,.4);rc*=mix(vec3(1.),vec3(1.12,1.0,.86),mac2.a);rc*=.75+.5*sin(p.y*.42+mac2.a*7.)*.25+.2;
 vec4 g1=texture2D(uGrd,p.xz*.27),g2=texture2D(uGrd,p.xz*.061);vec3 gc=mix(g1.rgb*g1.rgb,g2.rgb*g2.rgb,.35+.45*far);
 gc*=mix(vec3(.50,.76,.46),vec3(.98,1.02,.62),smoothstep(.25,.75,mac.a));
 vec4 lm0=texture2D(uLM,vWP.xz/1440.+.5);float litR=0.;{float nr=1.-smoothstep(40.,150.,dist);vec4 we=texture2D(uWea,p.xz*.071),w2=texture2D(uWea,p.xz*.017+.3);
  vec3 soil=mix(vec3(.030,.021,.013),vec3(.085,.058,.034),g1.a*.6+we.a*.5);vec4 lf=texture2D(uLit,p.xz*.31),l2=texture2D(uLit,p.zx*.117+.4);vec3 ltc=mix(soil,mix(lf.rgb,l2.rgb,.35)*.82,smoothstep(.2,.6,lf.a)*nr+(1.-nr)*.5);
  vec3 ms=mix(vec3(.028,.060,.012),vec3(.105,.175,.030),we.a*.7+g1.a*.4);float cv=lm0.a*1.15+(w2.b-.5)*1.5+(we.b-.5)*.8;float wS=smoothstep(.30,.62,cv);litR=wS;gc=mix(gc,ltc,wS*.88);float mm=smoothstep(.56,.70,w2.b*.6+we.b*.45)*smoothstep(.1,.5,lm0.a+.25);gc=mix(gc,ms,mm*.85);
  float mud=smoothstep(.66,.74,texture2D(uWea,p.xz*.027+.7).b)*(1.-smoothstep(.25,.5,1.-N.y+.1))*(1.-mm);gc=mix(gc,soil*.7,mud);litR=mix(litR,2.,mud);}
 float gm=smoothstep(.54,.68,N.y+(rh-.5)*-.55+(mac2.a-.5)*.25);float vf=smoothstep(500.,1100.,dist);if(vf>0.){vec4 q=texture2D(uGrd,p.xz*.0011),z=tri(uRock,p*.0022,w);rc=mix(rc,z.rgb*z.rgb*1.05,vf);gc=mix(gc,mix(vec3(.016,.040,.012),vec3(.055,.105,.026),q.a),vf);gm=mix(gm,smoothstep(.45,.75,N.y+(z.a-.5)*.7),vf);}
 rc*=mix(vec3(1.),vec3(.60,.70,.48),smoothstep(60.,420.,dist));float moss=smoothstep(-.12,.40,N.y+(mac.a-.5)*1.1+(rh-.5)*.6+lm0.a*.25);rc=mix(rc,mix(vec3(.026,.055,.012),vec3(.10,.165,.032),rh)*(.7+.6*mac2.a),moss*.86*(1.-gm));float drip=smoothstep(.60,.78,texture2D(uWea,vec2((p.x+p.z)*.021,p.y*.0035)).b);rc*=1.-.5*drip*(1.-moss)*(1.-vf);
 float shore=1.-smoothstep(.2,2.2,p.y);vec3 col=mix(rc,gc,gm);col=mix(col,vec3(.10,.085,.06)*(.6+rh),shore*.8);
 diffuseColor.rgb=col;
 vec3 nd=vec3(0.);if(gm<.995)nd=(triN(uRockN,p*.085,w,N,.85)*(1.-far*.6)+triN(uRockN,p*.0213+.3,w,N,1.3))*(1.-gm);if(gm*(1.-far)>.005)nd+=vec3(texture2D(uGrdN,p.xz*.27).xy*2.-1.,0.).xzy*.7*gm*(1.-far);
 gN=normalize(N+nd);gRg=mix(mix(mix(.84,.34,drip*.8),mix(.93,.42,step(1.5,litR)*.8),gm),.35,shore);`,rough:'roughnessFactor=gRg;',normal:'normal=normalize(mat3(viewMatrix)*gN);'});
export function buildTerrainMesh(mat){
 let IX=null,IL=null;const far=[],g=new THREE.Group(),n=T.n,Q=48,o=-T.S/2,c=T.cell;const nx=new Float32Array(3);
 for(let J=0;J<(n-1)/Q;J++)for(let I=0;I<(n-1)/Q;I++){let md=99;for(let j=0;j<=Q;j+=4)for(let i=0;i<=Q;i+=4)md=Math.min(md,T.D[(J*Q+j)*n+I*Q+i]);const st=1,m=Q/st,w=m+3,P=[],N=[],ix=[];
  for(let b=-1;b<=m+1;b++)for(let a=-1;a<=m+1;a++){const ca=clamp(a,0,m),cb=clamp(b,0,m),i=I*Q+ca*st,j=J*Q+cb*st,sk=ca!==a||cb!==b;const x=o+i*c,z=o+j*c,h=T.H[j*n+i];
   const hx=T.H[j*n+Math.min(n-1,i+1)]-T.H[j*n+Math.max(0,i-1)],hz=T.H[Math.min(n-1,j+1)*n+i]-T.H[Math.max(0,j-1)*n+i],l=Math.hypot(hx,4,hz);P.push(x,sk?h-7:h,z);N.push(-hx/l,4/l,-hz/l)}
  if(!IX)for(let b=0;b<w-1;b++)for(let a=0;a<w-1;a++){const q=b*w+a;ix.push(q,q+w,q+1,q+1,q+w,q+w+1)}
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3));ge.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));ge.setIndex(IX||=new THREE.Uint16BufferAttribute(ix,1));const me=new THREE.Mesh(ge,mat);me.receiveShadow=md<62;me.renderOrder=.5;g.add(me);
  // far version: a quarter of the triangles, every point taken from the lowest ground around it, so it can never cover a tree
  {const M=Q/2,W=M+3,p=[],nn=[];for(let b=-1;b<=M+1;b++)for(let a=-1;a<=M+1;a++){const ca=clamp(a,0,M),cb=clamp(b,0,M),i=I*Q+ca*2,j=J*Q+cb*2;let h=1e9;for(let y=-1;y<2;y++)for(let x=-1;x<2;x++)h=Math.min(h,T.H[clamp(j+y,0,n-1)*n+clamp(i+x,0,n-1)]);const k=((cb*2+1)*w+ca*2+1)*3;p.push(o+i*c,ca!==a||cb!==b?h-9:h,o+j*c);nn.push(N[k],N[k+1],N[k+2])}
   if(!IL){IL=[];for(let b=0;b<W-1;b++)for(let a=0;a<W-1;a++){const q=b*W+a;IL.push(q,q+W,q+1,q+1,q+W,q+W+1)}IL=new THREE.Uint16BufferAttribute(IL,1)}
   const lo=new THREE.BufferGeometry();lo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));lo.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));lo.setIndex(IL);ge.computeBoundingSphere();lo.boundingSphere=ge.boundingSphere;const s=ge.boundingSphere;me.userData.geos=[ge,lo];far.push([me,ge,lo,s.center,s.radius])}}
 g.userData.update=p=>{for(const[m,a,b,c,r]of far){const q=c.distanceTo(p)-r>250?b:a;if(m.geometry!==q)m.geometry=q}};
 return g}
export function buildPillars(mat){const g=new THREE.Group();for(const p of T.pillars){const A=p.route?160:88,B=Math.ceil((p.y1-p.y0)/(p.route?1.6:2.4)),P=[],ix=[];
  for(let j=0;j<=B;j++){const y=p.y0+(p.y1-p.y0)*j/B;for(let i=0;i<=A;i++){const a=i/A*Math.PI*2,r=pillarW(p,a,y);P.push(p.x+Math.cos(a)*r,y+(j===B?0:noise2(a*3+j,p.seed)*.5*(i%A?1:1)),p.z+Math.sin(a)*r)}}
  for(let j=0;j<B;j++)for(let i=0;i<A;i++){const q=j*(A+1)+i;ix.push(q,q+A+1,q+1,q+1,q+A+1,q+A+2)}const c=P.length/3;P.push(p.x,p.y1+.6,p.z);for(let i=0;i<A;i++)ix.push(B*(A+1)+i,c,B*(A+1)+i+1);
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3));ge.setIndex(ix);ge.computeVertexNormals();const N=ge.attributes.normal;for(let j=0;j<=B;j++){const a=j*(A+1),b=a+A;for(const k of['X','Y','Z']){const v=(N['get'+k](a)+N['get'+k](b))/2;N['set'+k](a,v);N['set'+k](b,v)}}
  const m=new THREE.Mesh(ge,mat);m.receiveShadow=true;m.renderOrder=.4;g.add(m)}return g}
// ---------- marble ----------
export const marbleMat=()=>{U.uWet.value=[...Array(7)].map((_,i)=>{const c=T.cross[i];return c?new THREE.Vector4(c.s,c.len*c.side,c.e0,c.hw):new THREE.Vector4(-9999,1,0,5)});U.uWw.value=[...Array(7)].map((_,i)=>T.cross[i]?.wm||1);
 return patch(new THREE.MeshStandardMaterial({roughness:.8,metalness:0,envMapIntensity:1.}),{key:'stone',time:1,
 vp:'attribute vec4 aI;varying vec4 vI;varying vec2 vU;',vb:'vI=aI;vU=uv;',
 fp:ROCKF+WET+`uniform sampler2D uMar,uWea,uLit;varying vec4 vI;varying vec2 vU;float mR,sW;vec3 mN;
 float h1(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
 vec3 bmp(vec3 N,float h,float k){vec3 a=dFdx(vWP),b=dFdy(vWP);vec3 r1=cross(b,N),r2=cross(N,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-g*k);}`,
 color:`vec3 N=normalize(vWN);mN=N;sW=0.;float K=vI.y;vec2 u=vU;vec3 col;float j=0.,ao=1.,dist=length(vWP-cameraPosition),near=1.-smoothstep(18.,55.,dist);
 vec4 wa=texture2D(uWea,vWP.xz*.17+vWP.y*.11),wb=texture2D(uWea,vWP.xz*.043+.37+vWP.y*.03);vec4 rk=tri(uRock,vWP*.21,tw(N));float ht=wa.a*.006+rk.a*.005;float lob=texture2D(uRock,vWP.xz*.013+.6).a;
 vec3 lime=mix(vec3(.80,.775,.71),vec3(.69,.685,.65),wb.a);
 if(K<.5){ // hand-cut limestone slabs, none quite the size of its neighbour
  float st=floor(vI.x+.5);float bw=mix(.85,1.75,h1(st*2.7));float wv=(wa.a-.5)*.035+(wb.b-.5)*.30;float q=(u.x+wv)/bw+h1(st)*3.;float id=floor(q),f=fract(q);float e=min(f,1.-f)*bw;float fw=fwidth(u.x)*1.2;float jw=.003+.014*wa.a*h1(st+id*1.3);j=(1.-smoothstep(jw*.4,jw+fw,e))*(.45+.55*smoothstep(.3,.6,wb.b));j*=1.-smoothstep(.02,.09,fw);
  float r=h1(st*7.3+id*3.1);vec2 o=vec2(h1(st+id*17.),h1(st*3.+id*5.));vec4 m=texture2D(uMar,(r>.5?u.yx:u)*.21+o*7.);col=mix(lime,m.rgb*m.rgb,.38)*(.80+.26*r)*mix(vec3(1.),vec3(1.04,.985,.90),h1(st*1.7+id));
  ht+=r*.012*(1.-j)-j*.012;float ax=abs(u.x)*5./max(5.,vI.y*50.),worn=1.-smoothstep(.6,3.4,ax);float inn=1.-vI.z; // inn: the damp inner corner of the tread
  float hw=5.;float edge=smoothstep(2.6,5.2,ax+(wb.b-.5)*2.4);
  float cr=wa.r*smoothstep(.35,.7,wb.g+wb.b*.7)*near;col*=1.-.62*cr;ht-=cr*.010;
  col=mix(col,vec3(.42,.36,.26)*(.6+.6*rk.a),smoothstep(.42,.75,wb.b*.55+edge*.42+inn*.35-worn*.25)*.55); // soil and old stain
  {float s2=texture2D(uWea,vWP.xz*.0135+.21).b,s3=texture2D(uWea,u*vec2(.11,.05)+h1(st)).b;col*=mix(vec3(.66,.63,.55),vec3(1.05),smoothstep(.34,.60,s2*.55+s3*.45));col*=mix(vec3(1.),vec3(.74,.70,.60),smoothstep(.52,.72,wb.a*.6+wa.b*.5)*.8);float pit=smoothstep(.36,.12,wa.a)*near*smoothstep(.46,.66,wb.b*.6+rk.a*.4);col*=1.-.24*pit;ht-=pit*.004;}
  col*=mix(1.,.80+.34*rk.a,.8);col=mix(col,mix(vec3(.60,.62,.52),vec3(.52,.40,.16),step(.80,wb.b)),wa.g*.42*(1.-worn*.6));
  mR=mix(.74,.60,worn);float da=smoothstep(.52,.74,lob)*.55; // stone that never quite dries
  vec2 w=wetf(u.y,u.x);sW=max(da*(.4+.6*wb.b),w.y);
  float mo=smoothstep(.50,.80,wa.b*.62+edge*.40+inn*.34+j*.30+w.y*.30*(1.-w.x)+da*.22-worn*.34-.02);mo*=mix(1.,.65,vI.w);
  vec3 mc=mix(vec3(.030,.062,.012),vec3(.13,.205,.035),clamp(wa.a*.7+rk.a*.5-.1,0.,1.));col=mix(col,mc,mo*.92);ht+=mo*.018*(.5+wa.a);mR=mix(mR,.95,mo);
  float lm=smoothstep(.50,.72,wb.b*.55+edge*.46+inn*.42+(lob-.5)*.5-worn*.40)*(1.-w.x);vec4 lf=texture2D(uLit,u*vec2(.36,.36)+h1(floor(st*.5))*vec2(3.1,1.7));vec4 lc=texture2D(uLM,vWP.xz/1440.+.5);lm*=.35+.65*lc.a;float la=smoothstep(.3,.6,lf.a)*step(1.-lm,.35+.65*fract(wa.a*3.7+wb.a))*step(.12,lm);la=mix(lm*.45,la,smoothstep(.03,.012,fwidth(u.x)));col=mix(col,lf.rgb*(.75+.5*wa.a),la*.95);mR=mix(mR,.62,la);ht+=la*.008;j*=1.-la;
  ao=1.;col*=mix(.40,1.,smoothstep(.3,.95,vI.z));col=mix(col,lime*(.95+.25*rk.a),vI.w*.48*(1.-mo)*(1.-la)); // nosing scuffed pale
 }else if(K<1.5){ // rough ashlar, courses of uneven height
  vec2 uu=u+(vec2(wb.a,wa.a)-.5)*vec2(.20,.13);float band=floor(uu.y/2.3);float fy=fract(uu.y/2.3)*2.3;float c1=.55+.25*h1(band),c2=c1+.62+.2*h1(band+7.);float row=band*3.+(fy<c1?0.:fy<c2?1.:2.);float y0=fy<c1?0.:fy<c2?c1:c2,y1=fy<c1?c1:fy<c2?c2:2.3;float bw=mix(.8,1.9,h1(row*3.3));float qx=uu.x/bw+h1(row*5.1)*4.;float ix=floor(qx),fx=fract(qx);
  float e=min(min(fx,1.-fx)*bw,min(fy-y0,y1-fy));float fw=max(fwidth(u.x),fwidth(u.y));j=(1.-smoothstep(.012,.04+fw,e))*(1.-smoothstep(.10,.45,fw));float r=h1(ix*3.7+row*11.3);
  vec4 m=texture2D(uMar,u*.12+vec2(r,h1(r*9.))*5.);col=mix(lime,m.rgb*m.rgb,.3)*(.66+.34*r);col=mix(col,rk.rgb*rk.rgb*2.2,.22);ht+=r*.05*(1.-j)+smoothstep(0.,.09,e)*.03;
  float str=texture2D(uWea,vec2(u.x*.055,u.y*.012)).b;col*=mix(.50,1.05,smoothstep(.30,.62,str));col=mix(col,vec3(.50,.40,.26),smoothstep(.62,.80,texture2D(uWea,vec2(u.x*.09+.4,u.y*.008)).b)*.35);
  col=mix(col,vec3(.62,.62,.52),wa.g*.35);col*=1.-.55*wa.r*near;vec2 w=wetf(u.x,0.);sW=smoothstep(.55,.75,lob)*.6;float mo=smoothstep(.50,.76,texture2D(uWea,u*.045).b*.75+wa.b*.25+.30*(1.-str)+.25*max(N.y,0.)+j*.12-.05);
  col=mix(col,mix(vec3(.026,.052,.012),vec3(.095,.15,.032),rk.a),mo*.9);mR=.86;
 }else{ // carved work: rails, posts, columns
  vec4 m=texture2D(uMar,u*.31+vI.x*.137);col=mix(lime*1.02,m.rgb*m.rgb,.3);float g=wa.b*.6+wb.b*.4;col*=mix(.62,1.06,smoothstep(.25,.62,texture2D(uWea,vec2(vWP.x+vWP.z,vWP.y*.25)*.12).b));col*=.80+.34*rk.a;col=mix(col,vec3(.58,.60,.50),wa.g*.5);col*=1.-.6*wa.r*near;
  float bj=abs(fract(u.x/1.9+h1(vI.x)*.1)-.5)*1.9;if(N.y>-.5&&vI.x<20.)j=(1.-smoothstep(.006,.022+fwidth(u.x),.95-bj))*.8*near;
  float mo=smoothstep(.50,.76,g-(abs(vI.x-5.)<.1?.30:0.)+.26*max(N.y,0.)+.12*max(-N.y,0.)-.06);col=mix(col,mix(vec3(.030,.058,.012),vec3(.12,.19,.035),rk.a),mo*.88);mR=.80;ht+=mo*.012;sW=smoothstep(.6,.8,lob)*.4;}
 col=mix(col,mix(vec3(.085,.070,.045),vec3(.045,.075,.018),smoothstep(.45,.65,wb.b)),j*.80);mR=mix(mR,.95,j);
 col*=mix(1.,.50,sW*.85);mR=mix(mR,.17+.35*wa.a,clamp(sW*1.05,0.,.92)); // wet stone darkens and shines
 mN=bmp(N,ht,near);diffuseColor.rgb=col;`,
 rough:'roughnessFactor=clamp(mR,.12,1.);',normal:'normal=normalize(mat3(viewMatrix)*mN);',post:'float va=vI.z;reflectedLight.indirectDiffuse*=va;reflectedLight.indirectSpecular*=va*va*(.35+.65*sW);reflectedLight.directDiffuse*=mix(.72,1.,va);'})};
class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.a=[];this.i=[];this.c=0}
 quad(a,b,c,d,uv,id,k,ao,ed=0){// a,b,c,d ccw
  let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];if(ux*ux+uy*uy+uz*uz<1e-9){ux=c[0]-d[0];uy=c[1]-d[1];uz=c[2]-d[2]}let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;
  const q=[a,b,c,d];for(let i=0;i<4;i++){this.p.push(q[i][0],q[i][1],q[i][2]);this.n.push(nx/l,ny/l,nz/l);this.u.push(uv[i][0],uv[i][1]);this.a.push(id,k,ao[i],ed)}const s=this.c;this.i.push(s,s+1,s+2,s,s+2,s+3);this.c+=4}
 add(g,m,k=2,id=0){const e=g.clone().applyMatrix4(m),P=e.attributes.position,N=e.attributes.normal,s=this.c;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);this.p.push(x,y,z);this.n.push(N.getX(i),N.getY(i),N.getZ(i));this.u.push(x*.7+z*.7,y+x*.2);this.a.push(id,k,1,0)}if(e.index)for(const i of e.index.array)this.i.push(s+i);else for(let i=0;i<P.count;i++)this.i.push(s+i);this.c+=P.count}
 mesh(mat){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('aI',new THREE.Float32BufferAttribute(this.a,4));g.setIndex(this.i);const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}}
const yN=s=>at(R.y,s)+RISER;
// three thousand years of feet and frost: bites out of the nosing, and a shallow dish down the middle (visual only, a wheel never feels it)
const chip=(n,f)=>{const v=noise2(f*4.7+n*3.17,n*1.31),q=Math.max(0,v-.18);return Math.min(.085,q*q*.55+.012*Math.max(0,noise2(f*2.1,n*.21+8)))};
const sag=(n,f)=>.012*Math.exp(-f*f*5)*(1+.5*noise2(n*.37,f*2));
const settle=(s,sd)=>[noise2(s*.21,sd*9+3)*.045+noise2(Math.floor(s/1.9)*7.3,sd*3)*.020,noise2(s*.17+40,sd*5)*.050+noise2(Math.floor(s/1.9)*3.1+9,sd)*.016];
const kindAt=s=>SEGS[R.seg[Math.min(R.N-1,Math.round(s/DS))]].kind;
const lathe=(pts,n)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n);
export function buildStairs(mat){
 const root=new THREE.Group(),CH=30,chunks=[];const nC=Math.ceil(R.L/CH);root.userData.chunks=chunks;
 const pt=(s,l,y)=>{const h=at(R.h,s);return[at(R.x,s)-Math.sin(h)*l,y,at(R.z,s)+Math.cos(h)*l]};
 const bal=[lathe([[.10,0],[.10,.05],[.065,.075],[.05,.11],[.078,.19],[.092,.26],[.075,.36],[.042,.50],[.038,.58],[.06,.63],[.045,.66],[.09,.69],[.09,.76]],10),lathe([[.09,0],[.055,.1],[.09,.26],[.04,.54],[.09,.76]],5)];
 for(const b of bal){b.setAttribute('aI',new THREE.Float32BufferAttribute(new Float32Array(b.attributes.position.count*4).map((_,i)=>i%4===1?2:i%4===2?.92:0),4))}
 const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),rough=(w,h,d,sd)=>{const g=new THREE.BoxGeometry(w,h,d,3,Math.max(1,Math.round(h/.2)),3),P=g.attributes.position,k=.03;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),c=(Math.abs(x)>w*.49)+(Math.abs(y)>h*.49)+(Math.abs(z)>d*.49),e=c>1?1-.05*c*(.6+noise2(x*7+sd,z*7+y*5)):1+noise2(y*6+sd,x*5+z*4)*k;P.setXYZ(i,x*e,y*(c>1?1-.012*c:1),z*e)}g.computeVertexNormals();return g},ball=new THREE.SphereGeometry(.2,18,12);const M=new THREE.Matrix4();
 for(let c=0;c<nC;c++){const s0=c*CH,s1=Math.min(R.L,s0+CH),g=new Geo(),bals=[];
  // steps owned by this chunk
  let n0=c?stepIndex(s0):0,n1=stepIndex(s1);if(c===nC-1)n1=R.edges.length;
  for(let n=n0;n<=n1;n++){if(n===n1&&c<nC-1)break;const a=n?R.edges[n-1]:0,b=n<R.edges.length?R.edges[n]:R.L,y=R.top-n*RISER,last=n>=R.edges.length;const sub=Math.max(1,Math.ceil((b-a)/1.4));const ba=n?a-.025:a;
   for(let k=0;k<sub;k++){const e0=lerp(ba,b-.012,k/sub),e1=lerp(ba,b-.012,(k+1)/sub),w0=at(R.hw,e0),w1=at(R.hw,e1),A0=n&&k===0?.5:1,A1=1;const lip=k===sub-1&&!last?.05:0;const mid=n&&k===0?Math.min(e1-lip,e0+.17):0;
    const wd=at(R.hw,(e0+e1)/2),nc=Math.max(5,Math.round(wd*2/1.45));
    for(let c=0;c<nc;c++){const f0=c/nc*2-1,f1=(c+1)/nc*2-1,Q=(p0,p1,q0,q1,y0,y1,z0,z1,x,z,ed=0)=>{const a=at(R.hw,p0),b=at(R.hw,q0);g.quad(pt(p1,a*f1,y1),pt(q1,b*f1,z1),pt(q0,b*f0,z0),pt(p0,a*f0,y0),[[a*f1,p1],[b*f1,q1],[b*f0,q0],[a*f0,p0]],n+k*977,at(R.hw,e0)*.02,[x,z,z,x],ed)};
     const m0=mid||e0;if(mid)Q(e0,e0,mid,mid,y,y,y,y,.30,.92);const w0=last||!lip?0:chip(n,f0),w1=last||!lip?0:chip(n,f1),t0=e1-lip-w0,t1=e1-lip-w1;Q(m0,m0,t0,t1,y,y,y-sag(n,f0),y-sag(n,f1),mid?.92:1,1);
     if(lip){const r0=e1-w0*.55,r1=e1-w1*.55,s0=sag(n,f0),s1=sag(n,f1);Q(t0,t1,r0,r1,y-s0,y-s1,y-s0-.014-w0*.35,y-s1-.014-w1*.35,1,1,1)}}}
   if(!last){const w=at(R.hw,b),nc=Math.max(5,Math.round(w*2/1.45));for(let c=0;c<nc;c++){const f0=c/nc*2-1,f1=(c+1)/nc*2-1,w0=chip(n,f0),w1=chip(n,f1),p0=b-.012-w0*.55,p1=b-.012-w1*.55,y0=y-sag(n,f0)-.014-w0*.35,y1=y-sag(n,f1)-.014-w1*.35;
     g.quad(pt(p1,w*f1,y1),pt(b-.025,w*f1,y-RISER),pt(b-.025,w*f0,y-RISER),pt(p0,w*f0,y0),[[w*f1,b],[w*f1,b+.13],[w*f0,b+.13],[w*f0,b]],n,0,[.9,.42,.42,.9])}}}
  // sweeps: curb, coping, rails
  const ds=1,ns=Math.max(1,Math.ceil((s1-s0)/ds));
  const sweep=(sd,prof,k,from=s0,to=s1,ao=1)=>{const m=Math.max(1,Math.ceil((to-from)/ds));for(let i=0;i<m;i++){const a=lerp(from,to,i/m),b=lerp(from,to,(i+1)/m),wa=at(R.hw,a),wb=at(R.hw,b),ya=yN(a),yb=yN(b),ja=settle(a,sd),jb=settle(b,sd);for(let q=0;q<prof.length-1;q++){const[l0,d0]=prof[q],[l1,d1]=prof[q+1];
     const A=pt(a,sd*(wa+l0+ja[0]),ya+d0+ja[1]),B=pt(b,sd*(wb+l0+jb[0]),yb+d0+jb[1]),C=pt(b,sd*(wb+l1+jb[0]),yb+d1+jb[1]),D=pt(a,sd*(wa+l1+ja[0]),ya+d1+ja[1]),uv=[[a,l0+d0*1.],[b,l0+d0],[b,l1+d1],[a,l1+d1]];
     if(sd>0)g.quad(A,D,C,B,[uv[0],uv[3],uv[2],uv[1]],q,k,[ao,ao,ao,ao]);else g.quad(A,B,C,D,uv,q,k,[ao,ao,ao,ao])}}};
  for(const sd of[-1,1]){sweep(sd,[[0,-.3],[0,.05],[.02,.07],[.40,.07],[.43,.04],[.43,-.12],[.37,-.2],[.37,-.42],[.30,-.5]],2);
   const rl=sd<0?R.railL:R.railR,idx=s=>rl[Math.min(R.N-1,Math.round(s/DS))];let a=s0;
   while(a<s1){const t=idx(a);let b=a;while(b<s1&&idx(b)===t)b=Math.min(s1,b+.5);
    if(t===1){sweep(sd,[[.08,.83],[.05,.87],[.05,.93],[.10,.97],[.31,.97],[.36,.93],[.36,.87],[.33,.83],[.08,.83]],2,a,b);sweep(sd,[[.09,.07],[.09,.10],[.32,.10],[.32,.07]],2,a,b);
     for(let s=Math.ceil(a/.4)*.4;s<b;s+=.4){if(Math.abs(((s+3.2)%6.4)-3.2)<.3||noise2(s*1.7,sd*4+2)>.30)continue;const j=settle(s,sd),q=pt(s,sd*(at(R.hw,s)+.205+j[0]),yN(s)+.085+j[1]);q.push(noise2(s*5.3,sd),noise2(s*3.9,sd+7),noise2(s*2.3,sd+3)>.36?.45+.3*Math.abs(noise2(s*9.1,1)):1);bals.push(q)}}
    if(t===2)sweep(sd,[[.03,.07],[.03,.50],[-.02,.53],[-.02,.60],[.05,.64],[.36,.64],[.43,.60],[.43,.53],[.38,.50],[.38,.07]],2,a,b);
    if(t===1||t===2){const H=t===1?1.02:.74;const ped=s=>{const p=pt(s,sd*(at(R.hw,s)+.205),yN(s)),h=at(R.h,s);const lean=noise2(s*.9,sd*2+5);M.makeRotationFromEuler(new THREE.Euler(lean*.05,-h+lean*.12,noise2(s*1.3,sd)*.06)).setPosition(p[0],p[1]+H/2,p[2]);g.add(rough(.44,H,.44,s),M,2,20+s);M.setPosition(p[0]+lean*.03,p[1]+H+.04,p[2]);g.add(rough(.57,.10,.57,s+3),M,2,20+s);if(t===1&&noise2(s*2.9,sd+11)>-.12){M.setPosition(p[0],p[1]+H+.26,p[2]);g.add(ball,M,2,s)}};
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
  if(bals.length){ch.b=bal.map((b,k)=>{const im=new THREE.InstancedMesh(b,mat,bals.length);bals.forEach((p,i)=>im.setMatrixAt(i,M.compose(new THREE.Vector3(p[0],p[1],p[2]),new THREE.Quaternion().setFromEuler(new THREE.Euler(p[3]*.05,p[3]*3,p[4]*.05)),new THREE.Vector3(1+p[4]*.16,p[5],1+p[4]*.16))));im.castShadow=k===0;im.receiveShadow=true;im.computeBoundingSphere();gr.add(im);return im})}
  chunks.push(ch);root.add(gr)}
 // ceremonial gates + lake colonnade
 const G=new Geo(),flute=(h,r)=>{const g=new THREE.CylinderGeometry(r*.84,r,h,48,6),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),d=Math.hypot(x,z);if(d<.01)continue;const a=Math.atan2(z,x),k=(1-.05*Math.pow(Math.abs(Math.cos(a*8)),.6)+ .03*Math.sin((P.getY(i)/h+.5)*3.1))*(1-.12*Math.max(0,noise2(a*1.3+r*9,P.getY(i)*.8+h)-.1));P.setX(i,x*k);P.setZ(i,z*k)}g.computeVertexNormals();return g};
 const col=(p,h,r)=>{const add=(g,y)=>{M.makeTranslation(p[0],p[1]+y,p[2]);G.add(g,M,2,p[0])};add(box(r*3,.35,r*3),.17);add(new THREE.TorusGeometry(r*1.12,r*.2,10,32).rotateX(Math.PI/2),.45);add(flute(h-1.3,r),.45+(h-1.3)/2);add(lathe([[r*.84,0],[r*.95,.05],[r*.9,.12],[r*1.05,.2],[r*1.35,.42],[r*1.4,.5],[0,.5]],28),h-.86);add(box(r*3,.3,r*3),h-.2)};
 const gate=(s,H=7.6)=>{const h=at(R.h,s),w=at(R.hw,s)+1.25,y=yN(s);for(const l of[-w,w])for(const d of[-1.1,1.1]){const p=pt(s+d,l,0),b=y-.4;M.makeRotationY(-h).setPosition(p[0],b-2,p[2]);G.add(box(1.7,5,1.7),M,1);col([p[0],b+.5,p[2]],H,.44)}
  const c=pt(s,0,0),b=y+H+.05;const put=(w1,h1,d1,yy)=>{M.makeRotationY(-h).setPosition(c[0],b+yy,c[2]);G.add(box(d1,h1,w1),M,2,yy)};const W=w*2+1.9;put(W,.5,3.4,.3);put(W-.1,.62,3.2,.86);for(let i=0;i<Math.floor(W/.42);i++){const l=-W/2+.21+i*.42;const q=pt(s,l,0);M.makeRotationY(-h).setPosition(q[0],b+1.24,q[2]);G.add(box(3.4,.16,.2),M,2)}put(W+.5,.2,4,1.42);
  const sh=new THREE.Shape([new THREE.Vector2(-W/2-.2,0),new THREE.Vector2(W/2+.2,0),new THREE.Vector2(0,1.9)]);const pe=new THREE.ExtrudeGeometry(sh,{depth:3.2,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:2});pe.translate(0,0,-1.6).rotateY(Math.PI/2);M.makeRotationY(-h).setPosition(c[0],b+1.52,c[2]);G.add(pe,M,2,3)};
 const S=n=>SEGS.find(x=>x.name===n).s0;gate(27);gate(S('High viaduct')+4);gate(S('The plunge')+14,8.4);gate(S('Lake terrace')-3);
 {const s=R.L-17,c=pt(s,0,treadY(R.L)-.01),h=at(R.h,s);const D=lathe([[0,0],[13.5,0],[13.6,-.1],[13.6,-.5],[13.2,-.6],[13.2,-9]].reverse(),72);M.makeTranslation(c[0],treadY(R.L)+.006,c[2]);G.add(D,M,2,5);for(let i=0;i<=12;i++){const a=h-1.75+i*3.5/12;col([c[0]+Math.cos(a)*12,c[1],c[2]+Math.sin(a)*12],6,.36)}
  const ring=new THREE.RingGeometry(11.4,12.6,64,1,-1.8-h,3.6);const ex=new THREE.Shape();ex.absarc(0,0,12.6,-1.82,1.82,false);ex.absarc(0,0,11.4,1.82,-1.82,true);const e=new THREE.ExtrudeGeometry(ex,{depth:.8,bevelEnabled:true,bevelSize:.1,bevelThickness:.1,bevelSegments:2,curveSegments:48});e.rotateX(Math.PI/2);M.makeRotationY(-h).setPosition(c[0],c[1]+6.9,c[2]);G.add(e,M,2,8)}
 const gm=G.mesh(mat);root.add(gm);
 root.userData.update=cam=>{for(const c of chunks){const d=c.p.distanceTo(cam);if(c.b){c.b[0].visible=d<75;c.b[1].visible=d>=75}c.g.children[0].castShadow=d<75}};
 return root}
// ---------- water ----------
const pondMat=()=>pondMat.m||=patch(new THREE.MeshStandardMaterial({color:0x0b2a22,roughness:.05,transparent:true,envMapIntensity:1.4}),{key:'pond',time:1,fp:'uniform sampler2D uRockN;',color:`{float dep=max(0.,vWP.y-texture2D(uLM,vWP.xz/1440.+.5).b);diffuseColor=vec4(mix(vec3(.09,.15,.08),vec3(.010,.040,.030),1.-exp(-dep*1.1)),smoothstep(0.,.35,dep)*.9);}`,normal:`{vec2 a=texture2D(uRockN,vWP.xz*.12+uTime*vec2(.01,.006)).xy-.5,b=texture2D(uRockN,vWP.zx*.33-uTime*vec2(.017,.011)).xy-.5;vec2 q=(a+b)*.10;normal=normalize(mat3(viewMatrix)*normalize(vec3(q.x,1.,q.y)));}`});
export function buildWater(scene){const L=T.lake;
 const g=new THREE.CircleGeometry(260,96).rotateX(-Math.PI/2);const m=patch(new THREE.MeshStandardMaterial({color:0x0b2a2a,roughness:.06,metalness:0,transparent:true,envMapIntensity:1.5}),{key:'lake',time:1,fp:'uniform sampler2D uRockN;uniform float dummy;',
  color:`float dep=max(0.,-texture2D(uLM,vWP.xz/1440.+.5).b);vec3 wc=mix(vec3(.10,.20,.15),vec3(.010,.060,.062),1.-exp(-dep*.55));diffuseColor=vec4(wc,smoothstep(0.,1.5,dep)*.93);float fo=smoothstep(.55,.0,dep+.18*sin(uTime*1.1+vWP.x*.5+vWP.z*.4));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.55,.52),fo*.3);`,
  normal:`{float dd=length(vWP-cameraPosition);vec2 a=texture2D(uRockN,vWP.xz*.045+uTime*vec2(.006,.004)).xy-.5,b=texture2D(uRockN,vWP.zx*.11-uTime*vec2(.011,.007)).xy-.5,c=texture2D(uRockN,vWP.xz*.31+uTime*vec2(.02,-.013)).xy-.5;vec2 q=(a*.10+b*.09+c*.07*(1.-smoothstep(20.,90.,dd)))*.8;normal=normalize(mat3(viewMatrix)*normalize(vec3(q.x,1.,q.y)));}`});
 const w=new THREE.Mesh(g,m);w.position.set(L.x,0,L.z);w.receiveShadow=true;scene.add(w);
 // waterfalls: climb steepest ascent from candidate pools, keep the most dramatic
 const trace=(x,z,maxH)=>{const P=[];for(let i=0;i<220;i++){const h=hAt(x,z);if(dAt(x,z)<11||h>maxH||T.pillars.some(p=>Math.hypot(p.x-x,p.z-z)<p.r*1.7))break;P.push([x,h,z]);const g=grad(x,z,4),l=Math.hypot(...g);if(l<.03&&i>5)break;x+=g[0]/(l||1)*2;z+=g[1]/(l||1)*2}return P};
 const cand=[];const score=P=>{if(P.length<12)return 0;return P[P.length-1][1]-P[0][1]+0};
 for(let a=0;a<6.28;a+=.09){let r=20;while(r<150&&hAt(L.x+Math.cos(a)*r,L.z+Math.sin(a)*r)<.3)r+=1;cand.push(trace(L.x+Math.cos(a)*r,L.z+Math.sin(a)*r,190))}
 cand.sort((a,b)=>score(b)-score(a));const pick=[cand[0]];const more=[];const rr=rng(5);for(let i=0;i<1100;i++){const x=(rr()-.5)*1000,z=(rr()-.5)*900,h=hAt(x,z);if(h>70||h<2)continue;const P=trace(x,z,h+260);if(P.length>25)more.push(P)}more.sort((a,b)=>score(b)/b.length-score(a)/a.length);for(const P of more){if(pick.length>=12)break;if(pick.every(q=>Math.hypot(q[0][0]-P[0][0],q[0][2]-P[0][2])>95))pick.push(P)}
 const Ps=[],uv=[],sl=[],ix=[];let c=0;const falls=[],pools=[];
 // P runs from the source downhill; free=true keeps the given height (water in the air or on stone)
 const ribbon=(P,w0,w1,hump=.5,free=false)=>{if(P.length<3)return;let v=0;for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,st=(a[1]-b[1])/l,w=lerp(w0,w1,smooth(0,.7,i/P.length))*(1+.28*noise2(i*.31,P[0][0]));if(i)v+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]);
   for(let k=0;k<5;k++){const q=(k/4*2-1)*w,x=P[i][0]-dz/l*q,z=P[i][2]+dx/l*q;Ps.push(x,(free||P[i][3]?P[i][1]:Math.max(hAt(x,z),P[i][1]-.8))+hump*(1-Math.abs(q/w)**3)+.02,z);uv.push(k/4,v);sl.push(smooth(.25,1.1,st))}
   if(i)for(let k=0;k<4;k++){const q=c+(i-1)*5+k;ix.push(q,q+1,q+5,q+1,q+6,q+5)}}c+=P.length*5};
 // follow the fall line down until the ground hollows out or a lake takes it
 const down=(x,z,n=260,st=1.6,near=5)=>{const P=[];let dx=0,dz=0;for(let i=0;i<n;i++){const h=hAt(x,z);if(h<.05){P.push([x,.02,z]);break}if(dAt(x,z)<near&&i>3)break;P.push([x,h,z]);const g=grad(x,z,3),l=Math.hypot(...g)||1;dx=dx*.55-g[0]/l;dz=dz*.55-g[1]/l;const m=Math.hypot(dx,dz)||1;if(l<.025&&i>4){pools.push([x,h,z]);break}x+=dx/m*st;z+=dz/m*st}return P};
 for(const P0 of pick){if(P0!==pick[0]&&P0.length){let D=1e9;const m=P0[P0.length>>1];for(let i=0;i<R.N;i+=6)D=Math.min(D,Math.hypot(R.x[i]-m[0],R.z[i]-m[2]));if(D>150)continue}const P=P0.slice().reverse();if(P.length<3)continue;const H=P[0][1]-P[P.length-1][1],k=1+smooth(60,190,H)*.9;ribbon(P,1.7*k,4.6*k);const e=P[P.length-1],mid=P[P.length*.6|0];falls.push({p:new THREE.Vector3(...e),top:P[0][1],mid:new THREE.Vector3(...mid),big:1});if(e[1]>2){const D=down(e[0],e[2]);ribbon(D,2.6,2.2,.12);if(D.length>10)pools.push(D[Math.min(D.length-1,4)])}}
 // springs breaking out high on the rock needles
 for(const p of T.pillars){continue;const a=1.2+p.seed*2.4,P=[];let y=p.y1*.86;const foot=Math.max(hAt(p.x+Math.cos(a)*p.r*1.4,p.z+Math.sin(a)*p.r*1.4),0);let off=.2;for(;y>foot;y-=3){const r=pillarW(p,a,y);off=Math.max(off,r);P.push([p.x+Math.cos(a)*(off+.5),y,p.z+Math.sin(a)*(off+.5),1]);off+=.04}
  P.push([p.x+Math.cos(a)*(off+1.5),foot,p.z+Math.sin(a)*(off+1.5)]);if(P.length>8){ // sideways ribbon: width runs around the needle
   let v=0;const t=[-Math.sin(a),Math.cos(a)];for(let i=0;i<P.length;i++){const w=lerp(.7,2.4,i/P.length);if(i)v+=3;for(let k=0;k<5;k++){const q=(k/4*2-1)*w;Ps.push(P[i][0]+t[0]*q,P[i][1],P[i][2]+t[1]*q);uv.push(k/4,v);sl.push(1)}if(i)for(let k=0;k<4;k++){const q=c+(i-1)*5+k;ix.push(q,q+1,q+5,q+1,q+6,q+5)}}c+=P.length*5;const e=P[P.length-1];falls.push({p:new THREE.Vector3(e[0],e[1],e[2]),top:P[0][1],mid:new THREE.Vector3(...P[P.length*.5|0]),big:1})}}
 // hill streams that meet the stairs
 const film={p:[],u:[],a:[],i:[],c:0};
 T.cross.forEach((o,oi)=>{const j=s=>{const h=at(R.h,s);return l=>[at(R.x,s)-Math.sin(h)*l,at(R.z,s)+Math.cos(h)*l]},hw=at(R.hw,o.s),e=j(o.s)(o.side*(hw+.5));
  const up=[[e[0],treadY(o.s)+.10,e[1],1]];let q=j(o.s)(o.side*(hw+1.5)),x=q[0],z=q[1],dx=q[0]-e[0],dz=q[1]-e[1];for(let i=0;i<46;i++){const h=hAt(x,z);up.push([x,Math.max(h,treadY(o.s)+.05),z]);const g=grad(x,z,2.2),l=Math.hypot(...g)||1;dx=dx*.5+g[0]/l+noise2(i*.4,oi*3)*.5;dz=dz*.5+g[1]/l+noise2(oi*3,i*.4)*.5;const m=Math.hypot(dx,dz);x+=dx/m*1.1;z+=dz/m*1.1;if(h>treadY(o.s)+42)break}
  if(o!==T.hero){ribbon(up.reverse(),.5*o.wm,1.0*o.wm,.14);falls.push({p:new THREE.Vector3(e[0],treadY(o.s)+.4,e[1]),top:0,mid:new THREE.Vector3(...up[up.length*.6|0].slice(0,3)),big:0})}
  const s1=Math.min(R.L-2,o.s+o.len),ew=at(R.hw,s1),E=j(s1)(-o.side*(ew+.3)),E2=j(s1)(-o.side*(ew+1.1)),E3=j(s1)(-o.side*(ew+1.7)),y1=treadY(s1),out=[[E[0],y1+.10,E[1],1],[E2[0],y1-.05,E2[1],1]];const g3=hAt(E3[0],E3[1]);if(y1-g3>1.2)out.push([lerp(E2[0],E3[0],.5),y1-(y1-g3)*.35,lerp(E2[1],E3[1],.5),1]);const D=down(E3[0],E3[1],120,1.2,1.2);ribbon(o===T.hero?D.slice(3):out.concat(D),o===T.hero?2.6:.9,o===T.hero?3.2:1.5,.10);
  // the film itself: hugs every tread and riser in the wet stretch
  const s0=o.s-2,n0=stepIndex(s0),n1=stepIndex(s1+3),M=10;const V=(s,l,y,v,k)=>{const w=j(s)(l);film.p.push(w[0],y,w[1]);film.u.push(l,s);film.a.push(v,k);return film.c++};
  let vv=0;for(let n=n0;n<=n1;n++){const a=Math.max(s0,n?R.edges[n-1]:0),b=Math.min(s1+3,R.edges[n]??R.L),y=R.top-n*RISER+.010;const rows=[[a-.012,y,0],[b-.004,y,0],[b+.004,y-.03,1],[b+.004,y-RISER,1]];let prev=null;for(const[s,yy,k]of rows){const w=at(R.hw,Math.min(s,R.L))-.01,ids=[];vv+=prev?Math.max(.02,k?RISER*.5:(b-a)):0;for(let m=0;m<=M;m++)ids.push(V(s,(m/M*2-1)*w,yy,vv,k));if(prev)for(let m=0;m<M;m++)film.i.push(prev[m+1],ids[m+1],ids[m],prev[m+1],ids[m],prev[m]);prev=ids}}
 });
 {const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(film.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(film.u,2));g.setAttribute('aF',new THREE.Float32BufferAttribute(film.a,2));g.setIndex(film.i);g.computeVertexNormals();
  const m=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.05,transparent:true,depthWrite:false,envMapIntensity:1.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),{key:'film',time:1,vp:'attribute vec2 aF;varying vec2 vF,vU;',vb:'vF=aF;vU=uv;',fp:WET+'varying vec2 vF,vU;uniform sampler2D uRock,uRockN;float fo;',
   color:`vec2 w=wetf(vU.y,vU.x);float wt=w.x;if(wt<.01)discard;float r1=texture2D(uRock,vec2(vU.x*.55,(vF.x-uTime*1.5)*.16)).a,r2=texture2D(uRock,vec2(vU.x*1.1+.4,(vF.x-uTime*2.3)*.24)).a;fo=clamp((r1*.6+r2*.6-.42)*2.2,0.,1.);float rs=vF.y;float r3=texture2D(uRock,vec2(vU.x*.23+.7,(vF.x-uTime*1.1)*.07)).a;float lace=smoothstep(.40,.78,fo*.8+r3*.45-.12+.30*(1.-smoothstep(.0,.55,wt)));
    float a=mix(.60+.20*fo,.70+.35*fo,rs);diffuseColor.rgb=mix(vec3(.030,.070,.060),vec3(.88,.94,.96),max(lace*.80,rs*(.55+.45*fo)));diffuseColor.a=clamp(a+lace*.45,0.,1.)*smoothstep(.0,.35,wt);`,
   rough:'roughnessFactor=mix(.04,.5,max(vF.y,fo*.45));',normal:'{vec2 q=(texture2D(uRockN,vec2(vU.x*.5,(vF.x-uTime*1.3)*.32)).xy-.5)*.5+(texture2D(uRockN,vec2(vU.x*1.3,(vF.x-uTime*2.)*.6)).xy-.5)*.55;normal=normalize(normal+mat3(viewMatrix)*vec3(q.x,0.,q.y));}',post:'reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.16,.19,.20);reflectedLight.indirectSpecular+=vec3(.20,.26,.27)*pow(1.-clamp(dot(normalize(cameraPosition-vWP),normalize(vWN)),0.,1.),2.2)*(.6+fo);'});
  const me=new THREE.Mesh(g,m);me.renderOrder=1;me.receiveShadow=true;scene.add(me)}
 // hollows that hold water
 const seen=[];for(const p of pools){if(seen.length>=16)break;if(p[1]<2||dAt(p[0],p[2])<13||seen.some(q=>Math.hypot(q[0]-p[0],q[2]-p[2])<24))continue;seen.push(p);const w=new THREE.Mesh(new THREE.CircleGeometry(9,28).rotateX(-Math.PI/2),pondMat());w.position.set(p[0],p[1]+.55,p[2]);w.renderOrder=1;scene.add(w)}T.ponds=seen;
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(Ps,3));fg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));fg.setAttribute('aS',new THREE.Float32BufferAttribute(sl,1));fg.setIndex(ix);fg.computeVertexNormals();
 const fm=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.25,transparent:true,side:THREE.DoubleSide,depthWrite:false}),{key:'fall',time:1,vp:'attribute float aS;varying float vS;varying vec2 vU;',vb:'vS=aS;vU=uv;',fp:'varying float vS;varying vec2 vU;uniform sampler2D uRock;float ff;',
  color:`float sp=mix(2.2,9.,vS);float a=texture2D(uRock,vec2(vU.x*.9,(vU.y-uTime*sp)*.035)).a,b=texture2D(uRock,vec2(vU.x*1.7+.3,(vU.y-uTime*sp*1.35)*.06)).a,d=texture2D(uRock,vec2(vU.x*3.1,(vU.y-uTime*sp*.8)*.02+.5)).a;ff=clamp(a*.9+b*.7+d*.5-.62,0.,1.);float e=1.-pow(abs(vU.x*2.-1.),2.5);float wh=mix(smoothstep(.55,1.,ff)*.6,smoothstep(.02,.62,ff),vS);
  diffuseColor.rgb=mix(vec3(.05,.12,.11),vec3(.86,.92,.95),wh);diffuseColor.a=clamp(e*1.6,0.,1.)*mix(.72,clamp(.38+ff*1.1,0.,1.),vS);`,rough:'roughnessFactor=mix(.08,.6,vS);',normal:'normal=normalize(normal+vec3((ff-.4)*.5,0.,0.));',post:'reflectedLight.indirectDiffuse*=1.25;'});
 const f=new THREE.Mesh(fg,fm);f.renderOrder=2;scene.add(f);
 // spray + valley mist: soft billboards
 const N=falls.length*9+46,ip=new Float32Array(N*4),ii=new Float32Array(N*2);let k=0;const r=rng(8);falls.forEach(F=>{for(let i=0;i<9;i++){const t=i<5?0:(i-4)/5;const g=F.big?1:.28;ip.set([lerp(F.p.x,F.mid.x,t)+(r()-.5)*7*g,lerp(F.p.y,F.mid.y,t)+(2+r()*4)*g,lerp(F.p.z,F.mid.z,t)+(r()-.5)*7*g,(7+r()*7)*g],k*4);ii.set([r(),F.big?.21:.07],k*2);k++}});
 while(k<N){const x=(r()-.5)*1150,z=(r()-.5)*1150,h=hAt(x,z);if(h>130)continue;ip.set([x,h+16+r()*34,z,70+r()*80],k*4);ii.set([r(),.17],k*2);k++}
 const mg=new THREE.InstancedBufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));mg.setIndex([0,1,2,0,2,3]);mg.setAttribute('ip',new THREE.InstancedBufferAttribute(ip,4));mg.setAttribute('ii',new THREE.InstancedBufferAttribute(ii,2));mg.instanceCount=N;
 const mm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.uTime,uRock:U.uRock,uLM:U.uLM},vertexShader:`attribute vec4 ip;attribute vec2 ii;varying vec2 q;varying float A,S,Lt;varying vec3 W;uniform sampler2D uLM;uniform float uTime;void main(){q=position.xy;{vec4 lm=texture2D(uLM,ip.xz/1440.+.5);Lt=mix(.42,.95,smoothstep(lm.r-8.,lm.r+10.,ip.y));}S=ii.x;vec3 c=ip.xyz+vec3(sin(uTime*.05+ii.x*20.)*ip.w*.12,0.,0.);vec4 v=viewMatrix*vec4(c,1.);float d=-v.z;v.xy+=q*ip.w*vec2(1.25,ii.y>.2?1.:.42);W=c-cameraPosition;A=ii.y*smoothstep(ip.w*.25,ip.w*1.5,d);gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying vec2 q;varying float A,S,Lt;varying vec3 W;uniform float uTime;uniform sampler2D uRock;${FOG}void main(){float r=1.-smoothstep(.0,1.,length(q));float n=texture2D(uRock,q*.16+S+uTime*.004).a*.7+texture2D(uRock,q*.35-S-uTime*.007).a*.4;float a=r*r*smoothstep(.15,.85,n+r*.3)*A*1.7;gl_FragColor=vec4(mix(vec3(.95,.97,1.)*Lt,airlight(normalize(W)),haze(W,.00105,cameraPosition)),a);}`});
 const mi=new THREE.Mesh(mg,mm);mi.frustumCulled=false;mi.renderOrder=5;scene.add(mi);return{falls,lake:new THREE.Vector3(L.x,0,L.z)}}
