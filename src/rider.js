// The cyclist: sculpted skin/cloth mesh skinned to a joint set that either IK (riding) or the ragdoll (crash) drives.
import * as THREE from 'three';
import {cone,ell,cap,bx,field,mesh} from './sdf.js';
import {patch,U} from './gfx.js';
import {clamp,lerp,smooth,damp,noise3,fbm3,rng} from './util.js';
import {BB,CR,DATUM} from './bikemodel.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const S=[-1,1];
export const LEN={spine1:.235,spine2:.275,ua:.296,fa:.284,th:.42,sh:.412};
const bind={P:V(0,.95,0),S:V(0,1.18,0),N:V(0,1.45,0)};
S.forEach((s,i)=>{bind['sh'+i]=V(0,1.39,s*.185);bind['el'+i]=V(0,1.33,s*.475);bind['wr'+i]=V(0,1.29,s*.756);bind['hp'+i]=V(0,.92,s*.095);bind['kn'+i]=V(0,.50,s*.11);bind['an'+i]=V(-.005,.09,s*.12)});
const tq=V(),tx=V(),tz=V();
function frame(a,b,ref,out){tq.copy(b).sub(a).normalize();tx.copy(ref).addScaledVector(tq,-ref.dot(tq));if(tx.lengthSq()<1e-6)tx.set(tq.y,-tq.x,0);tx.normalize();tz.crossVectors(tx,tq);out.makeBasis(tx,tq,tz);out.setPosition(a);return out}
const tone=[.50,.295,.195];
const cloth=`float wv(vec2 p){vec2 w=fwidth(p)*2600.,q=sin(p*2600.);return q.x*q.y*smoothstep(2.4,.7,max(w.x,w.y));}`;
export function buildRider(scene){
 // ---- body
 const pr=[ell([-.012,.955,0],[.111,.115,.150],.04),ell([0,1.10,0],[.097,.17,.127],.05),ell([-.004,1.27,0],[.121,.18,.163],.06),ell([-.045,1.275,.100],[.052,.125,.062],.045,{m:1}),ell([-.03,1.33,0],[.09,.12,.15],.04),
  ell([.066,1.315,.075],[.058,.062,.08],.04,{m:1}),cone([-.015,1.455,0],[-.012,1.405,.13],.052,.05,.05,{m:1}),ell([-.066,.920,.072],[.088,.095,.080],.04,{m:1}),ell([-.075,1.30,.09],[.04,.11,.06],.04,{m:1}),
  cone([0,1.39,.17],[0,1.33,.475],.056,.041,.04,{m:1}),ell([.002,1.393,.203],[.061,.058,.074],.035,{m:1}),ell([.022,1.36,.34],[.032,.036,.085],.03,{m:1}),ell([-.024,1.36,.33],[.03,.036,.09],.03,{m:1}),
  cap([0,1.392,.18],[0,1.344,.405],.067,.0535,.03,{m:1}),cone([0,1.33,.475],[0,1.29,.756],.040,.0265,.02,{m:1}),ell([.014,1.322,.555],[.034,.036,.085],.025,{m:1}),ell([-.014,1.32,.55],[.032,.034,.08],.025,{m:1}),
  cone([0,.90,.095],[.004,.50,.11],.092,.054,.05,{m:1}),ell([.032,.70,.112],[.056,.15,.06],.04,{m:1}),ell([-.03,.70,.105],[.05,.15,.055],.04,{m:1}),cap([0,.90,.10],[.004,.575,.112],.108,.0765,.03,{m:1}),
  ell([.018,.50,.11],[.046,.056,.049],.02,{m:1}),ell([.044,.50,.11],[.026,.072,.046],.012,{m:1}),cone([0,.49,.11],[-.005,.09,.12],.049,.034,.03,{m:1}),ell([-.03,.36,.112],[.041,.105,.045],.03,{m:1}),ell([.012,.34,.114],[.03,.12,.036],.03,{m:1}),
  cap([-.014,1.04,0],[-.018,.880,0],.110,.120,.03,{sz:1.27}),cap([-.012,1.42,0],[.004,1.492,0],.074,.0615,.03)];
 const bf=field(pr,(d,x,y,z)=>{const a=Math.abs(z);let c=0;if(y>.86&&a<.44)c=1;else if(y>.565&&y<=.9&&a<.26)c=1;if(c&&Math.abs(d)<.05){const n=fbm3(x*9+a*5,y*7-a*3,z*9,3),rd=1-Math.abs(noise3(x*13+y*9,y*11-z*6,z*13));const ten=smooth(.36,.40,a)*.0+Math.exp(-(((y-1.02)/.06)**2))*Math.sin(y*150+x*30+a*20)*.0016;d-=n*.0055+Math.max(0,rd-.74)*.013+ten}return d});
 const g=mesh(bf,[-.21,.05,-.79],[.17,1.53,.79],.0115);
 const n=g.attributes.position.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);
 for(let i=0;i<n;i++){const x=g.attributes.position.getX(i),y=g.attributes.position.getY(i),z=g.attributes.position.getZ(i),a=Math.abs(z),sd=z>0?1:0;const w=new Float32Array(10);
  if(y>1.12&&a>.10){const arm=smooth(.135,.25,a)*smooth(1.17,1.29,y+a*.12),fo=smooth(.425,.525,a);w[1]=1-arm;w[2+sd*2]=arm*(1-fo);w[3+sd*2]=arm*fo}
  else{const leg=smooth(1.0,.83,y+(x>0?-.02:.03)),sh=smooth(.555,.445,y),r=y<.8?sd:smooth(-.035,.035,z),ch=smooth(1.05,1.29,y);w[0]=(1-leg)*(1-ch);w[1]=(1-leg)*ch;for(const k of[0,1]){const q=k?r:1-r;w[6+k*2]=leg*(1-sh)*q;w[7+k*2]=leg*sh*q}}
  const o=[...w.keys()].sort((p,q)=>w[q]-w[p]).slice(0,4),t=o.reduce((s,k)=>s+w[k],0);o.forEach((k,j)=>{si[i*4+j]=k;sw[i*4+j]=w[k]/t})}
 g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
 const logo=(()=>{const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#fff';x.font='600 108px Didot, "Bodoni 72", Georgia, serif';x.textAlign='center';x.fillText('MARMO',256,150);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t})();
 const bm=patch(new THREE.MeshStandardMaterial({roughness:.8}),{key:'body',time:0,u:{uLogo:{value:logo}},vp:'varying vec3 vB;uniform float uTime,uSpd;',vb:`vB=position;{float a=abs(position.z);float bk=smoothstep(.02,-.10,position.x)*smoothstep(.87,.93,position.y)*smoothstep(1.42,1.25,position.y)*step(a,.24);float hem=smoothstep(1.02,.88,position.y)*smoothstep(.862,.872,position.y)*step(a,.26);float sl=smoothstep(.25,.39,a)*step(a,.412)*step(1.2,position.y);float sho=smoothstep(.72,.58,position.y)*step(.567,position.y);
  float f=sin(uTime*34.+position.y*46.+position.z*15.)*.5+sin(uTime*51.-position.y*71.+position.z*38.)*.35+sin(uTime*23.+position.z*52.)*.4;float amp=bk*.0050+hem*.0075+sl*.0058+sho*.0042;transformed+=objectNormal*(f*amp*uSpd+bk*.009*uSpd+hem*.006*uSpd);}`,
  fp:'varying vec3 vB;uniform sampler2D uLogo;uniform float uTime;float sR;'+cloth,color:`float a=abs(vB.z),y=vB.y;float arm=step(.15,a)*step(1.15,y);vec3 ink=vec3(.010,.034,.052),teal=vec3(.018,.105,.125),bone=vec3(.70,.66,.57),emb=vec3(.72,.150,.022),blk=vec3(.016,.018,.022);vec3 skin=vec3(${tone});vec3 c;sR=.80;
  float inS=arm*step(a,.4065),jer=step(.868,y);
  if(arm>.5&&a>.4065){c=skin*(1.-.08*smoothstep(.6,.75,a));sR=.50;c*=.96+.05*sin(vB.z*70.+vB.x*40.);}
  else if(jer>.5){
   // teal body falling to ink at the hem, an angled bone yoke over the shoulders, one ember line under it
   c=mix(ink,teal,smoothstep(.95,1.30,y));float side=smoothstep(.095,.125,a)*step(y,1.30)*(1.-inS);c=mix(c,blk,side*.85);
   float yk=y-1.318+(.17-min(a,.17))*.36*(vB.x<0.?1.:.6);if(inS>.5)yk=.342-a+vB.x*.25;
   c=mix(c,bone,smoothstep(-.0012,.0012,yk));c=mix(c,emb,smoothstep(.0012,-.0012,abs(yk+.012)-.0050));
   if(inS>.5){float cu=a-.388;c=mix(c,blk,smoothstep(-.001,.001,cu));}
   if(vB.x<0.&&a<.13&&inS<.5){float l=texture2D(uLogo,vec2(.5+vB.z/.21,(y-1.135)/.105)).a*step(1.135,y)*step(y,1.24);c=mix(c,bone,l);
    float pk=smoothstep(.0016,.0006,abs(y-1.045+a*.05))*step(a,.10)+smoothstep(.0014,.0005,abs(a-.036))*step(y,1.04)*step(.90,y);c*=1.-.55*pk;}
   c=mix(c,teal*.8,smoothstep(1.481,1.483,y)*step(a,.088));c*=.92+.10*wv(vB.xy+vB.zz*.5);}
  else if(y>.5695){c=blk*(1.25+.25*wv(vB.xy+vB.zz));float pn=smoothstep(.034,.030,abs(vB.x+.02));c=mix(c,teal*.55,pn*step(.13,a)*step(y,.86));float ln=smoothstep(.0030,.0018,abs(vB.x-.016))*step(.13,a);c=mix(c,emb,ln);c*=1.-.5*smoothstep(.0016,.0006,abs(y-.590));sR=.66;}
  else if(y>.415&&vB.x>-.012){float pad=smoothstep(.050,.046,length(vec2((y-.498)*.72,a-.11)));c=mix(vec3(.013)*(1.+.3*wv(vB.zy)),vec3(.030,.032,.036),pad);c=mix(c,emb*.8,smoothstep(.0022,.0012,abs(length(vec2((y-.498)*.72,a-.11))-.040))*.0+step(.424,y)*step(y,.430));sR=mix(.78,.42,pad);}
  else if(y<.262){c=bone*(.93+.10*sin(y*2100.));c=mix(c,emb,step(.236,y)*step(y,.243));c=mix(c,teal*.7,step(y,.170));sR=.9;}else{c=skin*.97;sR=.53;}
  diffuseColor.rgb=c;`,rough:'roughnessFactor=sR;',normal:'{float q=wv(vB.xy*.8+vB.zz);normal=normalize(normal+dFdx(vWP)*0.);}'});
 const bones=[...Array(10)].map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=false;return b});
 const fw=V(1,0,0),bi=[[bind.P,bind.S],[bind.S,bind.N],...[0,1].flatMap(i=>[[bind['sh'+i],bind['el'+i]],[bind['el'+i],bind['wr'+i]]]),...[0,1].flatMap(i=>[[bind['hp'+i],bind['kn'+i]],[bind['kn'+i],bind['an'+i]]])].map(([a,b])=>frame(a,b,fw,new THREE.Matrix4()).invert());
 const skel=new THREE.Skeleton(bones,bi),body=new THREE.SkinnedMesh(g,bm);body.bind(skel,new THREE.Matrix4());body.frustumCulled=false;body.castShadow=body.receiveShadow=true;scene.add(body);
 // ---- head
 const head=new THREE.Group();head.matrixAutoUpdate=false;scene.add(head);const R=(g,m,p=head)=>{const q=new THREE.Mesh(g,m);q.castShadow=q.receiveShadow=true;p.add(q);return q};
 const hf=field([cone([-.024,-.05,0],[.000,.115,0],.050,.054,.02),ell([-.004,.212,0],[.099,.092,.077],.03),ell([.034,.162,0],[.062,.080,.056],.03),
  cone([.000,.165,.058],[.010,.118,.052],.013,.0165,.02,{m:1}),cone([.010,.118,.051],[.078,.0815,.017],.0165,.0165,.022,{m:1}),ell([.087,.0825,0],[.0185,.0165,.021],.020),ell([.066,.118,0],[.036,.032,.036],.03),
  ell([.068,.167,.043],[.024,.013,.020],.020,{m:1}),ell([.087,.2065,0],[.0165,.0105,.046],.014),cone([.097,.195,0],[.1165,.1585,0],.0066,.0090,.012),ell([.1175,.1550,0],[.0100,.0086,.0092],.007),ell([.1045,.1505,.0108],[.0092,.0062,.0060],.006,{m:1}),
  ell([.109,.1862,.031],[.018,.0125,.018],.013,{m:1,sub:1}),ell([.0920,.1835,.031],[.0136,.0132,.0140],.004,{m:1}),ell([.1075,.1832,.0315],[.012,.0046,.0128],.002,{m:1,sub:1}),
  cone([.0990,.1245,.0050],[.0905,.1215,.0200],.0052,.0032,.006,{m:1}),cone([.0985,.1140,0],[.0905,.1175,.0185],.0066,.0036,.006,{m:1}),
  ell([-.004,.172,.0775],[.019,.030,.009],.008,{m:1}),ell([.004,.174,.086],[.010,.018,.006],.005,{m:1,sub:1}),ell([.004,.146,.074],[.008,.010,.007],.008,{m:1}),cone([.010,.050,0],[.030,.070,0],.022,.02,.03),cone([-.03,.13,.045],[.010,-.01,.016],.011,.010,.03,{m:1})]);
 R(mesh(hf,[-.13,-.11,-.115],[.145,.32,.115],.0036),patch(new THREE.MeshPhysicalMaterial({roughness:.5,sheen:.25,sheenColor:new THREE.Color(.8,.35,.2)}),{key:'face',vp:'varying vec3 vB;',vb:'vB=position;',fp:'varying vec3 vB;uniform sampler2D uRock;float fR;',color:`vec3 c=vec3(${tone});float az=abs(vB.z);fR=.50;
  float lip=smoothstep(.0108,.0075,abs(vB.y-.1190+az*.03))*smoothstep(.0225,.0170,az)*smoothstep(.090,.096,vB.x);c=mix(c,vec3(.40,.165,.125),lip*.62);c*=1.-.55*smoothstep(.0014,.0004,abs(vB.y-.1192))*smoothstep(.021,.016,az)*step(.09,vB.x);fR=mix(fR,.36,lip);
  float beard=smoothstep(.150,.118,vB.y)*smoothstep(.058,.082,vB.y)*smoothstep(-.005,.03,vB.x)*(1.-lip);beard=max(beard,smoothstep(.012,.006,abs(vB.y-.1365))*smoothstep(.028,.020,az)*step(.09,vB.x)*(1.-lip));float gr=texture2D(uRock,vB.zy*46.+vB.x*31.).a;c=mix(c,vec3(.105,.062,.042),beard*(.22+.34*gr));
  c+=vec3(.075,.004,-.004)*smoothstep(.040,.0,length(vB-vec3(.080,.156,sign(vB.z)*.040)))*.8;c+=vec3(.05,-.004,-.004)*smoothstep(.018,.0,length(vB-vec3(.122,.156,0.)));
  float bw=mix(.0050,.0026,smoothstep(.018,.050,az));float br=smoothstep(bw,bw*.45,abs(vB.y-.2050-az*.10+pow(max(az-.036,0.),1.)*.45))*smoothstep(.012,.017,az)*smoothstep(.053,.046,az)*step(.07,vB.x);c=mix(c,vec3(.040,.022,.013),br*(.70+.3*gr));
  float ld=smoothstep(.0168,.0138,length(vec3(vB.x-.092,vB.y-.1835,az-.031)));c*=1.-ld*.16;c*=1.-.65*ld*smoothstep(.0022,.0008,abs(vB.y-.1832-.0046*sqrt(max(0.,1.-pow((az-.0315)/.0128,2.)))));
  c*=.95+.10*texture2D(uRock,vB.zy*5.+vB.x*3.).a;diffuseColor.rgb=c;`,rough:'roughnessFactor=fR;'}));
 for(const s of S)R(new THREE.SphereGeometry(.0121,24,16).translate(.0922,.1833,s*.031),patch(new THREE.MeshStandardMaterial({roughness:.10}),{key:'eye'+s,vp:'varying vec3 vB;',vb:'vB=position;',fp:'varying vec3 vB;',color:`{float r=length(vec2(vB.y-.1833,vB.z-(${(s*.0305).toFixed(4)})));vec3 c=vec3(.74,.71,.67);float ir=smoothstep(.0060,.0054,r);c=mix(c,mix(vec3(.10,.075,.030),vec3(.035,.030,.018),smoothstep(.0035,.0060,r)),ir);c=mix(c,vec3(.004),smoothstep(.0028,.0023,r));diffuseColor.rgb=c;}`}));
 // short dark hair, cropped close: a solid shell under the helmet, so nothing can poke through it
 const hairM=patch(new THREE.MeshStandardMaterial({color:0x1c110a,roughness:.55}),{key:'crop',vp:'varying vec3 vB;',vb:'vB=position;',fp:'varying vec3 vB;uniform sampler2D uRock;',color:'{float a=atan(vB.z,-vB.x);float n=texture2D(uRock,vec2(a*2.6,vB.y*1.1)).a*.6+texture2D(uRock,vec2(a*7.3,vB.y*2.3)).a*.4;diffuseColor.rgb*=.45+1.35*n;}'});
 R(mesh(field([ell([-.0065,.206,0],[.1025,.100,.0815],.004)],(d,x,y,z)=>{const a=Math.abs(z);let q=d;q=Math.max(q,lerp(.128,.150,smooth(-.075,-.020,x))-y);q=Math.max(q,x-(.026+(y-.17)*.25));q=Math.max(q,-(Math.hypot((x+.004)/.024,(y-.172)/.034,(a-.082)/.016)-1)*.016);q=Math.max(q,y-.235);q=Math.max(q,-(Math.hypot((x+.004)/.094,(y-.206)/.09,z/.071)-1)*.07);return q}),[-.12,.115,-.09],[.05,.245,.09],.0036),hairM);
 // helmet: vented half shell + visor
 const HC=[-.016,.222],HR=[.140,.105,.105];
 const hl=field([ell([HC[0],HC[1],0],HR,.004),ell([-.108,.212,0],[.046,.042,.076],.035),ell([-.02,.299,.037],[.075,.024,.013],.028,{m:1}),ell([-.045,.262,.080],[.070,.022,.014],.026,{m:1})],(d,x,y,z)=>{const d0=d,inn=-(Math.hypot((x+.01)/.118,(y-.215)/.094,z/.088)-1)*.09;let q=Math.max(d,inn);const cut=lerp(.182+(x-.02)*.22,.152,smooth(.0,-.075,x))-y;q=Math.max(q,cut);const az=Math.abs(z);
  // recessed vents, closed at the bottom
  for(const[z0,k,x0,x1,w]of[[0,0,-.030,.078,.0105],[.040,.16,-.020,.072,.0115],[.074,.12,-.040,.034,.0095],[.026,-.10,-.112,-.062,.0100],[.062,-.12,-.104,-.066,.0085]]){const px=clamp(x,x0,x1),t=(px-x0)/(x1-x0),dd=Math.hypot(x-px,az-(z0?z0+k*(px-x0-.04):0))-w*(.55+.45*Math.sin(3.14*(.15+.8*t)));if(y>.215)q=Math.max(q,-Math.max(dd,-(d0+.0125)))}return q-.002});
 const hm=patch(new THREE.MeshPhysicalMaterial({color:0xe6e1d5,roughness:.42,clearcoat:.55,clearcoatRoughness:.22}),{key:'helm',vp:'varying vec3 vB;',vb:'vB=position;',fp:'varying vec3 vB;',color:`float e=length((vB-vec3(${HC[0]},${HC[1]},0.))/vec3(${HR.join(',')}));float k=vB.y-.203-vB.x*.24-.05*max(0.,-vB.x-.05);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.105,.125),smoothstep(.0010,-.0010,k));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.150,.022),smoothstep(.0028,.0014,abs(k-.003)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.010),smoothstep(.978,.955,e)*step(.215,vB.y));float ry=lerp_(vB.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),step(vB.y,ry+.0065));`.replace('lerp_(vB.x)','mix(.182+(vB.x-.02)*.22,.152,smoothstep(0.,-.075,vB.x))')});
 R(mesh(hl,[-.18,.12,-.13],[.15,.36,.13],.0036),hm);
 R(mesh(field([ell([.115,.245,0],[.098,.020,.090],.01)],(d,x,y,z)=>{const c=.249-(x-.1)*.13-z*z*3.0+.004*Math.cos(z*70)*smooth(.10,.16,x);return Math.max(d,.082-x+Math.abs(z)*.15,Math.abs(y-c)-.0036)}),[.04,.20,-.11],[.225,.30,.11],.0040),patch(new THREE.MeshPhysicalMaterial({color:0x101418,roughness:.38,clearcoat:.4}),{key:'peak',vp:'varying vec3 vB;',vb:'vB=position;',fp:'varying vec3 vB;',color:'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.150,.022),smoothstep(.0020,.0010,abs(abs(vB.z)-.030-.10*(vB.x-.1)))*step(.10,vB.x));'}));
 const blk=patch(new THREE.MeshStandardMaterial({color:0x0b0b0d,roughness:.4}));R(new THREE.SphereGeometry(1,24,16).scale(.112,.088,.083).translate(-.012,.215,0),blk);
 for(const s of S)R(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.022,.205,s*.090),V(.020,.150,s*.078),V(.030,.100,s*.066),V(.046,.068,s*.034),V(.052,.0585,s*.012),V(.053,.0575,0)]),20,.0032,6),blk);
 // wraparound glasses
 R(new THREE.SphereGeometry(.0785,40,14,-.98+Math.PI*0,1.96,1.28,.52).rotateY(Math.PI/2*0).scale(1.02,.86,.93).rotateY(Math.PI).translate(.0335,.187,0),patch(new THREE.MeshPhysicalMaterial({color:0x3a1c0a,roughness:.04,metalness:.6,envMapIntensity:1.5,side:THREE.DoubleSide,transparent:true,opacity:.62})));
 for(const s of S)R(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.075,.196,s*.062),V(.04,.193,s*.077),V(-.01,.186,s*.082)]),12,.0028,6),blk);
 // hair: ribbons that stream in the airflow
 {const r=rng(12),P=[],T=[],I=[],Rt=[];for(let i=0;i<260;i++){const a=Math.PI+(r()-.5)*1.9,q0=r(),ra=Math.sqrt(Math.max(0,1-(((.131+q0*.022)-.206)/.100)**2))*1.0,x=-.0065+Math.cos(a)*.1025*ra,z=Math.sin(a)*.0815*ra,y=.131+q0*.022,L=.014+r()*.016,w=.0016+r()*.0012,s=P.length/3,ox=Math.cos(a),oz=Math.sin(a),q=r();for(let j=0;j<7;j++){const t=j/6,c=ox*L*(.12*t+.10*t*t),d=-L*(.95*t);for(const e of[-1,1]){P.push(x+c-oz*e*w*(1-t*.8),y+d,z+oz*L*.3*t+ox*e*w*(1-t*.8));T.push(t*L*16,q);Rt.push(ox,.25,oz)}if(j<6){const k=s+j*2;I.push(k,k+1,k+3,k,k+3,k+2)}}}
  const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));hg.setAttribute('normal',new THREE.Float32BufferAttribute(Rt,3));hg.setAttribute('aT',new THREE.Float32BufferAttribute(T,2));hg.setIndex(I);
  const m=R(hg,patch(new THREE.MeshStandardMaterial({color:0x1c110a,roughness:.5,side:THREE.DoubleSide}),{key:'hair',vp:'attribute vec2 aT;varying vec2 vT;uniform float uTime,uSpd;uniform vec3 uAir;',vb:'vT=aT;{float t=aT.x;float k=t*t*.085;vec3 w=uAir*uSpd*k*(1.+.25*sin(uTime*9.+aT.y*40.));w+=vec3(sin(uTime*27.+aT.y*60.+t*3.),sin(uTime*33.+aT.y*90.+t*4.),cos(uTime*24.+aT.y*70.+t*3.))*t*t*.010*uSpd;transformed+=w;transformed.y+=length(w)*.42;}',fp:'varying vec2 vT;',color:'diffuseColor.rgb*=.55+.9*vT.y+.35*vT.x;',normal:'normal=normalize(vNormal);'}));m.frustumCulled=false}
 // ---- gloved hands wrapped on the grip (origin = grip centre, bar along z)
 const gm=patch(new THREE.MeshStandardMaterial({color:0x0e1215,roughness:.72}),{key:'glove',vp:'varying vec3 vB;',vb:'vB=position;',fp:'varying vec3 vB;'+cloth,color:'diffuseColor.rgb*=1.+.35*wv(vB.xz);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.105,.125)*1.4,smoothstep(.006,.005,abs(vB.x+.062+vB.y*.2)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.125,.02),step(.026,vB.y)*step(-.045,vB.x)*step(vB.x,-.012)*step(abs(vB.z),.030)*.9);'});
 const hands=S.map((s,i)=>{const p=[ell([-.022,.024,0],[.036,.0175,.043],.012),cone([-.035,.028,0],[-.078,.047,0],.029,.029,.03),cap([-.070,.043,0],[-.100,.056,0],.034,.036,.01),cone([-.02,.006,-s*.040],[.012,-.018,-s*.043],.0125,.0098,.012),cone([-.036,.02,-s*.028],[-.02,.006,-s*.040],.016,.0125,.014),cone([.012,-.018,-s*.043],[.024,-.022,-s*.030],.0098,.0085,.004)];
  for(let f=0;f<4;f++){const z=s*(-.031+f*.0208),rr=.0098-(f===3?.0014:0);const an=[1.75,.75,-.45,-1.55],q=.0275;const pt=an.map(a=>[Math.cos(a)*q,Math.sin(a)*q,z]);if(f===0){p.push(cone(pt[0],[.030,.020,z],rr,rr*.97,.004),cone([.030,.020,z],[.058,.004,z-s*.002],rr*.97,rr*.9,.003),cone([.058,.004,z-s*.002],[.064,-.017,z-s*.004],rr*.9,rr*.8,.003))}else for(let k=0;k<3;k++)p.push(cone(pt[k],pt[k+1],rr*(1-k*.05),rr*(.95-k*.05),.0035))}
  const m=R(mesh(field(p),[-.145,-.05,-.075],[.09,.11,.075],.0036),gm,scene);m.matrixAutoUpdate=false;return m});
 // ---- shoes (origin = ankle)
 const shoeM=patch(new THREE.MeshStandardMaterial({roughness:.6}),{key:'shoe',vp:'varying vec3 vB;',vb:'vB=position;',fp:'varying vec3 vB;'+cloth,color:'vec3 c=vec3(.030,.034,.038);c=mix(c,vec3(.018,.105,.125),step(-.060,vB.x)*step(vB.x,.0)*step(vB.y,-.01));c=mix(c,vec3(.020),step(.085,vB.x)*step(vB.y,-.045));float la=step(.012,vB.x)*step(vB.x,.095)*step(abs(vB.z),.022);c=mix(c,vec3(.03),la*step(.45,fract(vB.x*70.)));c=mix(c,vec3(.40,.085,.02),smoothstep(.006,.004,abs(vB.x+.02+vB.y*.6))*step(-.075,vB.y));c=mix(c,vec3(.60,.56,.48),step(vB.y,-.079)*step(-.090,vB.y));c=mix(c,vec3(.02),step(.012,vB.y));diffuseColor.rgb=c;'});
 const shg=mesh(field([cone([-.012,.03,0],[-.012,-.04,0],.045,.044,.02),ell([-.035,-.055,0],[.042,.04,.036],.03),ell([.045,-.055,0],[.085,.040,.040],.04),ell([.115,-.068,0],[.062,.027,.044],.03),bx([.045,-.090,0],[.128,.0125,.040],.010,.012)]),[-.10,-.12,-.065],[.20,.085,.065],.005);
 const shoes=S.map(()=>{const m=R(shg,shoeM,scene);m.matrixAutoUpdate=false;return m});
 const all=[body,head,...hands,...shoes];
 // ---------- joints -> bones
 const T1=new THREE.Matrix4(),r1=V(),r2=V(),r3=V(),fwd=V(),pf=V(),cx=V();
 const skin=J=>{cx.copy(J.sh1).sub(J.sh0);r1.copy(J.N).sub(J.S);fwd.crossVectors(r1,cx).normalize();cx.copy(J.hp1).sub(J.hp0);r1.copy(J.S).sub(J.P);pf.crossVectors(r1,cx).normalize();
  frame(J.P,J.S,pf,bones[0].matrixWorld);frame(J.S,J.N,fwd,bones[1].matrixWorld);
  for(const i of[0,1]){r2.copy(J['sh'+i]).add(J['wr'+i]).multiplyScalar(.5).sub(J['el'+i]).addScaledVector(fwd,.02);frame(J['sh'+i],J['el'+i],r2,bones[2+i*2].matrixWorld);frame(J['el'+i],J['wr'+i],r2,bones[3+i*2].matrixWorld);
   r3.copy(J['hp'+i]).add(J['an'+i]).multiplyScalar(-.5).add(J['kn'+i]).addScaledVector(pf,.04);frame(J['hp'+i],J['kn'+i],r3,bones[6+i*2].matrixWorld);frame(J['kn'+i],J['an'+i],r3,bones[7+i*2].matrixWorld);
   hands[i].matrix.copy(J.hand[i]);shoes[i].matrix.copy(J.foot[i]);hands[i].matrixWorldNeedsUpdate=shoes[i].matrixWorldNeedsUpdate=true}
  head.matrix.copy(J.head);head.matrixWorldNeedsUpdate=true};
 // ---------- riding pose (bike-local IK)
 const J={hand:[new THREE.Matrix4(),new THREE.Matrix4()],foot:[new THREE.Matrix4(),new THREE.Matrix4()],head:new THREE.Matrix4()};for(const k of Object.keys(bind))J[k]=V();
 const st={hx:-.34,hy:1.06,tx:.36,ty:1,b:0,bv:0,lz:0,yaw:0,sit:0,ph:0,hb:0};
 const ik=(a,c,l1,l2,pole,out)=>{const d=r1.copy(c).sub(a),L=Math.min(d.length(),(l1+l2)*.998);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x));r2.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();return out.copy(a).addScaledVector(d,x).addScaledVector(r2,h)};
 const e1=new THREE.Euler(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion();
 const pose=(b,bm,dt,t)=>{
  const v=b.speed,slope=-b.pitch,air=smooth(.08,.35,b.air),ped=b.throttle*(1-air),sit=ped*smooth(16,8,v)*0+ped*.85;
  // chest is a mass on springs made of arms and legs
  const drive=clamp((b.f.F+b.r.F)/(88*9.8)-1,-1.2,4);st.bv+=(-st.b*190-st.bv*17-drive*4.2)*Math.min(dt,.03);st.b=clamp(st.b+st.bv*Math.min(dt,.03),-.15,.09);
  const tk=b.tuck*(1-ped*.5),cr=b.crouch;st.sit=damp(st.sit,sit,6,dt);
  const hy=lerp(lerp(1.075,.992,st.sit),1.0,tk)-cr*.11+air*.03,hx=lerp(lerp(-.345,-.285,st.sit),-.40,tk)-slope*.16-b.brake*.085-cr*.05;
  st.hx=damp(st.hx,hx,7,dt);st.hy=damp(st.hy,hy,8,dt);const stand=ped*(1-st.sit*.6),bob=Math.sin(b.crank*2)*.010*ped,sway=Math.sin(b.crank)*.024*ped*(.5+stand);
  st.lz=damp(st.lz,-b.roll*.13+b.wob*.09-(b.wSide||0)*.06,7,dt);st.yaw=damp(st.yaw,b.steerVis*.9+b.yawRate*.12,6,dt);
  const rs=b.rest||0,rt=b.restT||0,ar=smooth(.7,1.3,rt)*smooth(3.6,2.7,rt);const pt=rs*.62+lerp(lerp(.70,.82,st.sit),.28,tk)-b.brake*-.10-cr*.16-slope*.18+st.b*1.1-clamp(b.wHead||0,0,1)*.10; // torso angle above horizontal
  J.P.set(st.hx,st.hy+st.b*.75+bob,st.lz+sway*.6);if(rs>.01){J.P.y=lerp(J.P.y,.875,rs);J.P.x=lerp(J.P.x,-.10,rs);J.P.z-=.05*rs}const lat=st.lz*1.15-sway*.5-b.roll*.07;const c=Math.cos(pt),s=Math.sin(pt);
  J.N.set(J.P.x+c*.495,J.P.y+s*.495,lat*1.1);J.S.set(J.P.x+c*.225-s*.045,J.P.y+s*.225+c*.045,(J.P.z+J.N.z)*.5);
  const tw=b.steerVis*.35-b.roll*.12,cy=Math.cos(tw),sy=Math.sin(tw),rl=-b.roll*.22+sway*1.2;
  S.forEach((q,i)=>{J['sh'+i].set(J.N.x-c*.055-s*.0-q*sy*.18,J.N.y-s*.055+rl*q*.18,J.N.z+q*.184*cy);const pr=ped*Math.sin(b.crank+(i?0:Math.PI))*.014;J['hp'+i].set(J.P.x+.008,J.P.y-.028+pr,J.P.z+q*.093)});
  bm.st.updateMatrix();bm.sin.updateMatrix();T1.multiplyMatrices(bm.st.matrix,bm.sin.matrix);
  S.forEach((q,i)=>{const g=bm.gripPos[i];J.hand[i].makeRotationZ(-.42+tk*.28).setPosition(g).premultiply(T1);if(i===1&&ar>0){const k=r1.setFromMatrixPosition(J.hand[1]);k.lerp(r2.set(J.N.x+.16,J.N.y+.50,J.N.z+.26),ar);J.hand[1].makeRotationZ(-.42+ar*1.7).setPosition(k)}J['wr'+i].set(-.090,.052,0).applyMatrix4(J.hand[i]);ik(J['sh'+i],J['wr'+i],LEN.ua,LEN.fa,r3.set(-.45-tk*.2,.18-tk*.7,q*1.0),J['el'+i]);
   const a=b.crank,px=(i?1:-1)*CR*Math.cos(a),py=-(i?1:-1)*CR*Math.sin(a),tilt=clamp(-.10+.20*Math.sin(-a+(i?0:Math.PI))*Math.min(1,b.cadence/4)+slope*.35,-.5,.5);b.footTilt||=[0,0];b.footTilt[i]=tilt;const pz=(i?.082+.062:-.077-.062);
   J.foot[i].makeRotationZ(tilt);r3.set(.078,-.112,0).applyMatrix4(J.foot[i]);J.foot[i].setPosition(BB.x+px-r3.x,BB.y+py-r3.y,pz*.96);if(i===0&&rs>.01){J.foot[0].makeRotationZ(lerp(tilt,0,rs));J.foot[0].setPosition(lerp(BB.x+px-r3.x,-.02,rs),lerp(BB.y+py-r3.y,.035,rs)+Math.sin(rs*Math.PI)*.05,lerp(pz*.96,-.25,rs))}J['an'+i].set(0,.005,0).applyMatrix4(J.foot[i]);ik(J['hp'+i],J['an'+i],LEN.th,LEN.sh,r3.set(1,.25,q*(.22+Math.abs(b.roll)*.35*(Math.sign(b.roll)===q?1:0))),J['kn'+i])});
  // head stays level with the horizon and looks through the turn
  st.ph=damp(st.ph,-slope*.35-.10+tk*.12,6,dt);q1.setFromEuler(e1.set(-b.roll*.72,-st.yaw*.75,-b.pitch*.55+st.ph+st.b*.8,'YXZ'));J.head.compose(r3.copy(J.N).add(V(.012,.018-tk*.01,0)),q1,V(1,1,1));
  // to world
  const W=T1.copy(bm.root.matrix).multiply(bm.ch.matrix);for(const k in bind)J[k].applyMatrix4(W);for(const a of[J.hand,J.foot])for(const m of a)m.premultiply(W);J.head.premultiply(W);skin(J)};
 return{J,skin,pose,bind,all,st,head}}
