// The opening shot: one unbroken drone flight from high over the ranges, down the valley, along the bridge and in behind the rider.
import * as THREE from 'three';
import {clamp,lerp,smooth} from './util.js';
import {pointAt} from './route.js';
const V3=THREE.Vector3;
export const FILM=36;
// t, camera, target. The last key is replaced by the live riding camera.
const K=()=>{const p=pointAt(2,0),o=(a,b,c)=>[p[0]+a,p[1]+b,p[2]+c];return[
 [0,[-1050,1240,-2350],[-120,640,260]],
 [7,[-900,1090,-1760],[-110,500,160]],
 [14,[-690,880,-1130],[-110,385,80]],
 [20,[-470,690,-600],[-90,330,30]],
 [25.5,[-400,570,-215],[-110,350,20]],
 [30,o(-125,46,-55),o(75,-34,-6)],
 [33.4,o(-44,13,-9),o(40,-5,0)],
 [FILM,null,null]]};
let P=null;const c=[0,0,0,0];
const her=(a,b,m0,m1,h,u)=>{const u2=u*u,u3=u2*u;return a*(2*u3-3*u2+1)+m0*h*(u3-2*u2+u)+b*(3*u2-2*u3)+m1*h*(u3-u2)};
// chase = {p,l}: where the riding camera sits right now
export function film(t,chase,pos,look){P=P||K();const n=P.length;t=clamp(t,0,FILM);let i=0;while(i<n-2&&t>P[i+1][0])i++;
 const g=(k,w,a)=>P[k][w]?P[k][w][a]:(w===1?chase.p:chase.l).getComponent(a),tan=(k,w,a)=>k===0?(g(1,w,a)-g(0,w,a))/(P[1][0]-P[0][0]):k===n-1?0:(g(k+1,w,a)-g(k-1,w,a))/(P[k+1][0]-P[k-1][0]);
 const h=P[i+1][0]-P[i][0],u=(t-P[i][0])/h;for(let a=0;a<3;a++){pos.setComponent(a,her(g(i,1,a),g(i+1,1,a),tan(i,1,a),tan(i+1,1,a),h,u));look.setComponent(a,her(g(i,2,a),g(i+1,2,a),tan(i,2,a),tan(i+1,2,a),h,u))}
 return lerp(46,58,smooth(24,FILM,t))}
// trees that would stand in the lens on the way down
export const inFilm=(x,y,z,pad=6)=>{const e=pointAt(2,0),a=[e[0]-44,e[1]+13,e[2]-9],b=[e[0]-4,e[1]+3,e[2]];const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],t=clamp(((x-a[0])*d[0]+(z-a[2])*d[2])/(d[0]*d[0]+d[2]*d[2]));return Math.hypot(x-a[0]-d[0]*t,z-a[2]-d[2]*t)<pad&&y>a[1]+d[1]*t-4}

// ---- the Start sequence: leaves the drifting title view without a cut, sweeps over the ranges and the bridge,
// then comes down behind the rider and stops exactly where the riding camera begins.
export const INTRO=7,READY=.7;
let D=null;
export function begin(pos,look,vp,vl){const k=K();D={p0:pos.toArray(),l0:look.toArray(),vp:vp.toArray(),vl:vl.toArray(),t:[0,2.6,4.6,5.8,INTRO],k:[null,k[3],k[5],k[6],null]}}
export function sweep(t,chase,fov0,pos,look){const T=D.t,n=T.length;t=clamp(t,0,INTRO);let i=0;while(i<n-2&&t>T[i+1])i++;
 const g=(j,w,a)=>j===0?(w===1?D.p0:D.l0)[a]:j===n-1?(w===1?chase.p:chase.l).getComponent(a):D.k[j][w][a];
 // tangents weighted by the time on each side, so speed falls smoothly all the way down
 const tan=(j,w,a)=>{if(j===0)return(w===1?D.vp:D.vl)[a];if(j===n-1)return 0;const h0=T[j]-T[j-1],h1=T[j+1]-T[j],s0=(g(j,w,a)-g(j-1,w,a))/h0,s1=(g(j+1,w,a)-g(j,w,a))/h1;return s0*s1<=0?0:(h0+h1)*3/((2*h1+h0)/s0+(h1+2*h0)/s1)};
 const h=T[i+1]-T[i],u=(t-T[i])/h;for(let a=0;a<3;a++){pos.setComponent(a,her(g(i,1,a),g(i+1,1,a),tan(i,1,a),tan(i+1,1,a),h,u));look.setComponent(a,her(g(i,2,a),g(i+1,2,a),tan(i,2,a),tan(i+1,2,a),h,u))}
 return lerp(fov0,58,smooth(2.2,INTRO,t))}
