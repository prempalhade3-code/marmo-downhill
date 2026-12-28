// Verlet ragdoll + separated bike. Both collide with the real steps, balustrades, rock and terrain.
import * as THREE from 'three';
import {clamp,smooth} from './util.js';
import {R,query,treadY,at} from './route.js';
import {hAt,grad,inPillar} from './terrain.js';
import {LEN} from './rider.js';
import {FA,RA,BB,DATUM} from './bikemodel.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const BP=[FA,RA,V(.345,1.015,-.40),V(.345,1.015,.40),V(-.28,.93,0),BB.clone().add(V(0,-.15,0)),V(FA.x,.70,0),V(RA.x,.70,0)];
export class Crash{
 constructor(b,rider,bm,why){this.t=0;this.ev=[];this.p=[];this.c=[];this.still=0;const J=rider.J,v=V(b.vx,b.vy,b.vz),f=V(Math.cos(b.yaw),0,Math.sin(b.yaw)),rt=V(-f.z,0,f.x),P=(pos,r,w,vel)=>{const o={x:pos.clone(),q:pos.clone().addScaledVector(vel,-1/240),r,w};this.p.push(o);return this.p.length-1};
  const hard=clamp(b.speed/22),pel=J.P.clone(),spin=(p,k)=>f.clone().multiplyScalar((p.y-pel.y)*k).add(V(0,-(p.clone().sub(pel).dot(f))*k,0)).addScaledVector(rt,b.roll*3*(p.y-pel.y+.6));
  const vr=v.clone().multiplyScalar(why.startsWith('Hit')?.75:.97).add(V(0,1.1+hard*1.3,0)).addScaledVector(rt,b.roll*2.2);
  const A=(k,pos,r,w=1)=>this[k]=P(pos,r,w,vr.clone().add(spin(pos,2.2+hard*3)));
  A('P',J.P,.12,.35);A('S',J.S,.12,.4);A('N',J.N,.09,.6);const hu=V().setFromMatrixColumn(J.head,1);A('H',J.N.clone().addScaledVector(hu,.21),.115,.7);
  for(const i of[0,1]){A('sh'+i,J['sh'+i],.07);A('el'+i,J['el'+i],.045,1.4);A('wr'+i,J['wr'+i],.045,1.8);A('hp'+i,J['hp'+i],.10,.6);A('kn'+i,J['kn'+i],.06);A('an'+i,J['an'+i],.055,1.5);A('to'+i,J['an'+i].clone().addScaledVector(V().setFromMatrixColumn(J.foot[i],0),.15).addScaledVector(V().setFromMatrixColumn(J.foot[i],1),-.06),.04,2)}
  const c=(a,b,l,k=1,mode=0)=>this.c.push([this[a],this[b],l??this.p[this[a]].x.distanceTo(this.p[this[b]].x),k,mode]);
  c('P','S',.23);c('S','N',.275);c('P','N',.40,.6,1);c('N','H',.215);c('H','S',.40,.7,1);c('sh0','sh1',.368);c('hp0','hp1',.186);
  for(const i of[0,1]){c('N','sh'+i,.195);c('S','sh'+i,.29);c('S','hp'+i,.265);c('P','hp'+i,.10);c('sh'+i,'hp'+(1-i),.56,.5,1);c('sh'+i,'el'+i,LEN.ua);c('el'+i,'wr'+i,LEN.fa);c('sh'+i,'wr'+i,.22,.6,1);c('hp'+i,'kn'+i,LEN.th);c('kn'+i,'an'+i,LEN.sh);c('hp'+i,'an'+i,.36,.7,1);c('an'+i,'to'+i,.15);c('kn'+i,'to'+i,.40,.6,1);c('H','sh'+i,.24,.7,1);c('S','kn'+i,.30,.6,1);c('N','el'+i,.26,.5,1)}
  c('kn0','kn1',.13,.7,1);c('an0','an1',.12,.6,1);this.nr=this.p.length;
  const W=bm.root.matrix;this.b0=this.p.length;const vb=v.clone().add(V(0,.8+hard*1.4,0)).addScaledVector(rt,-b.roll*1.5);BP.forEach(q=>{const w=q.clone().applyMatrix4(W);P(w,q===FA||q===RA?.35:.05,.5,vb.clone().add(f.clone().multiplyScalar((w.y-pel.y+.5)*(why.startsWith('Hit')||why==='Over the bars'?5:2))).addScaledVector(rt,b.roll*6*(w.y-b.y)))});
  for(let i=0;i<BP.length;i++)for(let j=i+1;j<BP.length;j++)this.c.push([this.b0+i,this.b0+j,BP[i].distanceTo(BP[j]),1,0]);
  this.vm=b.speed+7;this.y0=b.y;this.acc=0;this.fs=b.f.om;this.rs=b.r.om;this.sf=b.f.spin;this.sr=b.r.spin}
 floor(x,z,y){let h=hAt(x,z),n=null;const p=query(x,z,y);if(p&&Math.abs(p.f)<1.5){const t=treadY(p.s),a=Math.abs(p.l);if(a<p.hw+.45&&t<y+.75&&t>h-.5){h=Math.max(h,t);n='deck';const i=Math.min(R.N-1,Math.round(p.s*2)),rl=p.l<0?R.railL[i]:R.railR[i],H=rl===1?1.05:rl===2?.78:0;if(H&&a>p.hw-.12&&y<t+H+.13)return{h:t,n,wall:p,H}}}return{h,n}}
 step(dt){this.t+=dt;this.acc+=Math.min(dt,.05);const h=1/240;while(this.acc>=h){this.acc-=h;let mv=0;
   for(let i=0;i<this.p.length;i++){const o=this.p[i],vx=(o.x.x-o.q.x),vy=(o.x.y-o.q.y),vz=(o.x.z-o.q.z),sp=Math.hypot(vx,vy,vz)/h,wet=o.x.y<-.1?.96:1-Math.min(.02,sp*.00004);o.sp=sp;o.q.copy(o.x);o.x.x+=vx*wet;o.x.y+=vy*wet-(o.x.y<-.1?1.5:9.81)*h*h;o.x.z+=vz*wet;mv+=sp;
    if(o.x.y<0&&o.q.y>=0)this.ev.push(['splash',Math.min(1,sp/18),o.x.clone()])}
   for(let it=0;it<5;it++)for(const[a,b,l,k,m]of this.c){const A=this.p[a],B=this.p[b],dx=B.x.x-A.x.x,dy=B.x.y-A.x.y,dz=B.x.z-A.x.z,d=Math.hypot(dx,dy,dz)||1e-6;if(m&&d>l)continue;const s=(d-l)/d*k/(A.w+B.w);A.x.x+=dx*s*A.w;A.x.y+=dy*s*A.w;A.x.z+=dz*s*A.w;B.x.x-=dx*s*B.w;B.x.y-=dy*s*B.w;B.x.z-=dz*s*B.w}
   for(let i=0;i<this.p.length;i++){const o=this.p[i];const F=this.floor(o.x.x,o.x.z,o.x.y);
    if(F.wall){const p=F.wall,sg=Math.sign(p.l),nx=Math.sin(p.h)*sg,nz=-Math.cos(p.h)*sg,d=Math.abs(p.l)-(p.hw-.12);if(d<.5){const e=Math.min(d,.06);o.x.x+=nx*e;o.x.z+=nz*e;o.q.x+=nx*e;o.q.z+=nz*e;const vn=(o.x.x-o.q.x)*nx+(o.x.z-o.q.z)*nz;if(vn<0){o.q.x=o.x.x-(o.x.x-o.q.x-nx*vn)*.7;o.q.z=o.x.z-(o.x.z-o.q.z-nz*vn)*.7}}}
    const pen=F.h+o.r-o.x.y;if(pen>0){let nx=0,ny=1,nz=0;if(!F.n){const g=grad(o.x.x,o.x.z,1);const l=Math.hypot(g[0],1,g[1]);nx=-g[0]/l;ny=1/l;nz=-g[1]/l}const dep=Math.min(pen*ny,.35);const vx=o.x.x-o.q.x,vy=o.x.y-o.q.y,vz=o.x.z-o.q.z,vn=vx*nx+vy*ny+vz*nz;o.x.x+=nx*dep;o.x.y+=ny*dep;o.x.z+=nz*dep;o.q.x+=nx*dep;o.q.y+=ny*dep;o.q.z+=nz*dep;const hit=-vn/h,mu=i===this.b0||i===this.b0+1?.996:.955,e=hit>2?-.22:0;
     if(vn<0){const tx=(vx-nx*vn)*mu,ty=(vy-ny*vn)*mu,tz=(vz-nz*vn)*mu;o.q.set(o.x.x-tx-nx*vn*e,o.x.y-ty-ny*vn*e,o.x.z-tz-nz*vn*e);if(hit>2.6)this.ev.push([i<this.nr?'body':'clang',clamp(hit/14),o.x.clone()])}}
    const q=inPillar(o.x.x,o.x.y,o.x.z);if(q&&!F.n){const e=Math.min(q.r-q.d,.2);o.x.x+=q.nx*e;o.x.z+=q.nz*e;const vn=(o.x.x-o.q.x)*q.nx+(o.x.z-o.q.z)*q.nz;o.q.x+=q.nx*vn;o.q.z+=q.nz*vn}
    const wx=o.x.x-o.q.x,wy=o.x.y-o.q.y,wz=o.x.z-o.q.z,sp=Math.hypot(wx,wy,wz)/h,mx=Math.min(o.sp+1.2,this.vm+9.8*Math.max(0,this.y0-o.x.y)*.25);if(sp>mx){const k=1-mx/sp;o.q.x+=wx*k;o.q.y+=wy*k;o.q.z+=wz*k}}
   this.still=mv/this.p.length<.5?this.still+h:0}}
 apply(rider,bm){const J=rider.J,g=k=>this.p[this[k]].x;for(const k of['P','S','N'])J[k].copy(g(k));for(const i of[0,1])for(const k of['sh','el','wr','hp','kn','an'])J[k+i].copy(g(k+i));
  const sx=g('sh1').clone().sub(g('sh0')),up=g('H').clone().sub(g('N')).normalize(),fw=V().crossVectors(up,sx).normalize(),rz=V().crossVectors(fw,up).normalize();J.head.makeBasis(fw,up,rz).setPosition(J.N.clone().addScaledVector(up,.015));
  for(const i of[0,1]){const f=J['wr'+i].clone().sub(J['el'+i]).normalize(),n=J['el'+i].clone().sub(J['sh'+i]).normalize().addScaledVector(fw,-.7);n.addScaledVector(f,-n.dot(f)).normalize();const X=f.clone().multiplyScalar(.866).addScaledVector(n,.5),Y=f.clone().multiplyScalar(-.5).addScaledVector(n,.866),Z=V().crossVectors(X,Y);J.hand[i].makeBasis(X,Y,Z).setPosition(J['wr'+i].clone().addScaledVector(f,.104));
   const t=g('to'+i).clone().sub(J['an'+i]).normalize(),u=J['kn'+i].clone().sub(J['an'+i]);u.addScaledVector(t,-u.dot(t)).normalize();const a=.38,x2=t.clone().multiplyScalar(Math.cos(a)).addScaledVector(u,Math.sin(a)),y2=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(t,-Math.sin(a));J.foot[i].makeBasis(x2,y2,V().crossVectors(x2,y2)).setPosition(J['an'+i])}
  rider.skin(J);
  const b=i=>this.p[this.b0+i].x,X=b(0).clone().sub(b(1)).normalize(),Z=b(3).clone().sub(b(2));const Y=V().crossVectors(Z,X).normalize();Z.crossVectors(X,Y);const o=b(0).clone().add(b(1)).multiplyScalar(.5).addScaledVector(Y,-.365).addScaledVector(X,-.01);bm.root.matrix.makeBasis(X,Y,Z).setPosition(o);bm.root.matrixWorldNeedsUpdate=true}
}
