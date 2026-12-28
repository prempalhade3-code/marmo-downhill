// Compact heightfield (1.4 km) sculpted around the route. Same grid is rendered and collided with.
import {clamp,lerp,smooth,fbm2,ridge2,noise2,noise3,fbm3} from './util.js';
import {R,DS,SEGS,at} from './route.js';
export const T={S:1440,n:721,cell:2,lake:{x:0,z:0,r:60},pillars:[],peaks:[]};
export function layout(){
 const seg=n=>SEGS.find(s=>s.name===n),i=s=>Math.min(R.N-1,Math.round(s/DS));
 const centre=(s,r)=>{const j=i(s),h=R.h[j];return[R.x[j]-Math.sin(h)*r,R.z[j]+Math.cos(h)*r]};
 const w=seg('The great wrap'),nd=seg('The needle'),lk=seg('Lake arc');
 const a=centre(w.s0+w.len*.35,85),p=centre(nd.s0+nd.len*.5,-31),l=centre(lk.s0+lk.len*.55,-66);
 T.lake={x:l[0],z:l[1],r:54};{const j=i(R.L-38),h=R.h[j];T.lake2={x:R.x[j]+Math.sin(h)*62+Math.cos(h)*18,z:R.z[j]-Math.cos(h)*62+Math.sin(h)*18}}
 T.needle={x:p[0],z:p[1],r:26.6,y1:R.y[i(nd.s0)]+46,y0:-10,seed:3,route:true};
 const X=p[0],Z=p[1],pk=(dx,dz,h,r,seed,k=1.25)=>({x:X+dx,z:Z+dz,h,r,seed,k});
 T.peaks=[{x:a[0],z:a[1],h:R.top+92,r:215,k:1.25,seed:1},pk(-10,-215,330,135,2),pk(560,-150,470,190,3),pk(480,360,400,190,4),pk(-420,-30,500,190,5),pk(130,-520,430,190,6),pk(-330,470,380,180,7),pk(520,-520,360,160,8)];
 const pl=(dx,dz,r,y1,seed)=>({x:X+dx,z:Z+dz,r,y1,y0:-10,seed});
 T.pillars=[T.needle,pl(-125,-75,17,335,4),pl(-175,-20,13,280,5),pl(-150,40,20,372,6),pl(330,-110,16,215,8),pl(365,-60,12,160,9),pl(60,-330,18,300,10),pl(270,-260,15,235,11)];
 for(const p of T.pillars)if(!p.route){p.y1*=.80;let D=1e9;for(let i=0;i<R.N;i+=2)D=Math.min(D,Math.hypot(R.x[i]-p.x,R.z[i]-p.z)-R.hw[i]);p.fl=clamp((D-7)/(p.r*1.32)-1,.15,1.5)}
}
function natural(x,z){
 const wx=x+fbm2(x*.004+9,z*.004,3)*90,wz=z+fbm2(x*.004,z*.004+31,3)*90;
 let h=14+fbm2(x*.006,z*.006,4)*42;
 const rd=ridge2(wx*.0052,wz*.0052,5),er=fbm2(x*.02,z*.02,4);
 for(const p of T.peaks){const ax=(wx-p.x),az=(wz-p.z),an=Math.atan2(az,ax),d=Math.hypot(wx-p.x,wz-p.z)*(1+.16*noise2(Math.cos(an)*1.7+p.seed*7,Math.sin(an)*1.7))/p.r;if(d>2.2)continue;
  const f=Math.pow(1/(1+Math.pow(d*1.15,2.6)),p.k)-.07; if(f<=0)continue;
  const H=p.h*f*(1+.5*(rd-.52)*smooth(.05,.5,d)); h=Math.max(h,H)+Math.min(h,H)*.12*(1-f)}
 h+=er*15*smooth(20,120,h);
 // terraced cliff bands
 const b=26+8*noise2(x*.01,z*.01),q=h/b,fr=q-Math.floor(q),c=smooth(60,160,h)*.55*smooth(-.15,.35,noise2(x*.006+40,z*.006));h=lerp(h,(Math.floor(q)+smooth(.25,.85,fr))*b,c);
 const ld=Math.min(Math.hypot(x-T.lake.x,z-T.lake.z),Math.hypot(x-T.lake2.x,z-T.lake2.z)*1.05)+fbm2(x*.02,z*.02,3)*22;h=lerp(-7,h,smooth(T.lake.r*.75,T.lake.r*2.1,ld));
 return h}
