// Tiny SDF sculpting kit -> smooth mesh via surface nets.
import * as THREE from 'three';
const hyp=Math.hypot;
// primitives: {t, ...} evaluated at x,y,z
export const cone=(a,b,ra,rb,k=.02,o={})=>({t:0,a,b,ra,rb,k,...o});
export const ell=(c,r,k=.02,o={})=>({t:1,a:c,r,k,...o});
export const cap=(a,b,ra,rb,k=.008,o={})=>({t:2,a,b,ra,rb,k,...o}); // flat-ended
export const bx=(c,h,rd,k=.01,o={})=>({t:3,a:c,h,rd,k,...o});
function d1(p,x,y,z){if(p.sz){z/=p.sz}if(p.sx){x=p.a[0]+(x-p.a[0])/p.sx}
 if(p.t===1){const u=(x-p.a[0]),v=(y-p.a[1]),w=(z-p.a[2]),R=p.r,k0=hyp(u/R[0],v/R[1],w/R[2]),k1=hyp(u/(R[0]*R[0]),v/(R[1]*R[1]),w/(R[2]*R[2]));return k1<1e-9?-Math.min(...R):k0*(k0-1)/k1}
 if(p.t===3){const u=Math.abs(x-p.a[0])-p.h[0]+p.rd,v=Math.abs(y-p.a[1])-p.h[1]+p.rd,w=Math.abs(z-p.a[2])-p.h[2]+p.rd;return hyp(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(Math.max(u,v,w),0)-p.rd}
 const ax=p.b[0]-p.a[0],ay=p.b[1]-p.a[1],az=p.b[2]-p.a[2],px=x-p.a[0],py=y-p.a[1],pz=z-p.a[2],L2=ax*ax+ay*ay+az*az;let t=(px*ax+py*ay+pz*az)/L2;const tc=t<0?0:t>1?1:t;
 const r=p.ra+(p.rb-p.ra)*tc;if(p.t===0)return hyp(px-ax*tc,py-ay*tc,pz-az*tc)-r;
 const rad=hyp(px-ax*t,py-ay*t,pz-az*t)-r,ax2=(Math.abs(t-.5)-.5)*Math.sqrt(L2);return Math.min(Math.max(rad,ax2),0)+hyp(Math.max(rad,0),Math.max(ax2,0))-.002}
export function field(prims,post){return(x,y,z)=>{let d=9;for(const p of prims){let e=d1(p,x,y,z);if(p.m){const e2=d1(p,x,y,-z);if(e2<e)e=e2}
  if(p.sub){const k=p.k,h=Math.max(k-Math.abs(-e-d),0)/k;d=Math.max(d,-e)+h*h*k*.25}else{const k=p.k,h=Math.max(k-Math.abs(e-d),0)/k;d=Math.min(d,e)-h*h*k*.25}}return post?post(d,x,y,z):d}}
export function mesh(f,b0,b1,c){const nx=Math.ceil((b1[0]-b0[0])/c)+1,ny=Math.ceil((b1[1]-b0[1])/c)+1,nz=Math.ceil((b1[2]-b0[2])/c)+1,S=new Float32Array(nx*ny*nz).fill(1),B=6,id=(i,j,k)=>(k*ny+j)*nx+i;
 for(let K=0;K<nz;K+=B)for(let J=0;J<ny;J+=B)for(let I=0;I<nx;I+=B){const d=f(b0[0]+(I+B/2)*c,b0[1]+(J+B/2)*c,b0[2]+(K+B/2)*c),R=B*c*.95+.03;if(Math.abs(d)>R*1.5){const v=d>0?1:-1;for(let k=K;k<Math.min(nz,K+B);k++)for(let j=J;j<Math.min(ny,J+B);j++)for(let i=I;i<Math.min(nx,I+B);i++)S[id(i,j,k)]=v;continue}
  for(let k=K;k<Math.min(nz,K+B);k++)for(let j=J;j<Math.min(ny,J+B);j++)for(let i=I;i<Math.min(nx,I+B);i++)S[id(i,j,k)]=f(b0[0]+i*c,b0[1]+j*c,b0[2]+k*c)}
 const V=new Int32Array(nx*ny*nz).fill(-1),P=[],ix=[];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0,sx=0,sy=0,sz=0,n=0;const v=[];for(let q=0;q<8;q++){const s=S[id(i+(q&1),j+(q>>1&1),k+(q>>2))];v.push(s);if(s<0)m|=1<<q}if(m===0||m===255)continue;
  for(let q=0;q<8;q++)for(const a of[1,2,4])if(!(q&a)){const r=q|a;if((v[q]<0)!==(v[r]<0)){const t=v[q]/(v[q]-v[r]);sx+=(q&1)+(a===1?t:0);sy+=(q>>1&1)+(a===2?t:0);sz+=(q>>2)+(a===4?t:0);n++}}
  V[id(i,j,k)]=P.length/3;P.push(b0[0]+(i+sx/n)*c,b0[1]+(j+sy/n)*c,b0[2]+(k+sz/n)*c)}
 const Q=(a,b,d,e,fl)=>{if(a<0||b<0||d<0||e<0)return;fl?ix.push(a,b,d,a,d,e):ix.push(a,d,b,a,e,d)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=S[id(i,j,k)]<0;if(s!==S[id(i+1,j,k)]<0)Q(V[id(i,j-1,k-1)],V[id(i,j,k-1)],V[id(i,j,k)],V[id(i,j-1,k)],s);if(s!==S[id(i,j+1,k)]<0)Q(V[id(i-1,j,k-1)],V[id(i-1,j,k)],V[id(i,j,k)],V[id(i,j,k-1)],s);if(s!==S[id(i,j,k+1)]<0)Q(V[id(i-1,j-1,k)],V[id(i,j-1,k)],V[id(i,j,k)],V[id(i-1,j,k)],s)}
 const N=new Float32Array(P.length),h=c*.6;for(let q=0;q<P.length;q+=3){const x=P[q],y=P[q+1],z=P[q+2];let a=f(x+h,y,z)-f(x-h,y,z),b=f(x,y+h,z)-f(x,y-h,z),d=f(x,y,z+h)-f(x,y,z-h);const l=hyp(a,b,d)||1;N[q]=a/l;N[q+1]=b/l;N[q+2]=d/l;const e=f(x,y,z)*.9;P[q]-=N[q]*e;P[q+1]-=N[q+1]*e;P[q+2]-=N[q+2]*e}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setIndex(ix);return g}
