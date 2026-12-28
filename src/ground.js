// What lies on the stone and what it does to a tyre: fallen rock, gravel, mud, wood and running water.
// The physics and the scenery read the same list, so everything that can be seen can be felt.
import {clamp,lerp,smooth,rng,noise2} from './util.js';
import {R,DS,RISER,at,pointAt,treadY,stepIndex,SEGS} from './route.js';
import {T,hAt} from './terrain.js';
export const GR={solid:[],bump:[],zones:[],falls:[],B:new Map()};
export const GATES=()=>[27,SEGS.find(x=>x.name==='High viaduct').s0+4,SEGS.find(x=>x.name==='The plunge').s0+14,SEGS.find(x=>x.name==='Lake terrace').s0-3];
export const heroS=()=>T.hero?T.hero.s:-999;
const clearOf=(s,m=9)=>GATES().every(g=>Math.abs(g-s)>m);
// same curve the water shader draws: x = depth of running water, y = damp stone round it
export function flow(s,l){let X=0,Y=0;for(const c of T.cross){const L=c.len,t=(s-c.s)/L;if(t<-.6||t>2.2)continue;const sd=c.side,w=c.hw,lc=sd*(w+.3)*(1-2*smooth(c.e0,1,t)*1.02)+(Math.sin(s*.83)*.34+Math.sin(s*2.1+1)*.16)*smooth(0,.2,t)*smooth(1,.8,t),wd=(.62+.24*Math.sin(s*.61+c.s)+.13*Math.sin(s*1.9))*c.wm,d=Math.abs(l-lc)/wd,i=smooth(-.03,.02,t)*(1-smooth(.99,1.04,t));X=Math.max(X,(1-smooth(.72,1,d))*i);Y=Math.max(Y,(1-smooth(.9,3.4,d))*smooth(-.25,.02,t)*(1-smooth(.95,1.5,t)))}return[X,Y]}
const add=(o,list)=>{list.push(o);const a=Math.min(o.s0,o.s1)-o.r-.2,b=Math.max(o.s0,o.s1)+o.r+.2;for(let k=Math.floor(a/2);k<=Math.floor(b/2);k++)(GR.B.get(k)||GR.B.set(k,[]).get(k)).push(o);return o};
const dot=(s,l,r,h,solid,x={})=>add({s0:s,l0:l,s1:s,l1:l,r,h,solid,...x},solid?GR.solid:GR.bump);
export const capD=(o,s,l)=>{const a=o.s1-o.s0,b=o.l1-o.l0,q=a*a+b*b,t=q?clamp(((s-o.s0)*a+(l-o.l0)*b)/q):0;return{ds:s-o.s0-a*t,dl:l-o.l0-b*t}};
const NONE=[];export const things=s=>GR.B.get(Math.floor(s/2))||NONE;
// 0..1 amounts under a wheel
export function surface(s,l,o){o.gravel=o.mud=0;const f=flow(s,l);o.water=f[0];o.wet=f[1];for(const z of GR.zones){const a=(s-z.s)/z.a;if(a>1||a<-1)continue;const b=(l-z.l)/z.b,d=Math.sqrt(a*a+b*b)+.22*noise2(s*.9+z.s,l*.9);if(d<1){const v=smooth(1,.72,d);if(z.k==='mud')o.mud=Math.max(o.mud,v);else o.gravel=Math.max(o.gravel,v)}}return o}
export function buildGround(){const r=rng(5150),kind=s=>SEGS[R.seg[Math.min(R.N-1,Math.round(s/DS))]].kind,H=T.hero;
 const nearWater=s=>T.cross.some(c=>s>c.s-5&&s<c.s+c.len+5);
 // --- rockfalls, below banks steep enough to have dropped them
 const c=[];for(let s=64;s<R.L-90;s+=5){if(kind(s)==='via'||!clearOf(s,13)||nearWater(s))continue;const w=at(R.hw,s);for(const sd of[-1,1]){const p=pointAt(s,sd*(w+7)),q=pointAt(s,sd*(w+14)),up=kind(s)==='pillar'?(sd<0?9:0):Math.max(0,hAt(p[0],p[2])-p[1])+.6*Math.max(0,hAt(q[0],q[2])-p[1]);if(up>4.5)c.push([up*(.7+r()*.6),s,sd])}}
 c.sort((a,b)=>b[0]-a[0]);for(const[,s,sd]of c){if(GR.falls.length>=13)break;if(GR.falls.some(f=>Math.abs(f.s-s)<105))continue;GR.falls.push({s,sd})}GR.falls.sort((a,b)=>a.s-b.s);
 for(const f of GR.falls){const w=at(R.hw,f.s),sd=f.sd,big=1+(r()<.55);for(let i=0;i<big;i++){const R0=i?.36+r()*.16:.50+r()*.30;dot(f.s+(i?2.6+r()*2.5:0),sd*(w-R0-(i?.9+r()*1.1:.35+r()*1.0)),R0,R0*1.25,1,{rock:1})}
  for(let i=0;i<5;i++){const R0=.13+r()*.15;dot(f.s-3+r()*9,sd*(w-.35-r()*r()*w*.85),R0,R0*1.2,1,{rock:1})}
  for(let i=0;i<34;i++){const R0=.030+r()*r()*.062;dot(f.s-5+r()*12,sd*(w-.2-Math.pow(r(),1.3)*w*1.35),R0,R0*.95,0,{rock:1})}
  GR.zones.push({k:'gravel',s:f.s+.8,l:sd*(w-2.0),a:6.2,b:3.1})}
 // loose stones that have simply rolled to the edge, the odd one further in
 for(let s=36;s<R.L-60;s+=3.4+r()*5){if(!clearOf(s,4))continue;const w=at(R.hw,s),sd=r()<.5?-1:1,e=r()<.8?.18+r()*.35:.5+r()*w*.9,R0=e<.55?.07+r()*.15:.035+r()*.045;dot(s,sd*(w-e),R0,R0*1.1,R0>.115?1:0,{rock:1});if(r()<.5)dot(s+.3+r(),sd*(w-e-.2*r()),.03+r()*.05,.05,0,{rock:1})}
 // --- wood: heavy limbs from the side, thin ones right across
 let last=60,n=0;for(let s=74;s<R.L-100&&n<11;s+=7){if(s-last<150||kind(s)!=='land'||!clearOf(s,12)||nearWater(s)||GR.falls.some(f=>Math.abs(f.s-s)<16)||r()>.55)continue;last=s;n++;const w=at(R.hw,s),sd=r()<.5?-1:1,L=w*(.62+r()*.30),k=(r()-.5)*.9,R0=.12+r()*.09;add({s0:s,l0:sd*(w+.5),s1:s+k*L*.6,l1:sd*(w-L),r:R0,h:R0*1.9,solid:1,wood:1,sd},GR.solid);
  for(let i=0;i<2;i++){const S=s+2+r()*7,l=(r()-.5)*w*1.2,q=(r()-.5)*2.2;add({s0:S,l0:l,s1:S+q*.6,l1:l+(r()<.5?-1:1)*(1+r()*1.6),r:.028+r()*.02,h:.045,solid:0,stick:1},GR.bump)}}
 // --- mud washed down where the bank meets the stone
 last=0;n=0;for(let s=90;s<R.L-80&&n<13;s+=9){if(s-last<120||kind(s)!=='land'||nearWater(s)||!clearOf(s,10)||GR.falls.some(f=>Math.abs(f.s-s)<14)||r()>.5)continue;const w=at(R.hw,s),sd=r()<.5?-1:1;last=s;n++;GR.zones.push({k:'mud',s,l:sd*(w-1.3-r()*.8),a:3.6+r()*3.4,b:1.7+r()*.9})}
 // stones the stream has not managed to move
 if(H)for(let i=0;i<9;i++){const t=.05+.9*r(),s=H.s+t*H.len,lc=H.side*(H.hw+.3)*(1-2*smooth(H.e0,1,t)*1.02),l=clamp(lc+(r()<.5?-1:1)*(H.wm*.62*(.55+r()*.4)),-H.hw+.3,H.hw-.3),R0=.12+r()*.22;if(Math.abs(l)<1.1&&R0>.2)continue;dot(s,l,R0,R0*1.2,1,{rock:1,wet:1})}
 return GR}
