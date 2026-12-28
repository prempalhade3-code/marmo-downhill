// Bicycle dynamics: sprung chassis + two unsprung wheels that roll over the true tread/nosing geometry.
import {clamp,lerp,smooth,damp} from './util.js';
import {R,WR,RISER,project,query,at,treadY,stepIndex,pointAt,SEGS} from './route.js';
import {T,hAt,grad,inPillar} from './terrain.js';
import {things,capD,surface} from './ground.js';
import {wind} from './env.js';
const G=9.81,M=88,MW=4.5,AF=.64,AR=.62,I=17,KT=62000,CT=260,TRAVEL=.21,H=1/480;
const KF=8200,KR=9000,CF=640,CR=700,L0=.075; // L0: body datum rests this far above axle line at sag
const pj={},pj2={},noise3g=(x,z)=>{const a=Math.sin(x*31.7+Math.sin(z*17.3)*2)*Math.sin(z*29.1+x*7.7);return a*a};
// Height of the wheel centre resting on whatever is beneath it
export function wheelSurface(x,z,s,yRef,hx,hz,out){
 out.deck=false;out.hit=null;out.y=hAt(x,z)+WR;out.gx=out.gz=0;out.p=null;
 const p=s==null?query(x,z,yRef-WR,pj):project(x,z,s,pj);
 if(p&&Math.abs(p.f||0)<1.5){out.p=p;const top=treadY(p.s);if(Math.abs(p.l)<=p.hw&&top<yRef+.5){
  const f=Math.max(.3,Math.abs(hx*Math.cos(p.h)+hz*Math.sin(p.h)))*(1);let y=top+WR,n=stepIndex(p.s);
  for(let q=1;q<=3&&n-q>=0;q++){const d=(p.s-R.edges[n-q])/f;if(d>=WR)break;y=Math.max(y,R.top-(n-q)*RISER+Math.sqrt(WR*WR-d*d))}
  for(const o of things(p.s))if(!o.solid){const c=capD(o,p.s,p.l),d=Math.hypot(c.ds,c.dl),r=o.r+.09;if(d<r){const u=d/r;y+=o.h*(1-u*u);out.hit=o}}
  if(y>out.y-.05){out.y=y;out.deck=true;const sl=at(R.sl,p.s);out.gx=-sl*Math.cos(p.h);out.gz=-sl*Math.sin(p.h);out.step=n}}}
 if(!out.deck){const g=grad(x,z);out.gx=g[0];out.gz=g[1]}
 return out}
