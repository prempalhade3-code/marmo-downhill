// One wind for everything: leaves, rider, dust, spray and sound all read the same moving air.
import {clamp,smooth,noise2} from './util.js';
import {R,DS,SEGS} from './route.js';
import {T,hAt} from './terrain.js';
export const Env={x:0,z:0,speed:0,gust:0,exp:.5,canopy:0,ang:.9};
const cv=(x,z)=>T.canopy?T.canopy[clamp(Math.round((z+T.S/2)/2),0,T.n-1)*T.n+clamp(Math.round((x+T.S/2)/2),0,T.n-1)]:0;
export const canopyAt=cv;
// direction wanders over minutes, strength over seconds; ridges and viaducts catch it, deep forest shelters
export function wind(t,x,y,z,s,out=Env){const c=cv(x,z),air=smooth(3,22,y-hAt(x,z)),kind=s==null?'land':SEGS[R.seg[clamp(Math.round(s/DS),0,R.N-1)]].kind;
 const e=clamp((1-.80*c)*(.62+.38*smooth(40,380,y))+.45*air*(kind==='land'?.4:1),.10,1.35);
 const a=.9+.55*Math.sin(t*.021)+.38*Math.sin(t*.067+1.3)+.16*noise2(t*.3,8),g=smooth(.10,.62,noise2(t*.17+x*.004,3.1)+.12);
 const v=(2.6+1.3*Math.sin(t*.043+.6))*(.30+.70*e)+g*7.4*e;out.canopy=c;out.exp=e;out.gust=g*e;out.speed=v;out.ang=a;out.x=Math.cos(a)*v;out.z=Math.sin(a)*v;return out}
