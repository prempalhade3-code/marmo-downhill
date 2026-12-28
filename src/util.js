// Maths + noise shared by every system
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export function rng(seed){let s=seed>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const P=new Uint8Array(512);{const r=rng(1977),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=r()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)P[i]=p[i&255]}
const f5=t=>t*t*t*(t*(t*6-15)+10);
const g2=(h,x,y)=>{switch(h&7){case 0:return x+y;case 1:return x-y;case 2:return -x+y;case 3:return -x-y;case 4:return 1.414*x;case 5:return -1.414*x;case 6:return 1.414*y;default:return -1.414*y}};
export function noise2(x,y){const X=Math.floor(x),Y=Math.floor(y);x-=X;y-=Y;const a=X&255,b=Y&255,u=f5(x),v=f5(y),A=P[a]+b,B=P[a+1]+b;
 return lerp(lerp(g2(P[A],x,y),g2(P[B],x-1,y),u),lerp(g2(P[A+1],x,y-1),g2(P[B+1],x-1,y-1),u),v)*.9}
const g3=(h,x,y,z)=>{h&=15;const u=h<8?x:y,v=h<4?y:h===12||h===14?x:z;return((h&1)?-u:u)+((h&2)?-v:v)};
export function noise3(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;const a=X&255,b=Y&255,c=Z&255,u=f5(x),v=f5(y),w=f5(z);
 const A=P[a]+b,AA=P[A&511]+c,AB=P[(A+1)&511]+c,B=P[a+1]+b,BA=P[B&511]+c,BB=P[(B+1)&511]+c,q=i=>P[i&511];
 return lerp(lerp(lerp(g3(q(AA),x,y,z),g3(q(BA),x-1,y,z),u),lerp(g3(q(AB),x,y-1,z),g3(q(BB),x-1,y-1,z),u),v),
  lerp(lerp(g3(q(AA+1),x,y,z-1),g3(q(BA+1),x-1,y,z-1),u),lerp(g3(q(AB+1),x,y-1,z-1),g3(q(BB+1),x-1,y-1,z-1),u),v),w)}
export function fbm2(x,y,o=5){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*noise2(x,y);const t=x*1.62-y*1.18+7.3;y=x*1.18+y*1.62+3.1;x=t;a*=.5}return s}
export function ridge2(x,y,o=5){let a=.5,s=0,p=1;for(let i=0;i<o;i++){let n=1-Math.abs(noise2(x,y))*1.7;n=n<0?0:n*n;s+=a*n*p;p=clamp(n*1.4);const t=x*1.6-y*1.2+5.7;y=x*1.2+y*1.6+1.9;x=t;a*=.5}return s}
export function fbm3(x,y,z,o=4){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*noise3(x,y,z);x=x*2.03+1.7;y=y*2.03+9.2;z=z*2.03+4.4;a*=.5}return s}

// how many of a list sorted by falling range are still in range at distance d
export const prefix=(f,d)=>{let a=0,b=f.length;while(a<b){const m=a+b>>1;if(f[m]>d)a=m+1;else b=m}return a};
