// The ride lasts one long afternoon: fresh morning light at the summit, gold in the lower forest, then sunset
// and a blue hour that only falls once the rider has stopped by the lake.
import {clamp,lerp,smooth,damp} from './util.js';
// progress, sun rgb, sun level, grade rgb, mist
const K=[[0,1,.86,.70,.92,1.0,.985,.965,1.3],[.12,1,.93,.84,1,.99,1,1,1.05],[.45,1,.97,.92,1.04,1,1,.99,.8],[.68,1,.90,.74,1.02,1.02,.99,.94,.95],[.86,1,.78,.50,.98,1.06,.965,.85,1.1],[1,1,.68,.38,.92,1.08,.94,.79,1.2]];
const D1=[1,.46,.22,.55,.98,.78,.72,.75],D2=[.42,.56,1,.20,.62,.74,1.0,.85];
export class Tod{constructor(){this.v=K[1].slice(1);this.w=0}
 update(p,done,dt,snap){let i=0;while(i<K.length-2&&p>K[i+1][0])i++;const a=K[i],b=K[i+1],f=smooth(a[0],b[0],p),e1=smooth(5,15,done),e2=smooth(14,30,done);for(let j=0;j<8;j++){let t=lerp(a[j+1],b[j+1],f);t=lerp(lerp(t,D1[j],e1),D2[j],e2);this.v[j]=snap?t:damp(this.v[j],t,1.2,dt)}this.dusk=smooth(4,16,done);this.w=smooth(6,28,done);return this}}
