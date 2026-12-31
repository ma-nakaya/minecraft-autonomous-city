import {typeAt} from "./navigation.js";

// The northern cargo shelf is deliberately isolated from the cliff edge and the village.
// This creature's territory is not the resident route graph; its collision box is wider.
export const HABITAT=Object.freeze({minX:7.5,maxX:26.5,minZ:-26.5,maxZ:-24.5,y:71});
const AIR=new Set(["minecraft:air","minecraft:cave_air","minecraft:void_air"]);
const FLOOR=new Set(["lanternmap:ground","lanternmap:stone","lanternmap:path","lanternmap:beam","lanternmap:plaster","lanternmap:metal","lanternmap:moss"]);
const states=new Map();
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function inside(p){return finite(p)&&p.x>=HABITAT.minX-.01&&p.x<=HABITAT.maxX+.01&&p.z>=HABITAT.minZ-.01&&p.z<=HABITAT.maxZ+.01&&Math.abs(p.y-HABITAT.y)<.2}

// Test entire bounding footprint incl. corners, not just the entity center.
export function habitatClear(dim,p){
 if(!inside(p))return false;
 const tiles=new Set();
 for(const dx of [-.76,0,.76])for(const dz of [-.76,0,.76]){
  const q={x:Math.floor(p.x+dx),y:HABITAT.y,z:Math.floor(p.z+dz)},key=q.x+","+q.z;if(tiles.has(key))continue;tiles.add(key);
  if(!FLOOR.has(typeAt(dim,{...q,y:q.y-1}))||!AIR.has(typeAt(dim,q))||!AIR.has(typeAt(dim,{...q,y:q.y+1})))return false;
 }
 return true;
}
export function habitatLine(dim,a,b){
 if(!inside(a)||!inside(b))return false;
 const n=Math.max(1,Math.ceil(dist(a,b)/.25));
 for(let i=0;i<=n;i++){const t=i/n;if(!habitatClear(dim,{x:a.x+(b.x-a.x)*t,y:HABITAT.y,z:a.z+(b.z-a.z)*t}))return false}
 return true;
}
function visible(dim,a,b){
 if(Math.abs(a.y-b.y)>2.5)return false;
 const n=Math.max(1,Math.ceil(dist(a,b)*3));
 for(let i=1;i<n;i++){const t=i/n,p={x:a.x+(b.x-a.x)*t,y:a.y+1.4+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};if(!AIR.has(typeAt(dim,p)))return false}
 return true;
}
export function createCreatureState(tick=0){return {mode:"patrol",until:tick,goal:null,attackAt:-Infinity,look:null,stuckAt:tick,last:null}}
export function registerCreatureHit(entity,tick){
 if(entity?.typeId!=="lanternmap:kokuashi")return;
 const s=states.get(entity.id)||createCreatureState(tick);s.attackAt=tick;s.goal=null;s.until=tick;states.set(entity.id,s);
}
function candidates(dim,pos){
 const a=[];
 for(let x=HABITAT.minX;x<=HABITAT.maxX;x+=1)for(let z=HABITAT.minZ;z<=HABITAT.maxZ;z+=1){
  const p={x,y:HABITAT.y,z};if(dist(p,pos)>.8&&dist(p,pos)<8)a.push(p)
 }
 return a;
}
function minDistance(p,players){return players.length?Math.min(...players.map(q=>dist(p,q.pos))):Infinity}
function segmentDistance(a,b,p){
 const dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz;
 const t=den?clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/den,0,1):0;
 return dist({x:a.x+t*dx,z:a.z+t*dz},p);
}
function safeGoal(pos,goal,players,mode){
 return players.every(q=>segmentDistance(pos,goal,q.pos)>=(mode==="observe"?3.8:dist(pos,q.pos)-.2));
}
function chooseGoal(dim,pos,players,mode,random){
 const c=candidates(dim,pos);if(!c.length)return null;
 if(mode==="patrol"){const start=Math.min(c.length-1,Math.floor(clamp(random(),0,1)*c.length)); for(let n=0;n<Math.min(c.length,12);n++){const p=c[(start+n)%c.length];if(habitatLine(dim,pos,p))return p}return null;}
 const current=minDistance(pos,players);
 const ranked=c.map(p=>({p,d:minDistance(p,players)}));
 if(mode==="retreat"||mode==="warn"){
  ranked.sort((a,b)=>b.d-a.d);return ranked.filter(q=>q.d>current+.5&&safeGoal(pos,q.p,players,mode)).slice(0,8).find(q=>habitatLine(dim,pos,q.p))?.p||null;
 }
 // Approach only when a useful observation distance remains from every player.
 const safe=ranked.filter(q=>q.d>=3.8&&q.d<current-.5);
 safe.sort((a,b)=>Math.abs(a.d-5)-Math.abs(b.d-5));return safe.filter(q=>safeGoal(pos,q.p,players,mode)).slice(0,8).find(q=>habitatLine(dim,pos,q.p))?.p||null;
}
export function decideCreature(s,dim,pos,players,tick,random=Math.random){
 const seen=players.filter(q=>finite(q.pos)&&dist(pos,q.pos)<=12&&visible(dim,pos,q.pos))
  .sort((a,b)=>dist(pos,a.pos)-dist(pos,b.pos)||String(a.id).localeCompare(String(b.id)));
 const nearest=seen[0],d=nearest?dist(pos,nearest.pos):Infinity;
 // Close approach, repeated intrusion, or a recent hit triggers a display. Never attack.
 const hit=tick-s.attackAt<100;
 let mode;
 if(hit||d<2.4)mode="warn";
 else if(d<3.8||((s.mode==="warn"||s.mode==="retreat")&&d<5))mode="retreat";
 else if(d<=8.5)mode="observe";
 else if(d<=12)mode="watch";
 else mode="patrol";
 if(mode!==s.mode){s.mode=mode;s.goal=null;s.until=tick}
 s.look=nearest?.pos||null;
 if(s.last&&tick-s.stuckAt>=60){if(s.goal&&dist(s.last,pos)<.25){s.goal=null;s.until=tick} s.last={...pos};s.stuckAt=tick}
 if(!s.last){s.last={...pos};s.stuckAt=tick}
 if(s.goal&&(dist(pos,s.goal)<.45||(tick%20===0&&!habitatLine(dim,pos,s.goal)))){s.goal=null;s.until=mode==="patrol"?tick+20+Math.floor(random()*30):tick+8}
 if(s.goal&&seen.length&&mode!=="patrol"&&!safeGoal(pos,s.goal,seen,mode))s.goal=null;
 if(s.goal&&mode!=="patrol"&&mode!=="watch"&&tick>=s.until)s.goal=null;
 if(!s.goal&&tick>=s.until){
  if(mode!=="watch")s.goal=chooseGoal(dim,pos,seen,mode,random);
  s.until=tick+(mode==="patrol"?(s.goal?100:35):16)
 }
 if(mode==="watch")s.goal=null;
 return {mode,goal:s.goal,look:s.look,alert:mode==="warn"||mode==="retreat"};
}
function brake(e){const v=e.getVelocity();e.applyImpulse({x:-v.x,y:0,z:-v.z})}
function rotate(e,p){if(!p)return;const a=e.location;if(dist(a,p)<.1)return;e.setRotation({x:0,y:Math.atan2(a.x-p.x,p.z-a.z)*180/Math.PI})}
function apply(e,dim,decision){
 const p=e.location,g=decision.goal;
 if(e.getProperty("lanternmap:alert")!==decision.alert)e.setProperty("lanternmap:alert",decision.alert);
 if(!g||!habitatClear(dim,p)){brake(e);rotate(e,decision.look);return}
 const d=dist(p,g),speed=decision.mode==="warn"?.15:decision.mode==="retreat"?.13:decision.mode==="observe"?.075:.095;
 const vx=(g.x-p.x)/d*Math.min(speed,d/7),vz=(g.z-p.z)/d*Math.min(speed,d/7);
 const ahead={x:clamp(p.x+vx*6,HABITAT.minX,HABITAT.maxX),y:HABITAT.y,z:clamp(p.z+vz*6,HABITAT.minZ,HABITAT.maxZ)};
 // Reject any prospective overshoot, even if clamped target would fit.
 if(Math.abs(ahead.x-(p.x+vx*6))>.05||Math.abs(ahead.z-(p.z+vz*6))>.05||!habitatLine(dim,p,ahead)){brake(e);rotate(e,decision.look);return}
 const v=e.getVelocity();e.applyImpulse({x:vx-v.x,y:0,z:vz-v.z});rotate(e,g);
}
// Call every 4 ticks, with only players in the same dimension. No command/teleport/attack.
export function tickCreatures(dim,players,tick){
 const list=dim.getEntities({type:"lanternmap:kokuashi"}),live=new Set(list.map(e=>e.id));
 for(const id of states.keys())if(!live.has(id))states.delete(id);
 const visiblePlayers=[];
 for(const p of players){try{if(p.dimension.id===dim.id)visiblePlayers.push({id:p.id,pos:p.location})}catch{}}
 for(const e of list){try{
  const s=states.get(e.id)||createCreatureState(tick);states.set(e.id,s);
  const nearPlayers=visiblePlayers.filter(q=>dist(q.pos,e.location)<32);
  if(!nearPlayers.length&&tick-s.attackAt>=100){if(s.goal||s.look){brake(e);s.goal=null;s.look=null;}if(e.getProperty("lanternmap:alert"))e.setProperty("lanternmap:alert",false);continue}
  const cache=new Map(),sample={getBlock(p){const k=p.x+","+p.y+","+p.z;if(!cache.has(k)){let b;try{b=dim.getBlock(p)}catch{}cache.set(k,b?.typeId?{typeId:b.typeId}:null)}return cache.get(k)}};
  const decision=decideCreature(s,sample,e.location,nearPlayers,tick);
  apply(e,sample,decision);
 }catch(err){try{brake(e)}catch{};if(tick%200===0)console.warn("[lanternmap] kokuashi tick failed: "+err)}}
}
