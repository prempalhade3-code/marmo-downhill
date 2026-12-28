// The staircase: a centreline integrated from curvature + slope, quantised into real steps.
import {clamp,lerp,smooth} from './util.js';
export const DS=.5, RISER=.13, WR=.365;
// len, curvature radius (+right / -left / 0 straight), slope, half width, support kind, rails [left,right]  (0 open,1 balustrade,2 parapet,3 rock)
export const SEGS=[
 {name:'Summit terrace',len:26,r:0,slope:0,hw:6,kind:'land',rail:[1,1]},
 {name:'First flight',len:46,r:0,slope:.2,hw:5,kind:'land',rail:[2,2]},
 {name:'The great wrap',len:500,r:62,r2:128,slope:.23,hw:5,kind:'land',rail:[4,3]},
 {name:'High viaduct',len:125,r:0,slope:.13,hw:4.6,kind:'via',rail:[1,1]},
 {name:'The needle',len:404,r:-31,slope:.245,hw:4.6,kind:'pillar',rail:[3,4]},
 {name:'The plunge',len:125,r:0,slope:.4,hw:5.6,kind:'via',rail:[2,2]},
 {name:'Zigzag',len:60,r:0,slope:.25,hw:5,kind:'land',rail:[2,0]},
 {len:44,r:14,slope:.13,hw:5.6,kind:'land',rail:[1,2]},
 {len:62,r:0,slope:.26,hw:5,kind:'land',rail:[0,2]},
 {len:44,r:-14,slope:.13,hw:5.6,kind:'land',rail:[2,1]},
 {len:62,r:0,slope:.26,hw:5,kind:'land',rail:[2,0]},
 {len:44,r:14,slope:.13,hw:5.6,kind:'land',rail:[1,2]},
 {name:'Forest curves',len:70,r:0,slope:.25,hw:4.8,kind:'land',rail:[0,0]},
 {len:85,r:-62,slope:.25,hw:4.8,kind:'land',rail:[0,2]},
 {len:95,r:58,slope:.23,hw:4.8,kind:'land',rail:[2,0]},
 {name:'Lake arc',len:215,r:-66,slope:.19,hw:5.2,kind:'land',rail:[1,4]},
 {len:60,r:0,slope:.1,hw:5.4,kind:'land',rail:[1,1]},
 {name:'Lake terrace',len:58,r:0,slope:0,hw:7,kind:'land',rail:[1,1]},
];
function box(a,n){const N=a.length,o=new Float32Array(N);let s=0;const P=i=>a[clamp(i,0,N-1)];for(let i=-n;i<=n;i++)s+=P(i);for(let i=0;i<N;i++){o[i]=s/(2*n+1);s+=P(i+n+1)-P(i-n)}return o}
export const R={},REST=[];
export function buildRoute(){
 const L=SEGS.reduce((a,s)=>a+s.len,0),N=Math.floor(L/DS)+1;
 let k=new Float32Array(N),sl=new Float32Array(N),hw=new Float32Array(N);const seg=new Uint8Array(N),railL=new Uint8Array(N),railR=new Uint8Array(N);
 let s0=0;SEGS.forEach((g,gi)=>{g.s0=s0;g.s1=s0+g.len;for(let i=Math.ceil(s0/DS);i<N&&i*DS<=g.s1;i++){const t=(i*DS-s0)/g.len;seg[i]=gi;
   const r=g.r2?lerp(g.r,g.r2,t):g.r;k[i]=r?1/r:0;sl[i]=g.slope;hw[i]=g.hw;
   const pat=v=>v===4?((i*DS-s0)%84<50?1:0):v;railL[i]=pat(g.rail[0]);railR[i]=pat(g.rail[1])}s0=g.s1});
 k=box(k,9);k=box(k,7);sl=box(sl,17);sl=box(sl,12);hw=box(hw,12);
 // An old path wanders. A sideways drift is laid over each stretch and fades out at both ends, so every
 // section still finishes where it always did and the overall layout is untouched.
 {const add=new Float32Array(N);SEGS.forEach((g,gi)=>{if(g.kind==='pillar'||g.slope===0||g.len<58)return;const long=g.len>180,A=g.kind==='via'?2.7:long?2.5:g.len<66?1.7:2.6,lam=g.kind==='via'?82:long?92:g.len<66?62:78,ph=gi*1.7,i0=Math.ceil(g.s0/DS),i1=Math.min(N-1,Math.floor(g.s1/DS));
   const o=i=>{const t=clamp((i*DS-g.s0)/g.len),u=(i*DS-g.s0),e=Math.min(.34,34/g.len),q=x=>x*x*x*(x*(x*6-15)+10),w=q(clamp(t/e))*q(clamp((1-t)/e));return A*w*(Math.sin(u/lam*6.2832+ph)+.42*Math.sin(u/lam*6.2832*1.73+ph*2.3))};
   for(let i=i0;i<=i1;i++)add[i]+=(o(i+1)-2*o(i)+o(i-1))/(DS*DS)});const ad=box(box(add,6),6);for(let i=0;i<N;i++)k[i]+=ad[i]}
 // resting places, and flights laid by hand to whatever pitch the ground offered
 for(const[n,t,w]of[['The great wrap',.17,1.9],['The great wrap',.52,2.3],['The great wrap',.84,1.8],['Forest curves',.55,1.5],['Lake arc',.38,2.1]]){const g=SEGS.find(q=>q.name===n),c=g.s0+g.len*t;REST.push(c);for(let i=0;i<N;i++){const d=(i*DS-c)/8.5,e=Math.exp(-d*d*d*d);hw[i]+=w*Math.exp(-d*d);sl[i]*=1-.72*e}}
 for(let i=0;i<N;i++){const s=i*DS,g=SEGS[seg[i]];if(g.slope>0)sl[i]*=1+.17*Math.sin(s/7.3)+.12*Math.sin(s/17.1+2)}
 for(let i=0;i<16/DS;i++)sl[i]=0;for(let i=N-1;i>N-44/DS;i--)sl[i]=0;
 const x=new Float32Array(N),y=new Float32Array(N),z=new Float32Array(N),h=new Float32Array(N);let H=0,X=0,Z=0,Y=0;
 for(let i=0;i<N;i++){x[i]=X;y[i]=Y;z[i]=Z;h[i]=H;const hm=H+k[i]*DS/2;X+=Math.cos(hm)*DS;Z+=Math.sin(hm)*DS;H+=k[i]*DS;Y-=sl[i]*DS}
 const y0=3-y[N-1];let mx=0,mz=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<N;i++){y[i]+=y0;x0=Math.min(x0,x[i]);x1=Math.max(x1,x[i]);z0=Math.min(z0,z[i]);z1=Math.max(z1,z[i])}
 mx=(x0+x1)/2;mz=(z0+z1)/2;for(let i=0;i<N;i++){x[i]-=mx;z[i]-=mz}
 const edges=[],top=y[0];let n=1;for(let i=1;i<N;i++)while(y[i]<=top-n*RISER+1e-5){const a=y[i-1],b=y[i],t=a>b?(a-(top-n*RISER))/(a-b):1;edges.push((i-1+clamp(t))*DS);n++}
 // edges[k] : at this station the tread drops from top-k*R to top-(k+1)*R
 Object.assign(R,{N,L:(N-1)*DS,x,y,z,h,k,sl,hw,seg,railL,railR,top,edges:Float32Array.from(edges),bounds:[x0-mx,x1-mx,z0-mz,z1-mz]});
 const E=new Uint16Array(N+1);let e=0;for(let i=0;i<=N;i++){while(e<edges.length&&edges[e]<i*DS)e++;E[i]=e}R.E=E;
 R.grid=new Map();for(let i=0;i<N;i+=3){const c=key(x[i],z[i]);(R.grid.get(c)||R.grid.set(c,[]).get(c)).push(i)}
 return R}
