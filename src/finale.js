// Journey's end: a broad waterfall pours out from under the viaduct straight across the lake from the terrace.
import {lerp,smooth,rng,noise2} from './util.js';
import * as THREE from 'three';
import {T,hAt} from './terrain.js';
import {Torrent} from './cascade.js';
const V3=THREE.Vector3;
export function buildFinale(scene,put){const o=T.fin,c=Math.cos(o.a),s=Math.sin(o.a),r=rng(2125),tt=new Torrent();
 // a = across, b = into the hill from the shore, y = height above the lake
 const F=(a,b,y)=>[o.x+c*b-s*a,y,o.z+s*b+c*a];
 const curve=(K,n)=>new THREE.CatmullRomCurve3(K.map(k=>new V3(...k)),false,'centripetal').getPoints(n);
 const run=(K,a0,seed,k=1,n=90,M=12)=>tt.sheet(curve(K,n).map(q=>[...F(a0+noise2(q.x*.16,seed*9)*1.1,q.x-1,q.y),q.z*k,-s,c,-c,-s,q.x<3?1:0]),seed,M,.35);
 const main=[[25,45.6,3.4],[17,43.4,4.6],[12.3,42.3,5.6],[11.2,40.8,6],[10.4,36,6.4],[9.8,27,7.2],[9.2,17.5,8.4],[8.1,14.6,9],[5.6,14.1,9.4],[4.0,13.0,9.6],[3.0,8.5,10],[2.2,1.4,10.8],[.6,.32,11.5],[-3,.14,12.5],[-7,.05,13]];
 run(main,0,.31,1,150,16);run(main.slice(1,13).map(k=>[k[0]-.3,k[1]+.05,k[2]*.7]),.9,.77,1,110,10);
 for(let i=0;i<12;i++){const up=i%2,a=(i%4<2?1:-1)*((up?7:10.5)+r()*6),K=up?[[12.2,41.6,.3],[11,38,.4],[10,27,.6],[9,16,.9]]:[[7.5,14.2,.35],[4.2,12.6,.45],[3,7,.6],[2,.6,1]];run(K,a,1.3+i*.37,.8+r()*1.1,26,4)}
 const m=tt.mesh();m.frustumCulled=true;m.geometry.computeBoundingSphere();scene.add(m);
 for(let i=0;i<64;i++){const t=i%4,sd=r()<.5?-1:1,a=sd*((t===0?6:t===1?9:11)+r()*9),[b]=[[11.5+r()*4],[4+r()*4],[.5-r()*3],[14+r()*8]][t],p=F(a,b,0),k=.9+r()*2.1;put('rock'+(r()*3|0),p[0],hAt(p[0],p[2])-k*.1,p[2],k,r()*6.28,null,r()*.8)}
 for(let i=0;i<9;i++){const p=F((r()-.5)*15,-1.5-r()*3,0);put('rock'+(r()*3|0),p[0],-.25,p[2],.7+r()*.9,r()*6.28,null,r()*.8)}
 for(let i=0;i<110;i++){const t=i%3,a=(r()<.5?-1:1)*(9+r()*11),p=F(a,t===0?12+r()*8:t===1?4+r()*4:.5+r()*2,0),h=hAt(p[0],p[2]);if(h>-.2)put(r()<.55?'fern':r()<.6?'taro':'reed',p[0],h-.05,p[2],1+r()*1.4,r()*6.28,[.55+r()*.3,.85+r()*.3,.5])}
 const spl=[];for(let i=-4;i<=4;i++){spl.push([...F(i*2.3,1.4,.4),2.6,1.5],[...F(i*1.9,8.2,14.9),2.2,1.3])}
 return{spl,o,F,foot:new V3(...F(0,0,2)),falls:[{p:new V3(...F(0,1,2)),top:43,mid:new V3(...F(0,9,20)),big:0}]}}