const G=16;let near;
function buildNear(){near=new Map();for(let i=0;i<R.N;i+=4){const k=Math.floor(R.x[i]/G)*4096+Math.floor(R.z[i]/G);(near.get(k)||near.set(k,[]).get(k)).push(i)}}
const landKind=i=>SEGS[R.seg[i]].kind==='land';
export let lastD=99,lastY=0;
export function height(x,z){
 let h=natural(x,z);lastD=99;let sw=0,sy=0,dm=1e9,cap=1e9,bw=0,by=0,bd=1e9;const cx=Math.floor(x/G),cz=Math.floor(z/G);
 for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){const L=near.get((cx+a)*4096+cz+b);if(!L)continue;for(const i of L){const dx=R.x[i]-x,dz=R.z[i]-z,d2=dx*dx+dz*dz;if(d2>4000)continue;const d=Math.sqrt(d2),e=Math.max(0,d-R.hw[i]);
   if(e<lastD){lastD=e;lastY=R.y[i]}
   if(e<2.2)cap=Math.min(cap,R.y[i]-.85);
   if(landKind(i)){const w=1/(e*e*e*e+1);sw+=w;sy+=w*R.y[i];if(e<dm)dm=e}else if(e<bd)bd=e}}
 if(sw>0){const y=sy/sw-.85,n=fbm2(x*.05,z*.05,4);
  const over=h>y,near1=dm-1.6;
  // flank: slope away from the stairs; steep rock cut above, falling hillside below
  const flank=over?Math.min(h,y+Math.max(0,near1)*(1.25+.9*n)+smooth(1,6,near1)*(3+n*7)):Math.max(h,y-Math.max(0,near1)*(.72+.5*n)-smooth(1.5,8,near1)*(2.5+n*5));
  h=lerp(flank,h,smooth(24,56,dm))}
 return Math.min(h,cap)}
export async function buildTerrain(tick){
 buildNear();const n=T.n,H=T.H=new Float32Array(n*n),o=-T.S/2;const D=T.D=new Float32Array(n*n),Y=T.Y=new Float32Array(n*n);
 for(let j=0;j<n;j++){for(let i=0;i<n;i++){H[j*n+i]=height(o+i*T.cell,o+j*T.cell);D[j*n+i]=lastD;Y[j*n+i]=lastY}if(j%24===0)await tick(j/n)}
 for(let k=0;k<2;k++){const S=H.slice();for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const q=j*n+i,w=.8*smooth(2.4,5,D[q]);if(w>0)H[q]=lerp(S[q],(S[q-1]+S[q+1]+S[q-n]+S[q+n])*.17+(S[q-n-1]+S[q-n+1]+S[q+n-1]+S[q+n+1])*.08,w)}}
 plan();sculpt();bakeLight()}
