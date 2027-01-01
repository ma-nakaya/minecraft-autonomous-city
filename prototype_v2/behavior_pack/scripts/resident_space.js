import {bodyClear,clearLine,fixtureExit,horizontal} from './navigation.js';
// Visual width and collision width are both considered; maintain a margin between
// two 0.65-block residents so they cannot share the same actor footprint.
export const RESIDENT_GAP=.82;
const sameLevel=(a,b)=>Math.abs(a.y-b.y)<1.55;
function crowded(a,b,gap=RESIDENT_GAP){return sameLevel(a,b)&&horizontal(a,b)<gap}
export function crowdFree(pos,others,gap=RESIDENT_GAP){return others.every(q=>!crowded(pos,q,gap))}
export function movingClear(from,to,others,gap=RESIDENT_GAP){
 for(const q of others){if(!sameLevel(to,q))continue;const old=horizontal(from,q),next=horizontal(to,q);
  if(next<gap&&!(old<gap&&next>old+.01))return false;
 }
 return true
}
export function residentRecoveryPoint(dim,from,others,{allow=()=>true,reserved=[]}={}){
 const fx=Math.floor(from.x),fz=Math.floor(from.z),y=Math.floor(from.y+.06),clear=bodyClear(dim,from);
 // Adjacent cell centers only; no displacement across a new obstruction or floor.
 const candidates=[[1,0],[-1,0],[0,1],[0,-1],[0,0]].map(([x,z])=>({x:fx+x+.5,y,z:fz+z+.5}))
  .filter(p=>horizontal(from,p)>.12&&horizontal(from,p)<=1.25&&allow(p)&&bodyClear(dim,p)&&crowdFree(p,[...others,...reserved]))
  .filter(p=>clear?clearLine(dim,from,p):fixtureExit(dim,from,p,allow))
  .sort((a,b)=>horizontal(from,a)-horizontal(from,b));
 for(const to of candidates){
  const n=Math.max(4,Math.ceil(horizontal(from,to)*8));let ok=true,prev=from;
  for(let i=1;i<=n;i++){const t=i/n,p={x:from.x+(to.x-from.x)*t,y:from.y,z:from.z+(to.z-from.z)*t};
   if(!allow(p)||!movingClear(prev,p,others,.76)){ok=false;break}prev=p;
  }
  if(ok)return to;
 }
 return null;
}
export function residentAhead(from,waypoint,n=.52){
 const d=horizontal(from,waypoint);if(d<.08)return {...from};const t=Math.min(n,d)/d;
 return {x:from.x+(waypoint.x-from.x)*t,y:from.y,z:from.z+(waypoint.z-from.z)*t};
}