export class Bike{
 constructor(){this.f={};this.r={};this.ev=[];this.sf={gravel:0,mud:0,water:0,wet:0};this.w={x:0,z:0,speed:0,gust:0};this.T0=0;this.reset()}
 reset(s=5){const[x,y,z,h]=pointAt(s);Object.assign(this,{s,x,z,vx:0,vz:0,y:y+WR+L0,vy:0,yaw:h,yawRate:0,pitch:-Math.atan(at(R.sl,s)),pr:0,roll:0,rr:0,steer:0,steerVis:0,throttle:0,brake:0,crouch:0,crank:0,cadence:0,wobble:0,wob:0,t:0,air:0,load:1,alat:0,speed:0,top:0,crashed:false,why:'',skid:0,off:0,impact:0,acc:0,tuck:0,rough:0,dist:0,done:false,acL:0,shake:0,tl:0,wSide:0,wHead:0,grip:1,clean:0});for(const k in this.sf)this.sf[k]=0;
  for(const w of[this.f,this.r])Object.assign(w,{y:y+WR,vy:0,spin:0,om:0,c:L0,N:M*G/2,Nl:M*G/2,step:0,on:true,s,deck:true});this.ev.length=0}
 emit(t,v){this.ev.push([t,v])}
 crash(why){if(!this.crashed){this.crashed=true;this.why=why;this.emit('crash',Math.min(1,this.speed/25+.3))}}
 step(dt,inp){this.acc+=Math.min(dt,.05);while(this.acc>=H){this.acc-=H;if(!this.crashed)this.sub(H,inp)}}
 sub(h,inp){this.t+=h;
  // rider intent is filtered like muscles, not switches
  this.throttle=damp(this.throttle,inp.pedal,5,h);this.brake=damp(this.brake,inp.brake,inp.brake>this.brake?6:14,h);this.tuck=damp(this.tuck,inp.tuck,4,h);
  this.steer=damp(this.steer,inp.steer,Math.abs(inp.steer)<Math.abs(this.steer)?10:6.5,h);
  const cx=Math.cos(this.yaw),cz=Math.sin(this.yaw),rx=-cz,rz=cx,cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);
  const v=this.vx*cx+this.vz*cz,vs=this.vx*rx+this.vz*rz,sm=Math.max(.5,Math.abs(v));
  // hop: load the suspension, then release
  if(inp.hop){this.crouch=Math.min(1,this.crouch+h*4)}else if(this.crouch>0){if(this.air<.12&&this.crouch>.2){this.vy+=1.2+1.5*this.crouch;this.emit('hop',this.crouch)}this.crouch=0}
  // --- wheels
  {const p=this.r.S?.p;if(p&&this.r.deck){const q=surface(p.s,p.l,this._q||(this._q={}));for(const k in this.sf)this.sf[k]=damp(this.sf[k],q[k],14,h)}else for(const k in this.sf)this.sf[k]=damp(this.sf[k],0,6,h)}
  if((this.wt=(this.wt||0)+h)>.03){this.wt=0;wind(this.T0+this.t,this.x,this.y,this.z,this.s,this.w)}
  const sf=this.sf;let N=0,contact=0,gx=0,gz=0,deckN=0,rough=0;
  for(const w of[this.f,this.r]){const front=w===this.f,a=front?AF:-AR,X=this.x+cx*a*cp,Z=this.z+cz*a*cp,S=w.S||(w.S={});
   wheelSurface(X,Z,w.s,w.y,cx,cz,S);
   if(S.deck&&sf.gravel>.05){const c=noise3g(X,Z);S.y+=c*.017*sf.gravel}
   if(S.hit&&S.hit!==w.hit)this.emit(S.hit.stick?'twig':'stone',clamp(S.hit.h*9)*smooth(1,9,sm));w.hit=S.hit;
   if(!S.p||Math.abs(S.p.f)>3||Math.abs(S.p.l)>S.p.hw+7||Math.abs(at(R.y,S.p.s)-(w.y-WR))>7){w.miss=(w.miss||0)+1;if(w.miss%24===1){const q=query(X,Z,w.y-WR,pj2);w.s=q?q.s:null}else w.s=null}else{w.s=S.p.s;w.miss=0}
   const att=this.y+a*sp-L0, c=w.y-(att-0)+L0, cd=w.vy-(this.vy+a*cp*this.pr);
   // spring (progressive), damper, bottom-out, top-out
   let F;const k=front?KF:KR;if(c>0){F=k*c*(1+1.5*c/TRAVEL);if(c>TRAVEL)F+=90000*(c-TRAVEL);F+=(cd>0?.8:1.15)*(front?CF:CR)*cd}else F=16000*c+300*cd;
   F=clamp(F,-900,16000);w.c=c;w.F=F;
   const pen=S.y-w.y;let Nn=0;if(pen>0){Nn=Math.max(0,KT*Math.min(pen,.16)-CT*w.vy);if(pen>.3){w.pen=pen}}else w.pen=0;
   if(Nn>0&&!w.on&&w.vy<-1.2)this.emit('land',clamp(-w.vy/9));
   if(S.deck&&S.step!==w.step){if(Nn>0||pen>-.03)this.emit('step',clamp(sm/28)*.8+.2);w.step=S.step}
   w.on=Nn>0;w.deck=S.deck;w.N=Nn;w.Nl=damp(w.Nl,Nn,16,h);
   w.vy+=((Nn-F)/MW-G)*h;w.vy=clamp(w.vy,-60,12);w.y+=w.vy*h;if(w.y<S.y-.12){w.y=S.y-.12;if(w.vy<0)w.vy=0}
   this.vy+=F/M*h;this.pr+=F*(front?AF:-AR)*cp/I*h;
   N+=w.Nl;gx+=S.gx*w.Nl;gz+=S.gz*w.Nl;if(Nn>0||pen>-.04)contact++;if(S.deck)deckN++;else if(pen>-.03)rough+=.5;
   // traction-coupled spin; in the air the wheel keeps its momentum
   const target=v/WR*(front?1-this.brake*this.skid*.6:1);w.om=damp(w.om,target,Nn>0?40:(this.brake>.3?6:.15),h);w.spin+=w.om*h}
  this.load=clamp(N/(M*G),0,2.4);gx/=N+1;gz/=N+1;this.air=contact?0:this.air+h;const g=contact?1:0,ld=Math.min(this.load,1.6);this.rough=damp(this.rough,rough,8,h);
  this.vy-=G*h;
  // --- longitudinal
  const P=1250*smooth(29,16,v),Fp=Math.min(290,P/Math.max(2.2,v))*this.throttle*g;
  const cda=lerp(.0031,.00135,this.tuck),wx=this.vx-this.w.x,wz=this.vz-this.w.z,wv0=Math.hypot(wx,wz),drag=cda*(wx*cx+wz*cz)*wv0,side=-.0052*(1-.35*this.tuck)*(wx*rx+wz*rz)*wv0*smooth(1.5,6,v)*(1-0);this.wSide=damp(this.wSide,side,4,h);this.wHead=damp(this.wHead,-(this.w.x*cx+this.w.z*cz),4,h);
  const mu=(rough?.75:1.22)*(1-.40*sf.water)*(1-.13*sf.wet*(1-sf.water))*(1-.30*sf.gravel)*(1-.40*sf.mud);this.grip=mu/1.22;const aB=this.brake*Math.min(8.2,mu*.8*G*ld)*g;
  let ax=Fp/M-drag-Math.sign(v)*(.16+rough*1.3+.004*sm+sf.water*(.35+.085*sm)+sf.mud*(.9+.05*sm)+sf.gravel*.45)*ld*g*(sm>.2?1:v/.2)-Math.sign(v)*Math.min(aB,Math.abs(v)/h);
  this.vx-=gx*G*ld*g*h;this.vz-=gz*G*ld*g*h; // gradient force carried by the measured tyre load
  // --- steering: curvature command, eased by speed; tyres then try to deliver it
  const p=this.r.S.p||this.f.S.p,onD=deckN>0&&p;let kn=0;
  if(onD){const dh=Math.atan2(Math.sin(this.yaw-p.h),Math.cos(this.yaw-p.h));this.dh=dh;const free=1-Math.min(1,Math.abs(this.steer));
    kn=p.k/Math.max(.5,1-p.k*p.l)*.62; // the rider reads the bend; the player supplies the rest
    kn-=clamp(dh,-.4,.4)*.045*free*smooth(1,6,v)}
  const kMax=Math.min(.24,1.18*G*(.42+.58*this.grip)/(sm*sm+1));let kap=clamp(this.steer*kMax+kn,-kMax*1.12,kMax*1.12);
  kap+=clamp(this.wSide,-1.1,1.1)*.85/(sm*sm+14)*g; // a cross-wind walks the bike off its line until the rider answers
  const wv=Math.sin(this.t*11.5)*.7+Math.sin(this.t*17.3+1)*.3;this.wob=wv*this.wobble;kap+=this.wob*.55*kMax*g;
  const wantYR=kap*v;this.yawRate=damp(this.yawRate,wantYR,g?9:.35,h);this.yaw+=this.yawRate*h;
  let al=-vs*22,lim=mu*G*ld*(1-.35*this.brake);this.skid=damp(this.skid,Math.abs(al)>lim?1:0,9,h);al=clamp(al,-lim,lim)*g;this.alat=damp(this.alat,al,14,h);
  this.vx+=(cx*ax+rx*al)*h;this.vz+=(cz*ax+rz*al)*h;this.acL=damp(this.acL,ax-(gx*cx+gz*cz)*G,8,h);
  // --- lean follows cornering load; roll has inertia
  const lean=g?Math.atan2(clamp(v*this.yawRate,-15,15),G)*.92-this.wSide*.075+this.wob*.32:this.roll*.995;
  if(g){this.rr+=((lean-this.roll)*95-this.rr*15)*h}else this.rr*=1-h*.5;this.roll+=this.rr*h;
  // --- pitch from braking/drive + airborne body english
  this.pr+=(-aB*.5*M*.62/I*.3+Fp*.12/I)*h;if(!contact&&this.air>.05){const tp=Math.atan2(this.vy,Math.max(3,sm))*.8+(inp.pedal-inp.brake)*.0;this.pr+=((clamp(tp,-.75,.4)-this.pitch)*16-this.pr*5)*h}else this.pr*=1-1.6*h;
  if(Math.abs(this.pitch)>1.25)return this.crash('Over the bars');
  this.pitch+=this.pr*h;this.x+=this.vx*h;this.z+=this.vz*h;this.y+=this.vy*h;
  this.steerVis=damp(this.steerVis,clamp(Math.atan(kap*1.26)*1.25+(sm<4?this.steer*.18:0)+this.wob*.07,-.7,.7),18,h);
  // --- landing energy
  const vn=this.vy-(gx*this.vx+gz*this.vz);if(contact&&this.wasAir>.16){const hit=-this.vyAir+ (gx*this.vx+gz*this.vz);this.impact=clamp(hit/10);this.emit('thud',this.impact);
    if(hit>10.5&&!(this.crouch>.5&&hit<13))return this.crash('Heavy landing');if(Math.abs(this.pitch-Math.atan(gx*cx+gz*cz))>1)return this.crash('Over the bars');this.wobble+=Math.max(0,hit-3.4)*.1;this.shake+=hit*.05}
  this.wasAir=contact?0:this.air;if(!contact)this.vyAir=this.vy;
  // --- stability budget
  const fast=smooth(27,42,sm)*(deckN?1:1.6)*(.18+.5*Math.abs(this.steer));this.wobble+=(fast*.7+this.skid*.55*smooth(5,14,sm)+rough*smooth(5,16,sm)*1.15+sf.gravel*.42*smooth(6,17,sm)+sf.mud*.30*smooth(7,16,sm)+sf.water*(.16+.35*this.brake)*smooth(8,19,sm)+clamp(Math.abs(this.wSide)-.45)*.22*smooth(8,16,sm))*h;
  this.wobble*=1-(1.25-.3*this.tuck)*h;if(this.wobble>1)return this.crash('Lost control');if(this.wobble<0)this.wobble=0;
  if(Math.abs(this.roll)>1.18)return this.crash('Washed out');
  this.collide(h,p,cx,cz,rx,rz);
  this.speed=Math.hypot(this.vx,this.vy*(contact?1:.6),this.vz);if(!contact)this.speed=Math.hypot(this.vx,this.vz);this.top=Math.max(this.top,this.speed);this.shake=damp(this.shake,0,7,h);
  if(p&&onD){this.s=p.s;this.l=p.l;this.off=0;if(p.s>R.L-34)this.done=true}else{this.off+=h;if(this.off>2.5&&this.speed<2&&!this.crashed)this.crash('Left the stairs')}
  if(this.off>.05){const ys=at(R.y,this.s);if(this.y<ys-9||(contact&&this.off>.35&&(Math.hypot(gx,gz)>1.05||sm>19)))this.crash(this.y<ys-9?'Over the edge':'Left the stairs');if(this.off>.35&&!contact){this.rr+=Math.sign(this.roll||.1)*2.2*h}}
  if(this.y<WR-.2)this.crash('Into the lake');
  // drivetrain: gears keep cadence human; freewheels when coasting
  const c=this.throttle>.08?clamp(4+v*.42,4.5,11.2)*Math.min(1,this.throttle*1.5):0;this.cadence=damp(this.cadence,c,c?6:7,h);if(this.throttle<.06&&this.cadence<2.5){ // settle level pedals
    const t=Math.round(this.crank/Math.PI)*Math.PI;this.crank=damp(this.crank,t,4,h)}else this.crank+=this.cadence*h}
 collide(h,p,cx,cz,rx,rz){
  const bounce=(nx,nz,dep,e,name)=>{const vn=this.vx*nx+this.vz*nz;this.x+=nx*dep;this.z+=nz*dep;if(vn<0){const hit=-vn,tv=Math.hypot(this.vx,this.vz);this.vx-=vn*(1+e)*nx;this.vz-=vn*(1+e)*nz;const f=1-Math.min(.25,hit*.02);this.vx*=f;this.vz*=f;
    if(hit>.6)this.emit('scrape',clamp(hit/7));if(hit>7.2||(hit>5&&tv>24))return this.crash(name);this.wobble+=hit*.052;const tx=-nz,tz=nx,sg=Math.sign(this.vx*tx+this.vz*tz)||1,ty=Math.atan2(tz*sg,tx*sg),d=Math.atan2(Math.sin(ty-this.yaw),Math.cos(ty-this.yaw));this.yaw+=d*Math.min(.6,hit*.11);this.yawRate*=.5}};
  if(p&&this.f.S.p){for(const w of[this.f,this.r]){const q=w.S.p;if(!q||w.s==null)continue;const deck=treadY(q.s),i=Math.min(R.N-1,Math.round(q.s*2)),rl=q.l<0?R.railL[i]:R.railR[i];const lim=q.hw-(rl===3?.75:.62),sg=Math.sign(q.l),ov=Math.abs(q.l)-lim;
     if(rl&&ov>0&&ov<.9&&w.y-WR<deck+(rl===3?4:.85)&&w.y>deck){const nx=Math.sin(q.h)*sg,nz=-Math.cos(q.h)*sg;bounce(nx,nz,Math.min(ov,.05),.25,rl===3?'Hit the rock':'Hit the balustrade');if(this.crashed)return}}}
  // fallen rock and timber stand on the stairs as solid bodies
  if(p)for(const w of[this.f,this.r]){const q=w.S.p;if(!q||!w.deck)continue;for(const o of things(q.s))if(o.solid){const c=capD(o,q.s,q.l),d=Math.hypot(c.ds,c.dl)||1e-4,lim=o.r+.06+(o.h>.42?.13:0);if(d<lim&&w.y-WR<treadY(q.s)+o.h*.8){const a=c.ds/d,b=c.dl/d,ch=Math.cos(q.h),sh=Math.sin(q.h);bounce(a*ch-b*sh,a*sh+b*ch,Math.min(.05,lim-d),.18,o.wood?'Hit a fallen limb':'Hit a rock');if(this.crashed)return}}}
  if(!this.f.deck){const x=this.x+cx*(AF+.3),z=this.z+cz*(AF+.3),rise=hAt(x,z)-(this.f.y-WR);if(rise>.5){const g=grad(x,z),L=Math.hypot(...g)||1;if(L>1)bounce(-g[0]/L,-g[1]/L,.03,.2,'Hit the rock')}}
  const q=inPillar(this.x,this.y+.4,this.z);if(q&&!(this.f.deck&&this.r.deck))bounce(q.nx,q.nz,Math.min(.1,q.r-q.d),.3,'Hit the rock')}
}
// Autopilot used for the title camera and for automated testing
export function autopilot(b,skill=1){const v=b.speed,q=b.r.S?.p,inp={pedal:0,brake:0,steer:0,tuck:0,hop:false};let vmax=60;const s=b.s;
 for(let d=0;d<130;d+=4){const k=Math.abs(at(R.k,s+d))+1e-4;const vc=Math.sqrt(.74*skill*9.81/k);vmax=Math.min(vmax,Math.sqrt(vc*vc+2*3.1*Math.max(0,d-6)))}
 if(s>R.L-90)vmax=Math.min(vmax,Math.sqrt(2*3*Math.max(0,R.L-38-s)+9));
 if(v>vmax)inp.brake=clamp((v-vmax)*.6);else inp.pedal=v<vmax-1&&v<24?1:0;if(v>18&&vmax-v>6)inp.tuck=1;
 if(b.sf.water+b.sf.mud+b.sf.gravel>.3)vmax=Math.min(vmax,15);{const g=[4,10,18].some(d=>{const u=surface(Math.min(R.L,s+d),q?q.l:0,{});return u.water+u.mud+u.gravel>.4});if(g)vmax=Math.min(vmax,17);if(v>vmax+.5){inp.pedal=0;inp.brake=Math.max(inp.brake,clamp((v-vmax)*.35))}}
 // pick a line past whatever has fallen on the stairs
 let tgt=0;if(q){const w=q.hw,ob=[];for(let k=Math.floor((s-1)/2);k<=Math.floor((s+Math.max(16,v*2.1))/2);k++)for(const o of things(k*2))if(o.solid&&o.r>.1&&!ob.includes(o))ob.push(o);let bc=1e9;for(let l=-w+1.15;l<=w-1.15;l+=.35){let c=Math.abs(l-b.tl)*.5+Math.abs(l)*.12;for(const o of ob){const ds=Math.min(o.s0,o.s1)-s;if(Math.max(o.s0,o.s1)<s-1.2)continue;const lo=Math.min(o.l0,o.l1)-o.r-.75,hi=Math.max(o.l0,o.l1)+o.r+.75;if(l>lo&&l<hi)c+=30+6*Math.min(l-lo,hi-l)}if(c<bc){bc=c;tgt=l}}b.tl+=clamp(tgt-b.tl,-.05,.05)*Math.max(1,v*.16)}
 if(q){const la=clamp(v*.45,3,14),k=at(R.k,s+la*.6),km=Math.min(.24,1.18*9.81/(v*v+1)),dh=Math.atan2(Math.sin(b.yaw-q.h),Math.cos(b.yaw-q.h));const tl=b.tl;const want=k-(dh+Math.atan((q.l-tl)/ (la*1.1)))*2/la;inp.steer=clamp((want-q.k*.62)/km,-1,1)}return inp}