export const SUN=(()=>{const v=[.10,.64,-.76],l=Math.hypot(...v);return v.map(a=>a/l)})();
// Shadow-height map: anything below sh[x,z] is in the shade of a mountain. Plus wide-radius ambient occlusion.
function bakeLight(){const n=T.n,H=new Float32Array(T.H),o=-T.S/2,c=T.cell;
 for(const p of T.pillars){const r=p.r*.95;for(let j=Math.floor((p.z-r-o)/c);j<=(p.z+r-o)/c;j++)for(let i=Math.floor((p.x-r-o)/c);i<=(p.x+r-o)/c;i++)if(i>=0&&j>=0&&i<n&&j<n&&Math.hypot(o+i*c-p.x,o+j*c-p.z)<r)H[j*n+i]=Math.max(H[j*n+i],p.y1-6)}
 const sh=T.sh=new Float32Array(n*n),m=Math.max(Math.abs(SUN[0]),Math.abs(SUN[2])),dx=SUN[0]/m,dz=SUN[2]/m,drop=SUN[1]/m*c;
 const xMajor=Math.abs(dx)===1;for(let q=0;q<n;q++)for(let w=0;w<n;w++){let i,j;if(xMajor){i=dx>0?n-1-q:q;j=w}else{j=dz>0?n-1-q:q;i=w}
  const a=i+dx,b=j+dz;let v=-50;if(a>=0&&b>=0&&a<=n-1&&b<=n-1){if(xMajor){const f=Math.floor(b),t=b-f,g=Math.min(n-1,f+1);v=lerp(Math.max(H[f*n+a],sh[f*n+a]),Math.max(H[g*n+a],sh[g*n+a]),t)}else{const f=Math.floor(a),t=a-f,g=Math.min(n-1,f+1);v=lerp(Math.max(H[b*n+f],sh[b*n+f]),Math.max(H[b*n+g],sh[b*n+g]),t)}v-=drop}sh[j*n+i]=v}
 const blur=(src,r)=>{const t=new Float32Array(n*n),d=new Float32Array(n*n);for(let j=0;j<n;j++){let s=0;for(let i=-r;i<=r;i++)s+=src[j*n+clamp(i,0,n-1)];for(let i=0;i<n;i++){t[j*n+i]=s/(2*r+1);s+=src[j*n+Math.min(n-1,i+r+1)]-src[j*n+Math.max(0,i-r)]}}
  for(let i=0;i<n;i++){let s=0;for(let j=-r;j<=r;j++)s+=t[clamp(j,0,n-1)*n+i];for(let j=0;j<n;j++){d[j*n+i]=s/(2*r+1);s+=t[Math.min(n-1,j+r+1)*n+i]-t[Math.max(0,j-r)*n+i]}}return d};
 const b1=blur(T.H,5),b2=blur(T.H,28),ao=T.ao=new Float32Array(n*n);for(let i=0;i<n*n;i++)ao[i]=clamp(1-Math.max(0,b1[i]-T.H[i])*.045-Math.max(0,b2[i]-T.H[i])*.0065,.28,1)}
