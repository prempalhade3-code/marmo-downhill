import {hAt} from './terrain.js';
// dev only: helpers for screenshots
window.dev=()=>{const M=window.M=MARMO;M.manual=true;M.setQ(1);document.querySelectorAll('.v,#mute').forEach(e=>e.style.display='none');
window.at0=(s,n=4)=>{M.ride();M.b.reset(s);M.noSwoop();for(let i=0;i<n;i++)M.frame(1/60,{pedal:0,brake:1,steer:0,tuck:0,hop:false},i>n-2)};
window.pp=(s,l,u)=>{const i=Math.min(M.R.N-1,s*2|0),h=M.R.h[i];return[M.R.x[i]-Math.sin(h)*l,M.R.y[i]+u,M.R.z[i]+Math.cos(h)*l]};
window.sd=(s,l,up,s2,l2,up2,f=60)=>{at0(s);M.at(pp(s,l,up),pp(s2,l2,up2),f)};return'ok'};
window.near=(type,k=0,d=2.6,up=1.2)=>{const a=[];for(const[n,l]of M.veg.buckets)if(n.split('|')[0]===type)a.push(...l);const t=a[(k*7919)%a.length];if(!t)return'none';let bs=0,bd=1e9;for(let i=0;i<M.R.N;i++){const e=(M.R.x[i]-t[0])**2+(M.R.z[i]-t[2])**2+(M.R.y[i]-t[1])**2;if(e<bd){bd=e;bs=i}}at0(Math.max(3,bs/2-6));const dx=M.R.x[bs]-t[0],dz=M.R.z[bs]-t[2],q=Math.hypot(dx,dz)||1;const X=t[0]+dx/q*d,Z=t[2]+dz/q*d;M.at([X,Math.max(t[1]+up,hAt(X,Z)+up*.8),Z],[t[0],t[1]+.15,t[2]],58);return a.length+' s='+bs/2};
