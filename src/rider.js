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
const cloth=`float wv(vec2 p){vec2 q=sin(p*2600.);return q.x*q.y;}`;
export function buildRider(scene){
 // ---- body
 const pr=[ell([-.012,.955,0],[.115,.12,.165],.04),ell([0,1.10,0],[.106,.18,.145],.05),ell([-.004,1.27,0],[.124,.19,.168],.06),ell([-.03,1.33,0],[.09,.12,.15],.04),
  ell([.066,1.315,.075],[.058,.062,.08],.04,{m:1}),cone([-.015,1.455,0],[-.012,1.405,.13],.052,.05,.05,{m:1}),ell([-.07,.915,.073],[.095,.1,.085],.04,{m:1}),ell([-.075,1.30,.09],[.04,.11,.06],.04,{m:1}),
  cone([0,1.39,.17],[0,1.33,.475],.056,.041,.04,{m:1}),ell([.002,1.395,.205],[.062,.056,.075],.04,{m:1}),ell([.022,1.36,.34],[.032,.036,.085],.03,{m:1}),ell([-.024,1.36,.33],[.03,.036,.09],.03,{m:1}),
  cap([0,1.392,.18],[0,1.338,.435],.074,.066,.03,{m:1}),cone([0,1.33,.475],[0,1.29,.756],.040,.0265,.02,{m:1}),ell([.014,1.322,.555],[.034,.036,.085],.025,{m:1}),ell([-.014,1.32,.55],[.032,.034,.08],.025,{m:1}),
  cone([0,.90,.095],[.004,.50,.11],.092,.054,.05,{m:1}),ell([.032,.70,.112],[.056,.15,.06],.04,{m:1}),ell([-.03,.70,.105],[.05,.15,.055],.04,{m:1}),cap([0,.90,.10],[.004,.572,.112],.116,.088,.03,{m:1}),
  ell([.018,.50,.11],[.046,.056,.049],.02,{m:1}),ell([.044,.50,.11],[.026,.072,.046],.012,{m:1}),cone([0,.49,.11],[-.005,.09,.12],.049,.034,.03,{m:1}),ell([-.03,.36,.112],[.041,.105,.045],.03,{m:1}),ell([.012,.34,.114],[.03,.12,.036],.03,{m:1}),
  cap([-.02,1.04,0],[-.022,.872,0],.128,.142,.03,{sz:1.32}),cap([-.012,1.43,0],[-.002,1.482,0],.066,.057,.025)];
 const bf=field(pr,(d,x,y,z)=>{const a=Math.abs(z);let c=0;if(y>.86&&a<.44)c=1;else if(y>.565&&y<=.9&&a<.26)c=1;if(c&&Math.abs(d)<.05){const n=fbm3(x*9+a*5,y*7-a*3,z*9,3),rd=1-Math.abs(noise3(x*13+y*9,y*11-z*6,z*13));d-=n*.010+Math.max(0,rd-.72)*.022}return d});
 const g=mesh(bf,[-.21,.05,-.79],[.17,1.53,.79],.0115);
 const n=g.attributes.position.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);
 for(let i=0;i<n;i++){const x=g.attributes.position.getX(i),y=g.attributes.position.getY(i),z=g.attributes.position.getZ(i),a=Math.abs(z),sd=z>0?1:0;const w=new Float32Array(10);
  if(y>1.12&&a>.10){const arm=smooth(.135,.25,a)*smooth(1.17,1.29,y+a*.12),fo=smooth(.425,.525,a);w[1]=1-arm;w[2+sd*2]=arm*(1-fo);w[3+sd*2]=arm*fo}
  else{const leg=smooth(1.0,.83,y+(x>0?-.02:.03)),sh=smooth(.555,.445,y),r=y<.8?sd:smooth(-.035,.035,z),ch=smooth(1.05,1.29,y);w[0]=(1-leg)*(1-ch);w[1]=(1-leg)*ch;for(const k of[0,1]){const q=k?r:1-r;w[6+k*2]=leg*(1-sh)*q;w[7+k*2]=leg*sh*q}}
  const o=[...w.keys()].sort((p,q)=>w[q]-w[p]).slice(0,4),t=o.reduce((s,k)=>s+w[k],0);o.forEach((k,j)=>{si[i*4+j]=k;sw[i*4+j]=w[k]/t})}
 g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
 const logo=(()=>{const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#fff';x.font='600 104px Didot, "Bodoni 72", Georgia, serif';x.textAlign='center';x.fillText('MARMO',256,150);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t})();
 const bm=patch(new THREE.MeshStandardMaterial({roughness:.8}),{key:'body',time:0,u:{uLogo:{value:logo}},vp:'varying vec3 vB;uniform float uTime,uSpd;',vb:`vB=position;{float a=abs(position.z);float bk=smoothstep(.02,-.10,position.x)*smoothstep(.87,.93,position.y)*smoothstep(1.42,1.25,position.y)*step(a,.24);float hem=smoothstep(1.02,.88,position.y)*smoothstep(.862,.872,position.y)*step(a,.26);float sl=smoothstep(.27,.42,a)*step(a,.445)*step(1.2,position.y);float sho=smoothstep(.72,.58,position.y)*step(.567,position.y);
  float f=sin(uTime*34.+position.y*46.+position.z*15.)*.5+sin(uTime*51.-position.y*71.+position.z*38.)*.35+sin(uTime*23.+position.z*52.)*.4;float amp=bk*.0085+hem*.012+sl*.0085+sho*.006;transformed+=objectNormal*(f*amp*uSpd+bk*.022*uSpd+hem*.012*uSpd);}`,
  fp:'varying vec3 vB;uniform sampler2D uLogo;uniform float uTime;float sR;'+cloth,color:`float a=abs(vB.z),y=vB.y;float arm=step(.15,a)*step(1.15,y);vec3 navy=vec3(.012,.030,.060),cream=vec3(.70,.65,.55),rust=vec3(.52,.105,.025),char3=vec3(.022,.024,.028);vec3 skin=vec3(${tone});vec3 c;sR=.82;
  float inS=arm*step(a,.4365),jer=step(.868,y);
  if(arm>.5&&a>.4365){c=skin*(1.-.10*smoothstep(.6,.75,a));sR=.52;c*=.94+.12*sin(vB.z*90.)*.2;}
  else if(jer>.5){c=navy;float yy=y-min(a,.2)*.10;float b=smoothstep(1.262,1.264,yy)-smoothstep(1.322,1.324,yy);float t=smoothstep(1.246,1.248,yy)-smoothstep(1.257,1.259,yy);if(inS>.5){b=step(.372,a)*step(a,.422);t=step(.352,a)*step(a,.363);}c=mix(c,cream,b);c=mix(c,rust,t);if(vB.x<0.&&a<.13&&inS<.5){float l=texture2D(uLogo,vec2(.5+vB.z/.27,(y-1.075)/.135)).a*step(1.075,y)*step(y,1.21);c=mix(c,cream,l);}c=mix(c,rust*.8,step(1.468,y)*step(a,.088));c*=.92+.10*wv(vB.xy+vB.zz*.5);}
  else if(y>.5665){c=char3*(1.+.22*wv(vB.xy+vB.zz));float st=step(.0,vB.z*sign(vB.z)-.1)*(smoothstep(.006,.004,abs(vB.x-.0)))*step(.15,a);c=mix(c,rust,st);sR=.7;}
  else if(y>.415&&vB.x>-.012){c=vec3(.016)*(1.+.3*wv(vB.zy));sR=.75;c=mix(c,vec3(.05),smoothstep(.012,.008,abs(length(vec2((y-.5)*.7,a-.11))-.028)));}
  else if(y<.255){c=cream*(.93+.10*sin(y*2100.));c=mix(c,rust,step(.222,y)*step(y,.238));sR=.9;}else{c=skin*.96;sR=.55;}
  diffuseColor.rgb=c;`,rough:'roughnessFactor=sR;',normal:'{float q=wv(vB.xy*.8+vB.zz);normal=normalize(normal+dFdx(vWP)*0.);}'});
 const bones=[...Array(10)].map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=false;return b});
 const fw=V(1,0,0),bi=[[bind.P,bind.S],[bind.S,bind.N],...[0,1].flatMap(i=>[[bind['sh'+i],bind['el'+i]],[bind['el'+i],bind['wr'+i]]]),...[0,1].flatMap(i=>[[bind['hp'+i],bind['kn'+i]],[bind['kn'+i],bind['an'+i]]])].map(([a,b])=>frame(a,b,fw,new THREE.Matrix4()).invert());
 const skel=new THREE.Skeleton(bones,bi),body=new THREE.SkinnedMesh(g,bm);body.bind(skel,new THREE.Matrix4());body.frustumCulled=false;body.castShadow=body.receiveShadow=true;scene.add(body);
 // ---- head
 const head=new THREE.Group();head.matrixAutoUpdate=false;scene.add(head);const R=(g,m,p=head)=>{const q=new THREE.Mesh(g,m);q.castShadow=q.receiveShadow=true;p.add(q);return q};
 const hf=field([cone([-.012,-.04,0],[.006,.115,0],.057,.052,.02),ell([-.004,.212,0],[.099,.092,.077],.03),ell([.036,.158,0],[.063,.082,.057],.035),ell([.052,.118,0],[.045,.035,.047],.03),ell([.080,.089,0],[.021,.018,.022],.025),ell([.066,.168,.040],[.024,.018,.020],.02,{m:1}),ell([.084,.204,0],[.018,.012,.046],.018),cone([.094,.190,0],[.117,.156,0],.0075,.0115,.012),ell([.104,.150,.0105],[.010,.007,.007],.008,{m:1}),
  ell([.106,.186,.031],[.018,.013,.017],.014,{m:1,sub:1}),ell([.092,.183,.031],[.0115,.0115,.0125],.004,{m:1}),cone([.0985,.1235,-.016],[.0985,.1235,.016],.0058,.0058,.007),cone([.0965,.1145,-.013],[.0965,.1145,.013],.0068,.0068,.007),ell([-.002,.170,.077],[.020,.031,.010],.010,{m:1}),ell([.006,.172,.085],[.010,.018,.006],.006,{m:1,sub:1}),cone([.01,.05,0],[.035,.075,0],.022,.02,.03)]);
 R(mesh(hf,[-.13,-.11,-.115],[.145,.32,.115],.0045),patch(new THREE.MeshPhysicalMaterial({roughness:.5,sheen:.25,sheenColor:new THREE.Color(.8,.35,.2)}),{key:'face',vp:'varying vec3 vB;',vb:'vB=position;',fp:'varying vec3 vB;uniform sampler2D uRock;',color:`vec3 c=vec3(${tone});float lip=smoothstep(.0105,.007,abs(vB.y-.119))*smoothstep(.024,.018,abs(vB.z))*smoothstep(.090,.096,vB.x);c=mix(c,vec3(.36,.12,.09),lip*.75);float beard=smoothstep(.148,.12,vB.y)*smoothstep(.055,.085,vB.y)*smoothstep(-.005,.03,vB.x)*(1.-lip);beard=max(beard,smoothstep(.014,.008,abs(vB.y-.139))*smoothstep(.03,.022,abs(vB.z))*step(.08,vB.x));c*=1.-beard*.42;c+=vec3(.09,.0,-.005)*smoothstep(.05,.0,length(vB-vec3(.075,.158,sign(vB.z)*.042)))*.8;float br=smoothstep(.007,.003,abs(vB.y-.206+abs(vB.z)*.12))*smoothstep(.012,.018,abs(vB.z))*smoothstep(.052,.046,abs(vB.z))*step(.07,vB.x);c=mix(c,vec3(.05,.028,.015),br*.85);c*=.94+.12*texture2D(uRock,vB.zy*5.+vB.x*3.).a;diffuseColor.rgb=c;`}));
 const eye=patch(new THREE.MeshStandardMaterial({color:0xe8e4dc,roughness:.15}));for(const s of S)R(new THREE.SphereGeometry(.0112,18,12).translate(.0935,.1835,s*.031),eye);
 // helmet: vented half shell + visor
 const hl=field([ell([-.012,.222,0],[.135,.108,.102],.004)],(d,x,y,z)=>{const inn=-(Math.hypot((x+.01)/.118,(y-.215)/.094,z/.088)-1)*.09;let q=Math.max(d,inn);const cut=(.176+(x+.02)*.30+Math.max(0,-x-.05)*.25)-y;q=Math.max(q,cut);const az=Math.abs(z);for(const[zc,x0,x1,w]of[[0,-.07,.075,.0115],[.034,-.085,.06,.0115],[.066,-.07,.035,.010]]){const px=clamp(x,x0,x1),dd=Math.hypot((x-px),(az-zc))-w;if(y>.23)q=Math.max(q,-dd+0)}return q-.003});
 const hm=patch(new THREE.MeshPhysicalMaterial({color:0xe9e4d8,roughness:.32,clearcoat:.8,clearcoatRoughness:.12}),{key:'helm',vp:'varying vec3 vB;',vb:'vB=position;',fp:'varying vec3 vB;',color:'float k=vB.y-.212-vB.x*.22;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.105,.025),smoothstep(.012,.010,abs(k)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.03,.045),smoothstep(-.012,-.014,k));'});
 R(mesh(hl,[-.17,.10,-.13],[.15,.35,.13],.0042),hm);R(mesh(field([ell([.115,.262,0],[.085,.020,.088],.01)],(d,x,y,z)=>Math.max(d,.085-x+Math.abs(z)*.2,-(y-(.262-(x-.1)*.18-z*z*2.6))-.004,(y-(.262-(x-.1)*.18-z*z*2.6))-.004)),[.04,.20,-.11],[.215,.30,.11],.0042),hm);
 const blk=patch(new THREE.MeshStandardMaterial({color:0x0b0b0d,roughness:.4}));R(new THREE.SphereGeometry(1,24,16).scale(.112,.088,.083).translate(-.012,.215,0),blk);
 for(const s of S)R(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.02,.21,s*.086),V(.015,.15,s*.078),V(.03,.10,s*.058),V(.05,.072,s*.02),V(.052,.069,0)]),20,.0032,6),blk);
 // wraparound glasses
 R(new THREE.SphereGeometry(.0785,40,14,-.98+Math.PI*0,1.96,1.28,.52).rotateY(Math.PI/2*0).scale(1.02,.86,.93).rotateY(Math.PI).translate(.0335,.187,0),patch(new THREE.MeshPhysicalMaterial({color:0x2a1205,roughness:.05,metalness:.85,envMapIntensity:2,side:THREE.DoubleSide})));
 for(const s of S)R(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.075,.196,s*.062),V(.04,.193,s*.077),V(-.01,.186,s*.082)]),12,.0028,6),blk);
 // hair: ribbons that stream in the airflow
 {const r=rng(12),P=[],T=[],I=[],Rt=[];for(let i=0;i<460;i++){const a=Math.PI+(r()-.5)*2.7,ra=.99,x=-.012+Math.cos(a)*.092*ra,z=Math.sin(a)*.078*ra,y=.182-r()*.075+(Math.cos(a)<-.5?-.02:.0),L=.085+r()*.12*(Math.cos(a)<-.2?1:.5),w=.0028+r()*.002,s=P.length/3,ox=Math.cos(a),oz=Math.sin(a),q=r();for(let j=0;j<7;j++){const t=j/6,c=ox*L*(.32*t+.10*t*t),d=-L*(.86*t)+.012*Math.sin(t*5+q*6);for(const e of[-1,1]){P.push(x+c-oz*e*w*(1-t*.8),y+d,z+oz*L*.3*t+ox*e*w*(1-t*.8));T.push(t*L*7,q);Rt.push(ox,.25,oz)}if(j<6){const k=s+j*2;I.push(k,k+1,k+3,k,k+3,k+2)}}}
  const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));hg.setAttribute('normal',new THREE.Float32BufferAttribute(Rt,3));hg.setAttribute('aT',new THREE.Float32BufferAttribute(T,2));hg.setIndex(I);
  const m=R(hg,patch(new THREE.MeshStandardMaterial({color:0x2a160a,roughness:.42,side:THREE.DoubleSide}),{key:'hair',vp:'attribute vec2 aT;varying vec2 vT;uniform float uTime,uSpd;uniform vec3 uAir;',vb:'vT=aT;{float t=aT.x;float k=t*t*.085;vec3 w=uAir*uSpd*k*(1.+.25*sin(uTime*9.+aT.y*40.));w+=vec3(sin(uTime*27.+aT.y*60.+t*3.),sin(uTime*33.+aT.y*90.+t*4.),cos(uTime*24.+aT.y*70.+t*3.))*t*t*.010*uSpd;transformed+=w;transformed.y+=length(w)*.42;}',fp:'varying vec2 vT;',color:'diffuseColor.rgb*=.55+.9*vT.y+.35*vT.x;',normal:'normal=normalize(vNormal);'}));m.frustumCulled=false}
 // ---- gloved hands wrapped on the grip (origin = grip centre, bar along z)
 const gm=patch(new THREE.MeshStandardMaterial({color:0x14181f,roughness:.8}),{key:'glove',vp:'varying vec3 vB;',vb:'vB=position;',fp:'varying vec3 vB;'+cloth,color:'diffuseColor.rgb*=1.+.35*wv(vB.xz);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.65,.55),smoothstep(.003,.002,abs(vB.x+.062+vB.y*.2)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.085,.02),step(.026,vB.y)*step(-.045,vB.x)*step(vB.x,-.012)*step(abs(vB.z),.030)*.9);'});
 const hands=S.map((s,i)=>{const p=[ell([-.022,.024,0],[.036,.0175,.043],.012),cone([-.035,.028,0],[-.078,.047,0],.029,.029,.03),cap([-.070,.043,0],[-.100,.056,0],.034,.036,.01),cone([-.02,.006,-s*.040],[.012,-.018,-s*.043],.0125,.0098,.012),cone([-.036,.02,-s*.028],[-.02,.006,-s*.040],.016,.0125,.014),cone([.012,-.018,-s*.043],[.024,-.022,-s*.030],.0098,.0085,.004)];
  for(let f=0;f<4;f++){const z=s*(-.031+f*.0208),rr=.0098-(f===3?.0014:0);const an=[1.75,.75,-.45,-1.55],q=.0275;const pt=an.map(a=>[Math.cos(a)*q,Math.sin(a)*q,z]);if(f===0){p.push(cone(pt[0],[.030,.020,z],rr,rr*.97,.004),cone([.030,.020,z],[.058,.004,z-s*.002],rr*.97,rr*.9,.003),cone([.058,.004,z-s*.002],[.064,-.017,z-s*.004],rr*.9,rr*.8,.003))}else for(let k=0;k<3;k++)p.push(cone(pt[k],pt[k+1],rr*(1-k*.05),rr*(.95-k*.05),.0035))}
  const m=R(mesh(field(p),[-.145,-.05,-.075],[.09,.11,.075],.0036),gm,scene);m.matrixAutoUpdate=false;return m});
 // ---- shoes (origin = ankle)
 const shoeM=patch(new THREE.MeshStandardMaterial({roughness:.6}),{key:'shoe',vp:'varying vec3 vB;',vb:'vB=position;',fp:'varying vec3 vB;'+cloth,color:'vec3 c=vec3(.62,.58,.50);c=mix(c,vec3(.035),step(.085,vB.x)*step(vB.y,-.045));float la=step(.012,vB.x)*step(vB.x,.095)*step(abs(vB.z),.022);c=mix(c,vec3(.03),la*step(.45,fract(vB.x*70.)));c=mix(c,vec3(.40,.085,.02),smoothstep(.006,.004,abs(vB.x+.02+vB.y*.6))*step(-.075,vB.y));c=mix(c,vec3(.50,.27,.12),step(vB.y,-.079));c=mix(c,vec3(.02),step(.012,vB.y));diffuseColor.rgb=c;'});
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
  st.lz=damp(st.lz,-b.roll*.13+b.wob*.09,7,dt);st.yaw=damp(st.yaw,b.steerVis*.9+b.yawRate*.12,6,dt);
  const pt=lerp(lerp(.70,.82,st.sit),.28,tk)-b.brake*-.10-cr*.16-slope*.18+st.b*1.1; // torso angle above horizontal
  J.P.set(st.hx,st.hy+st.b*.75+bob,st.lz+sway*.6);const lat=st.lz*1.15-sway*.5-b.roll*.07;const c=Math.cos(pt),s=Math.sin(pt);
  J.N.set(J.P.x+c*.495,J.P.y+s*.495,lat*1.1);J.S.set(J.P.x+c*.225-s*.045,J.P.y+s*.225+c*.045,(J.P.z+J.N.z)*.5);
  const tw=b.steerVis*.35-b.roll*.12,cy=Math.cos(tw),sy=Math.sin(tw),rl=-b.roll*.22+sway*1.2;
  S.forEach((q,i)=>{J['sh'+i].set(J.N.x-c*.055-s*.0-q*sy*.18,J.N.y-s*.055+rl*q*.18,J.N.z+q*.184*cy);const pr=ped*Math.sin(b.crank+(i?0:Math.PI))*.014;J['hp'+i].set(J.P.x+.008,J.P.y-.028+pr,J.P.z+q*.093)});
  bm.st.updateMatrix();bm.sin.updateMatrix();T1.multiplyMatrices(bm.st.matrix,bm.sin.matrix);
  S.forEach((q,i)=>{const g=bm.gripPos[i];J.hand[i].makeRotationZ(-.42+tk*.28).setPosition(g).premultiply(T1);J['wr'+i].set(-.090,.052,0).applyMatrix4(J.hand[i]);ik(J['sh'+i],J['wr'+i],LEN.ua,LEN.fa,r3.set(-.45-tk*.2,.18-tk*.7,q*1.0),J['el'+i]);
   const a=b.crank,px=(i?1:-1)*CR*Math.cos(a),py=-(i?1:-1)*CR*Math.sin(a),tilt=clamp(-.10+.20*Math.sin(-a+(i?0:Math.PI))*Math.min(1,b.cadence/4)+slope*.35,-.5,.5);b.footTilt||=[0,0];b.footTilt[i]=tilt;const pz=(i?.082+.062:-.077-.062);
   J.foot[i].makeRotationZ(tilt);r3.set(.078,-.112,0).applyMatrix4(J.foot[i]);J.foot[i].setPosition(BB.x+px-r3.x,BB.y+py-r3.y,pz*.96);J['an'+i].set(0,.005,0).applyMatrix4(J.foot[i]);ik(J['hp'+i],J['an'+i],LEN.th,LEN.sh,r3.set(1,.25,q*(.22+Math.abs(b.roll)*.35*(Math.sign(b.roll)===q?1:0))),J['kn'+i])});
  // head stays level with the horizon and looks through the turn
  st.ph=damp(st.ph,-slope*.35-.10+tk*.12,6,dt);q1.setFromEuler(e1.set(-b.roll*.72,-st.yaw*.75,-b.pitch*.55+st.ph+st.b*.8,'YXZ'));J.head.compose(r3.copy(J.N).add(V(.012,.018-tk*.01,0)),q1,V(1,1,1));
  // to world
  const W=T1.copy(bm.root.matrix).multiply(bm.ch.matrix);for(const k in bind)J[k].applyMatrix4(W);for(const a of[J.hand,J.foot])for(const m of a)m.premultiply(W);J.head.premultiply(W);skin(J)};
 return{J,skin,pose,bind,all,st,head}}
