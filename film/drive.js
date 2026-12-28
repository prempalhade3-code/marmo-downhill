// the stunt rider: the game's own autopilot plus pre-loaded jumps, whips in the air and braking slides into bends
import {autopilot} from '/src/physics.js';import {R,at} from '/src/route.js';
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)};
// J: [station of take-off, extra pop, whip yaw, whip lean, expected air time]; B: [from, to, slide angle, brake]
export class Drive{constructor(o){this.o=o;this.done=new Set();this.tr=null;this.y0=0;this.r0=0;this.ev=[];this.hot=0}
 step(b,h,t){const o=this.o,i=autopilot(b,typeof o.skill==='function'?o.skill(b.s):o.skill),s=b.s;this.slide=0;
  if(o.go!=null&&t<o.go){return{pedal:0,brake:1,steer:0,tuck:0,hop:false}}
  for(const j of o.J||[]){const lead=Math.max(4,b.speed*.36);if(s>j[0]-lead&&s<j[0]&&!this.done.has(j)){i.hop=true;i.brake*=.2}if(s>=j[0]&&!this.done.has(j)&&s<j[0]+6){this.done.add(j);b.vy+=j[1];this.tr={t,j};this.y0=this.r0=0;this.ev.push([t,'jump',j[4]])}}
  if(this.tr){const{t:t0,j}=this.tr,u=(t-t0)/j[4],e=ss(.06,.42,u)*(1-ss(.5,.86,u)),y=j[2]*e,r=j[3]*e;b.yaw+=y-this.y0;b.roll+=r-this.r0;this.y0=y;this.r0=r;if(u<.95&&b.air>.03){b.rr=0;b.yawRate*=1-4*h;if(u>.5)b.roll*=1-3*h}if(u>.6||b.air<.03){const p=b.r.S&&b.r.S.p;if(p&&b.air>.03){const d=Math.atan2(b.vz,b.vx),q=Math.atan2(Math.sin(d-b.yaw),Math.cos(d-b.yaw));b.yaw+=q*(1-Math.exp(-7*h))*ss(.6,.9,u)}}if(u>1.05)this.tr=null;i.steer*=.4;i.brake=0}
  for(const z of o.B||[])if(s>z[0]&&s<z[1]&&b.air<.03){const u=(s-z[0])/(z[1]-z[0]),k=Math.sin(Math.PI*cl(u))**.7,d=Math.atan2(b.vz,b.vx),w=d+z[2]*k,q=Math.atan2(Math.sin(w-b.yaw),Math.cos(w-b.yaw));b.yaw+=q*(1-Math.exp(-9*h));b.yawRate*=1-6*h;i.brake=Math.max(i.brake,z[3]*k);i.pedal=0;this.slide=k}
  if(o.lose&&s>o.lose){this.tl??=t;i.pedal=1;i.brake=0;i.steer=b.off<.02&&t-this.tl<.5?.8:0;i.tuck=0;i.hop=false}
  return i}}
export function sim(P,Rt,o,s0,v,T,l=0){const b=new P.Bike();b.reset(s0);const p=Rt.pointAt(s0,l);b.x=p[0];b.z=p[2];const sl=at(R.sl,s0);if(v){b.vx=Math.cos(b.yaw)*v;b.vz=Math.sin(b.yaw)*v;b.vy=-sl*v}const D=new Drive(o),log=[],jumps=[];let t=0,air=0,ml=0,mh=0,ta=0,nxt=0,wb=0;const H=1/240;
 while(t<T&&!b.crashed){const i=D.step(b,H,t);b.step(H,i);t+=H;for(const e of b.ev)if(e[0]==='thud'&&e[1]>.15)jumps.push(['land',+t.toFixed(2),Math.round(b.s),+e[1].toFixed(2),+air.toFixed(2),+mh.toFixed(2)]);b.ev.length=0;if(b.air>0){air=Math.max(b.air,.0);mh=Math.max(mh,b.y-at(R.y,b.s)-.4)}else mh=0;ml=Math.max(ml,Math.abs(b.l));wb=Math.max(wb,b.wobble);if(t>=nxt){nxt+=2;log.push([t.toFixed(0),Math.round(b.s),b.speed.toFixed(0),b.l.toFixed(1),b.wobble.toFixed(1)].join('/'))}}
 return{why:b.crashed?b.why:'ok',t:+t.toFixed(2),s:Math.round(b.s),ml:+ml.toFixed(1),wb:+wb.toFixed(2),jumps,log:log.join(' ')}}