export function hAt(x,z){const o=T.S/2,n=T.n;let u=clamp((x+o)/T.cell,0,n-1.001),v=clamp((z+o)/T.cell,0,n-1.001);const i=u|0,j=v|0;u-=i;v-=j;const H=T.H,a=H[j*n+i],b=H[j*n+i+1],c=H[(j+1)*n+i],d=H[(j+1)*n+i+1];
 return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
const samp=(A,x,z)=>{const o=T.S/2,n=T.n;return A[clamp(Math.round((z+o)/T.cell),0,n-1)*n+clamp(Math.round((x+o)/T.cell),0,n-1)]};
export const dAt=(x,z)=>samp(T.D,x,z),yAt=(x,z)=>samp(T.Y,x,z),shAt=(x,z)=>samp(T.sh,x,z);
export const grad=(x,z,e=1.5)=>[(hAt(x+e,z)-hAt(x-e,z))/(2*e),(hAt(x,z+e)-hAt(x,z-e))/(2*e)];
export function pillarR(p,a,y){ // radius of a rock needle at angle a, height y
 const c=Math.cos(a),s=Math.sin(a),sd=p.seed*13.7,t=clamp((y-p.y0)/(p.y1-p.y0));
 let r=p.r+fbm3(c*1.6+sd,y*.03,s*1.6,4)*p.r*.34;r-=Math.pow(Math.abs(noise3(c*3.1+sd,y*.012,s*3.1)),.6)*p.r*.16;
 r+=(noise2(y*.16+sd,c*.8)*.8+noise2(y*.5,s+sd)*.35);r*=1+(p.route?.35:p.fl||1.1)*Math.pow(1-t,p.route?3:1.7);r*=1-.92*Math.pow(smooth(.9,1.02,t),1.6)-.14*smooth(.5,.95,t)*(p.route?0:1);
 return r}
export const inPillar=(x,y,z)=>{for(const p of T.pillars){const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<p.r*(p.route?1.8:3.4)&&y<p.y1){const r=pillarW(p,Math.atan2(dz,dx),y);if(d<r)return{p,d,r,nx:dx/(d||1),nz:dz/(d||1)}}}return null};
export function pillarW(p,a,y){let r=pillarR(p,a,y);if(p.route){const j0=p._lv||(p._lv=levels(p));for(const L of j0){const q=L(a);if(q===null)continue;const dy=y-q;if(dy>-1.5&&dy<9)r=lerp(r,Math.min(r,26.9),Math.min(1,smooth(9,5,dy)));if(dy<=-1.5&&dy>-6)r=lerp(r,Math.max(r,27.2),smooth(-6,-2.5,dy))}}return r}
function levels(p){const s=SEGS.find(s=>s.kind==='pillar'),i0=Math.round(s.s0/DS),i1=Math.round(s.s1/DS),turn=[];let last=null,acc=0,cur=[];const out=[];
 for(let i=i0;i<i1;i++){const a=Math.atan2(R.z[i]-p.z,R.x[i]-p.x);cur.push([a,R.y[i]]);if(last!==null){let d=a-last;if(d>Math.PI)d-=6.283185;if(d<-Math.PI)d+=6.283185;acc+=Math.abs(d);if(acc>6.2){out.push(cur);cur=[];acc=0}}last=a}out.push(cur);
 return out.map(c=>{const t=new Float32Array(360).fill(NaN);for(const[a,y]of c)t[((a*57.29578+720)%360)|0]=y;for(let k=0;k<2;k++)for(let i=0;i<360;i++)if(isNaN(t[i])&&!isNaN(t[(i+359)%360]))if(!isNaN(t[(i+1)%360])||!isNaN(t[(i+2)%360]))t[i]=t[(i+359)%360];return a=>{const v=t[((a*57.29578+720)%360)|0];return isNaN(v)?null:v}})}

// Where mountain water reaches the stairs: uphill bank on one side, a drop on the other, well spread out.
T.cross=[];
function plan(){const c=[];for(let s=60;s<R.L-70;s+=4){const j=Math.round(s/DS);if(!landKind(j)||R.sl[j]<.1)continue;const h=R.h[j],w=R.hw[j],p=l=>hAt(R.x[j]-Math.sin(h)*l,R.z[j]+Math.cos(h)*l)-R.y[j];
  for(const sd of[-1,1]){const up=Math.min(p(sd*(w+7)),9)+Math.min(p(sd*(w+16)),16)*.6,dn=Math.max(p(-sd*(w+8)),-9);if(up<5||dn>-1.2)continue;c.push([up-dn*.8,s,sd])}}
 c.sort((a,b)=>b[0]-a[0]);const n=[];for(const[q,s,sd]of c){if(n.length>=7)break;if(n.every(o=>Math.abs(o.s-s)>120))n.push({s,side:sd})}
 n.sort((a,b)=>a.s-b.s);n.forEach((o,i)=>{o.len=i%3===1?34:13+i%2*4;o.e0=i%3===1?.62:.04;o.w=.75+.25*(i%3);const fix=(s,l)=>{for(let k=-5;k<=5;k++){const i=clamp(Math.round(s/DS)+k,0,R.N-1),A=l<0?R.railL:R.railR;if(A[i]===2)A[i]=1}};fix(o.s,o.side);fix(o.s+o.len,-o.side)});n.forEach(o=>{o.hw=at(R.hw,o.s+o.len*.5);o.wm=1.35});
 const H=n.find(o=>Math.abs(o.s-1616)<30)||n[n.length-3];if(H){H.wm=3.0;H.len=30;H.e0=.30;H.hw=at(R.hw,H.s+15);T.hero=H;for(let s=H.s-4.5;s<H.s+7;s+=DS)(H.side<0?R.railL:R.railR)[Math.round(s/DS)]=0;for(let s=H.s+H.len-6;s<H.s+H.len+5;s+=DS)(H.side<0?R.railR:R.railL)[Math.round(s/DS)]=0}T.cross=n}