const C=14,key=(x,z)=>(Math.floor(x/C)+500)*2048+Math.floor(z/C)+500;
export const at=(a,s)=>{const f=clamp(s/DS,0,R.N-1.001),i=f|0;return a[i]+(a[i+1]-a[i])*(f-i)};
export const stepIndex=s=>{s=clamp(s,0,R.L);let e=R.E[(s/DS)|0];while(e<R.edges.length&&R.edges[e]<s)e++;return e}; // steps already descended
export const treadY=s=>R.top-stepIndex(s)*RISER;
// Refine a projection near a known station. Returns {s,l,h,k,hw}
export function project(x,z,s,out){for(let n=0;n<4;n++){const h=at(R.h,s),c=Math.cos(h),q=Math.sin(h),dx=x-at(R.x,s),dz=z-at(R.z,s),l=-dx*q+dz*c,k=at(R.k,s);const d=(dx*c+dz*q)/Math.max(.3,1-k*l);s=clamp(s+clamp(d,-6,6),0,R.L);out.l=l;out.h=h;if(Math.abs(d)<.002)break}
 const h=at(R.h,s),c=Math.cos(h),q=Math.sin(h),dx=x-at(R.x,s),dz=z-at(R.z,s);out.s=s;out.h=h;out.l=-dx*q+dz*c;out.f=dx*c+dz*q;out.k=at(R.k,s);out.hw=at(R.hw,s);return out}
const tmp={};
export function query(x,z,y,out=tmp){const cx=Math.floor(x/C),cz=Math.floor(z/C);let best=1e9,bi=-1;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const L=R.grid.get((cx+a+500)*2048+cz+b+500);if(!L)continue;for(const i of L){const dx=R.x[i]-x,dz=R.z[i]-z,dy=R.y[i]-y,d=dx*dx+dz*dz+dy*dy*.6+(dy>3?400:0);if(d<best){best=d;bi=i}}}
 if(bi<0)return null;return project(x,z,bi*DS,out)}
export const pointAt=(s,l=0)=>{const h=at(R.h,s);return[at(R.x,s)-Math.sin(h)*l,at(R.y,s),at(R.z,s)+Math.cos(h)*l,h]};