// Openings in the forest: wedges kept clear of anything that would stand in front of a view worth having.
export const SIGHT=[];
// ground: a tree on a hillside that already rises above the sight line hides nothing, so the hill keeps its forest
export const viewBlocked=(x,z,top,pad=2.5,ground=-1e9)=>{for(const v of SIGHT){const dx=x-v.x,dz=z-v.z,a=dx*v.cx+dz*v.cz;if(a<-pad||a>v.len+pad)continue;const b=Math.abs(-dx*v.cz+dz*v.cx);if(b>v.w0+Math.max(0,a)*v.tan+pad)continue;const d=Math.max(1,Math.hypot(dx,dz));if(top-v.y>d*v.el&&!(v.el>-.3&&d>7&&ground-v.y>d*v.el-6))return true}return false};
const wedge=(p,q,w0,w1,el)=>{const dx=q[0]-p[0],dz=q[1]-p[2],L=Math.hypot(dx,dz);SIGHT.push({x:p[0],y:p[1]+1.6,z:p[2],cx:dx/L,cz:dz/L,len:L,w0,tan:(w1-w0)/L,el})};
export const VIEWS=[];
export function buildViews(){const kind=s=>SEGS[R.seg[Math.min(R.N-1,Math.round(s/DS))]].kind;
 {const f=T.fin,c=Math.cos(f.a),z=Math.sin(f.a);for(const s of[R.L-48,R.L-36,R.L-22,R.L-9]){const p=pointAt(s,0);wedge([p[0]-c*11,p[1],p[2]-z*11],[f.x+c*13,f.z+z*13],5,13,-.6)}}
 const H=T.hero;if(H){const sd=H.side,w=H.hw,f=pointAt(H.s+1,sd*(w+15)),g=pointAt(H.s+1,sd*(w+4));for(let s=H.s-52;s<H.s+16;s+=6){const p=pointAt(s,sd*w*.4);wedge(p,[f[0],f[2]],3.5,9,-.6);wedge(p,[g[0],g[2]],2,7,-.6)}
  const e=pointAt(H.s+H.len,-sd*(at(R.hw,H.s+H.len)+6));wedge(pointAt(H.s+H.len-16,0),[e[0],e[2]],3,7,-.8)}
 const c=[];for(let s=40;s<R.L-70;s+=8){if(kind(s)!=='land')continue;const p=pointAt(s,0),h=p[3];for(let a=-36;a<=36;a+=6){const A=h+a/57.3,cx=Math.cos(A),cz=Math.sin(A);let e=-9;for(let d=16;d<700;d+=10){const X=p[0]+cx*d,Z=p[2]+cz*d;if(Math.abs(X)>712||Math.abs(Z)>712)break;e=Math.max(e,(hAt(X,Z)-p[1]-2)/d)}if(e<.17)c.push([e+Math.abs(a)*.0022+(Math.abs(a)<7?.03:0),s,A,e])}}
 c.sort((a,b)=>a[0]-b[0]);for(const[,s,A,e]of c){if(VIEWS.length>=15)break;if(VIEWS.some(v=>Math.abs(v.s-s)<52))continue;VIEWS.push({s,A,e});for(const d of[-12,-4,4,12]){const p=pointAt(clamp(s+d,1,R.L-1),0);SIGHT.push({x:p[0],y:p[1]+2,z:p[2],cx:Math.cos(A),cz:Math.sin(A),len:240,w0:4,tan:.14,el:Math.max(-.02,Math.min(e,.1))})}}
 return VIEWS}