// the great cascade needs a cliff to come down: three rock shelves above the crossing, a plunge below it
export const TIER=[[3.2,.15],[8.5,.5],[10.2,9.5],[14.5,10.2],[16.6,23.5],[21,24.4],[23.6,35],[60,40]];
export const tierY=b=>{for(let i=1;i<TIER.length;i++)if(b<TIER[i][0]){const a=TIER[i-1],c=TIER[i];return lerp(a[1],c[1],smooth(a[0],c[0],b))}return 40};
// the fall that faces the finish: a two-step cliff under the viaduct
const FT=[[-6,-6],[.5,-2.2],[3.6,13],[8.2,14.1],[11.4,41.6],[18,42.6],[27,46]],finY=b=>{for(let i=1;i<FT.length;i++)if(b<FT[i][0]){const a=FT[i-1],c=FT[i];return lerp(a[1],c[1],smooth(a[0],c[0],b))}return 46};
export function placeFinale(){const j=Math.round((R.L-20)/DS),a=3.325,d=99;T.fin={x:R.x[j]+Math.cos(a)*d,z:R.z[j]+Math.sin(a)*d,a}}
function sculptFin(){const e=T.fin,n=T.n,o=-T.S/2,c=Math.cos(e.a),s=Math.sin(e.a);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=o+i*T.cell-e.x,z=o+j*T.cell-e.z;if(x*x+z*z>2500)continue;const b=x*c+z*s,a=-x*s+z*c,q=j*n+i,nx=fbm2(x*.08+7,z*.08,4),g=Math.pow(Math.max(0,1-Math.abs(a)/12),.6),k=smooth(29,14,Math.abs(a+nx*8))*smooth(33,24,b)*smooth(-13,-5,b)*smooth(9,14,T.D[q]);if(k>0)T.H[q]=lerp(T.H[q],finY(b+nx*3*(1-g))+(1-g)*(1+nx*5)*smooth(1,8,b),k)}}
function sculpt(){placeFinale();sculptFin();const H=T.hero;if(!H)return;const s=H.s+1,h=at(R.h,s),X=at(R.x,s),Z=at(R.z,s),Y=at(R.y,s),w=at(R.hw,s),n=T.n,o=-T.S/2;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=o+i*T.cell-X,z=o+j*T.cell-Z;if(x*x+z*z>7000)continue;const a=x*Math.cos(h)+z*Math.sin(h),b=(-x*Math.sin(h)+z*Math.cos(h))*H.side-w,q=j*n+i;if(b>2.4){const nx=fbm2(x*.09+3,z*.09,4),k=smooth(27,13,Math.abs(a+nx*7))*smooth(62,40,b)*(T.Y[q]>Y+15?smooth(1.5,9,T.D[q]):1),g=Math.pow(Math.max(0,1-Math.abs(a)/7),.7);T.H[q]=lerp(T.H[q],Y+tierY(b+nx*2.2*(1-g))+(1-g)*(1.2+nx*4)*smooth(3,9,b),k)}}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=o+i*T.cell,z=o+j*T.cell;const s2=H.s+H.len,h2=at(R.h,s2),X2=x-at(R.x,s2),Z2=z-at(R.z,s2);if(X2*X2+Z2*Z2>1600)continue;const a=X2*Math.cos(h2)+Z2*Math.sin(h2),b=-(-X2*Math.sin(h2)+Z2*Math.cos(h2))*H.side-at(R.hw,s2),q=j*n+i;if(b>.8)T.H[q]-=smooth(11,3,Math.abs(a))*smooth(.8,5,b)*smooth(30,16,b)*11}}
export const wetAt=s=>{let w=0;for(const c of T.cross)w=Math.max(w,smooth(c.s-6,c.s,s)*smooth(c.s+c.len+16,c.s+c.len,s));return w};
