import {valleyPredator,VALLEY_RISK} from './valley_combat_rules.js';
import {towaSanctuary,towaSanctuaryFootprint,towaPredator,TOWA_FIELD_RISK,combatPulse} from './towa_combat_rules.js';
import {sendReadable,readableActionBar} from './display_ja.js';
import {combatants,currentCombatant,hitCombatant,combatTell} from "./combat_targets.js";
// Bounded wildlife population. Persistent slots represent individuals, never chunk-loading absence.
// This module does not place blocks or use an AI API.
import {typeAt,canSee} from './navigation.js';
import {lifeFor,validateLife,evolveLife,verifiedMeal,preyBehavior} from './wildlife_mind.js';
import {isCapturedWild,capturedWildIds,recordDefeatProof,recordSummonActivity,getActiveSummon} from './summon_ledger.js';
export const ECO_KEY='lanternmap:ecology.v1';
export const ECO_SLOTS=Object.freeze([
 {id:'m1',species:'mete',zone:'meadow',x:64.5,y:71,z:29.5},
 {id:'m2',species:'mete',zone:'meadow',x:69.5,y:71,z:29.5},
 {id:'m3',species:'mete',zone:'meadow',x:73.5,y:71,z:29.5},
 {id:'m4',species:'mete',zone:'refuge',x:85.5,y:71,z:29.5},
 {id:'m5',species:'mete',zone:'refuge',x:91.5,y:71,z:29.5},
 {id:'m6',species:'mete',zone:'starter',x:-14.5,y:71,z:27.5},
 {id:'m7',species:'mete',zone:'starter',x:-7.5,y:71,z:27.5},
 // Additional prey stay outside inhabited streets and away from the hostile meadow.
 {id:'m8',species:'mete',zone:'starter',x:-18.5,y:71,z:26.5},
 {id:'m9',species:'mete',zone:'starter',x:-4.5,y:71,z:26.5},
 {id:'m10',species:'mete',zone:'refuge',x:86.5,y:71,z:27.5},
 {id:'m11',species:'mete',zone:'refuge',x:90.5,y:71,z:27.5},
 // Fixed, separated habitats; two guardians share the far meadow, never the starter grass.
 {id:'r2',species:'rekkyu',zone:'meadow',x:77.5,y:71,z:28.5,sentinel:true},
 {id:'r3',species:'rekkyu',zone:'westSouth',x:17.5,y:71,z:27.0},
 {id:'r4',species:'rekkyu',zone:'westNorth',x:-12.5,y:71,z:-26.7},
 {id:'r5',species:'rekkyu',zone:'eastNorth',x:93.3,y:71,z:-23.8},
 // Highland herds and a predator share finite resources; paths and the camp remain neutral.
 {id:'m12',species:'mete',zone:'highGrove',x:156.5,y:62,z:-23.5},
 {id:'m13',species:'mete',zone:'highGrove',x:158.5,y:62,z:-24.5},
 {id:'m14',species:'mete',zone:'highCamp',x:160.5,y:64,z:16.5},
 {id:'m15',species:'mete',zone:'highCamp',x:162.5,y:64,z:21.5},
 {id:'r6',species:'rekkyu',zone:'highGrove',x:157.5,y:62,z:-18.5},
 {id:'r7',species:'rekkyu',zone:'highRuin',x:194.5,y:59,z:-18.5},
 {id:'r1',species:'rekkyu',zone:'meadow',x:71.5,y:71,z:29.5}
]);
const IDS=new Set(ECO_SLOTS.map(s=>s.id)),speciesType={mete:'lanternmap:mete',rekkyu:'lanternmap:rekkyu'};
const AIR=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']);
const FLOOR=new Set(['lanternmap:ground','lanternmap:moss','lanternmap:stone','lanternmap:path']);
// Bounds lie on existing plateau; northern edge excludes town buildings/streets.
const areas={meadow:{x:[62.5,76.5],z:[26.5,29.5]},refuge:{x:[83.5,93.5],z:[26.5,29.5]},starter:{x:[-19.5,-3.5],z:[25.5,27.5]},highGrove:{x:[155.5,159.5],z:[-24.5,-16.5]},highCamp:{x:[159.5,163.5],z:[14.5,23.5]}};
// The outside-facing edge is the local plateau cliff, not a radius around spawn.
// The negative/positive Z orientation is explicit. Never include the ridge
// connection, the beacon story route, the neutral northern shelf, or town interiors.
export const PREDATOR_TERRITORY=Object.freeze({minX:61.7,maxX:78.3,minZ:26.1,maxZ:29.75,outward:1});
export const PREDATOR_TERRITORIES=Object.freeze({
 meadow:PREDATOR_TERRITORY,
 westSouth:Object.freeze({minX:4.5,maxX:22.5,minZ:24.5,maxZ:27.75,outward:1}),
 westNorth:Object.freeze({minX:-20.5,maxX:3.5,minZ:-27.5,maxZ:-23.8,outward:-1}),
 eastNorth:Object.freeze({minX:88.5,maxX:95.5,minZ:-24.3,maxZ:-19.7,outward:-1}),
 highGrove:Object.freeze({minX:155.7,maxX:159.3,minZ:-24.3,maxZ:-16.7,outward:-1,y:62}),
 highRuin:Object.freeze({minX:192.7,maxX:196.3,minZ:-19.3,maxZ:-15.7,outward:-1,y:59}),
});
export const RISK_PROFILES=Object.freeze({
 safe:Object.freeze({level:0,name:'safe',acquire:0,retain:0,hear:0,memory:0,speed:0,windup:0,grace:0,cooldown:0,damage:0}),
 boundary:Object.freeze({level:1,name:'boundary',acquire:6,retain:8,hear:2,memory:2800,speed:.26,windup:850,grace:1000,cooldown:2300,damage:2}),
 fringe:Object.freeze({level:2,name:'fringe',acquire:10,retain:13,hear:3,memory:5000,speed:.35,windup:700,grace:850,cooldown:1950,damage:3}),
 outer:Object.freeze({level:3,name:'outer',acquire:14,retain:17,hear:4,memory:7500,speed:.43,windup:550,grace:650,cooldown:1700,damage:3}),
});
const LEGACY_IDS=new Set(['m1','m2','m3','m4','m5','m6','m7','r1']);
const PREVIOUS_IDS=new Set([...LEGACY_IDS,'m8','m9','m10','m11']);
const V012_IDS=new Set([...PREVIOUS_IDS,'r2','r3','r4','r5']);
const OLD_FORAGE=['meadow','refuge','starter'];
const highland=slot=>slot.zone.startsWith('high');
export function highlandReady(w){try{const s=JSON.parse(w.getDynamicProperty('lanternmap:region.wind_highland.v1'));return s?.phase==='complete'&&s.cursor===6353&&s.digest==='07319da4f132953fd625460e25b0fe0d019d8eef93ace2553930d9adafd7500f'}catch{return false}}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const finite=n=>Number.isSafeInteger(n)&&n>=0;
const tag=(slot,record)=>'eco:'+slot.id+':'+record.gen;
const knownState=new Set(['ready','pending','alive','cooldown']);
const freshForage=()=>Object.fromEntries(Object.keys(areas).map(z=>[z,{units:60,at:0}]));
const validForage=f=>f&&Object.keys(f).length===Object.keys(areas).length&&Object.keys(areas).every(z=>finite(f[z]?.units)&&f[z].units<=80&&finite(f[z].at));
const fresh=now=>({v:1,last:now,food:80,hunger:55,forage:freshForage(),slots:Object.fromEntries(ECO_SLOTS.map(s=>[s.id,{gen:1,state:'ready',next:0}]))});
export function readEcology(world,now=Date.now()){
 const raw=world.getDynamicProperty(ECO_KEY);if(raw===undefined)return fresh(now);
 if(typeof raw!=='string')throw Error('invalid ecology state');
 const s=JSON.parse(raw);
 if(s.v!==1||!finite(s.last)||!finite(s.food)||s.food>100||!finite(s.hunger)||s.hunger>100||!s.slots)throw Error('invalid ecology state');
 if(s.forage===undefined){s.forage=freshForage();Object.defineProperty(s,"_forageUpgraded",{value:true})}else if(!validForage(s.forage)){
  const f=s.forage;if(Object.keys(f).length!==OLD_FORAGE.length||!OLD_FORAGE.every(z=>finite(f[z]?.units)&&f[z].units<=80&&finite(f[z].at)))throw Error("invalid forage");
  s.forage={...freshForage(),...f};Object.defineProperty(s,"_forageUpgraded",{value:true});
 }
 const keys=Object.keys(s.slots),matches=set=>keys.length===set.size&&keys.every(id=>set.has(id));
 const prior=matches(LEGACY_IDS)?LEGACY_IDS:matches(PREVIOUS_IDS)?PREVIOUS_IDS:matches(V012_IDS)?V012_IDS:null;
 if(!prior&&!matches(IDS))throw Error('invalid ecology slot set');
 for(const id of (prior||IDS)){const x=s.slots[id];if(!x||!finite(x.gen)||x.gen<1||!knownState.has(x.state)||!finite(x.next)||(x.life!==undefined&&!validateLife(x.life,x.gen)))throw Error('invalid wildlife slot')}
 if(prior){
  for(const id of IDS)if(!prior.has(id))s.slots[id]={gen:1,state:'ready',next:0};
  Object.defineProperty(s,'_upgraded',{value:true}); // transient; serialized ledger remains v1
 }
 return s;
}
const save=(w,s)=>w.setDynamicProperty(ECO_KEY,JSON.stringify(s));
export function evolveEcology(s,now,{observed=false,grazing=0}={}){
 // Bound catch-up; no invisible predation or fake deaths.
 const dt=Math.max(0,Math.min(300_000,now-s.last)),steps=Math.floor(dt/5000);if(!steps)return false;
 s.last+=steps*5000;s.food=Math.max(0,Math.min(100,s.food+steps*2-(observed?Math.min(5,grazing):0)));
 if(observed)s.hunger=Math.min(100,s.hunger+steps*2);
 return true;
}
export function retireSlot(s,id,now,species){
 const r=s.slots[id];if(!r||r.state!=='alive')return false;
 r.state='cooldown';r.next=now+(species==='rekkyu'?420_000:120_000);return true;
}
export function canRegrow(s,slot,now){
 const r=s.slots[slot.id];
 return r.state==='ready'||(r.state==='cooldown'&&now>=r.next&&(slot.species==='rekkyu'||s.food>=25&&(s.forage?.[slot.zone]?.units??60)>=12));
}
const inXZ=(a,p)=>!!a&&p.x>=a.minX&&p.x<=a.maxX&&p.z>=a.minZ&&p.z<=a.maxZ;
const preyWithin=(slot,p)=>{const a=areas[slot.zone];return p.x>=a.x[0]-.08&&p.x<=a.x[1]+.08&&p.z>=a.z[0]-.08&&p.z<=a.z[1]+.08&&Math.abs(p.y-slot.y)<.28};
const predatorBodyIn=(slot,p)=>inXZ(PREDATOR_TERRITORIES[slot.zone],p)&&Math.abs(p.y-slot.y)<.35;
// A jumping player remains trackable; the hostile itself requires ground footprint.
const inTerritory=(p,a)=>{const y=a?.y??71;return p.y>=y-.3&&p.y<=y+2.3&&inXZ(a,p)};
export const predatorTerritory=(p,slot=null)=>!!p&&!towaSanctuary(p)&&(slot?inTerritory(p,PREDATOR_TERRITORIES[slot.zone]):Object.values(PREDATOR_TERRITORIES).some(a=>inTerritory(p,a)));
export const predatorDangerAt=p=>predatorTerritory(p);
export function predatorRisk(slot,p){
 if(!predatorTerritory(p,slot))return RISK_PROFILES.safe;
 const a=PREDATOR_TERRITORIES[slot.zone],u=(p.z-a.minZ)/(a.maxZ-a.minZ),depth=a.outward===1?u:1-u;
 const profiles=towaPredator(slot)?TOWA_FIELD_RISK:valleyPredator(slot)?VALLEY_RISK:RISK_PROFILES;
 return depth<.34?profiles.boundary:depth<.70?profiles.fringe:profiles.outer;
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const preyPoint=(slot,x,z)=>{const a=areas[slot.zone];return {x:clamp(x,...a.x),y:slot.y,z:clamp(z,...a.z)}};
const predatorPoint=(slot,p,pad=.18)=>{const a=PREDATOR_TERRITORIES[slot.zone];return {x:clamp(p.x,a.minX+pad,a.maxX-pad),y:slot.y,z:clamp(p.z,a.minZ+pad,a.maxZ-pad)}};
const homePoint=slot=>({x:slot.x,y:slot.y,z:slot.z});
export function ecologyClear(d,slot,p,cache=new Map(),egress=false){
 if(slot.species==='rekkyu'?!predatorBodyIn(slot,p)||!egress&&towaPredator(slot)&&towaSanctuaryFootprint(p):!preyWithin(slot,p))return false;
 const r=slot.species==='rekkyu'?.68:.34, h=slot.species==='rekkyu'?3:2,seen=new Set();
 // Deduplicate within one synchronous decision or motion pass; no stale map data across ticks.
 const cached=(x,y,z)=>{const k=x+','+y+','+z;if(!cache.has(k))cache.set(k,typeAt(d,{x,y,z}));return cache.get(k)};
 for(const dx of [-r,r])for(const dz of [-r,r]){
  const x=Math.floor(p.x+dx),z=Math.floor(p.z+dz),k=x+','+z;if(seen.has(k))continue;seen.add(k);
  if(!FLOOR.has(cached(x,slot.y-1,z)))return false;
  for(let y=slot.y;y<slot.y+h;y++)if(!AIR.has(cached(x,y,z)))return false;
 }
 return true;
}
function lineSafe(d,slot,a,b,cache){
 if(!ecologyClear(d,slot,a,cache)||!ecologyClear(d,slot,b,cache))return false;
 const n=Math.ceil(dist(a,b)*2);for(let i=1;i<n;i++){const t=i/n;if(!ecologyClear(d,slot,{x:a.x+(b.x-a.x)*t,y:a.y,z:a.z+(b.z-a.z)*t},cache))return false}return true;
}
// Detection is independent of model facing. Per-player depth in the danger area
// scales sight, near-field hearing, memory and pursuit speed.
// Tracking is bounded, transient, and never reveals a hidden player's new position.
const targetId=v=>v?.id??v?.e?.id??null;
export function chooseWildIntent(slot,pos,others,hunger,now,players=[],track=null,life=null){
 if(slot.species==='mete'){
  const predator=others.filter(v=>v.species==='rekkyu'&&v.zone===slot.zone&&dist(v.pos,pos)<5.5).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos))[0];
  if(predator){const dx=pos.x-predator.pos.x,dz=pos.z-predator.pos.z,n=Math.hypot(dx,dz)||1;return {kind:'flee',goal:preyPoint(slot,pos.x+dx/n*3,pos.z+dz/n*2),alert:true};}
  if(life){
   const herd=others.filter(v=>v.species==='mete'&&v.zone===slot.zone&&dist(v.pos,pos)<8).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos))[0];
   const mode=preyBehavior(life,false,!!herd);
   if(mode==="rest")return {kind:"rest",goal:pos,alert:false};
   if(mode==="herd"&&herd&&dist(pos,herd.pos)>2){const dx=herd.pos.x-pos.x,dz=herd.pos.z-pos.z,n=Math.hypot(dx,dz)||1;return {kind:"herd",goal:preyPoint(slot,pos.x+dx/n*1.5,pos.z+dz/n*1.5),alert:life.fear>35};}
  }
  return {kind:'graze',goal:preyPoint(slot,pos.x+(Math.floor(now/10000+slot.x)%2===0?1.5:-1.5),slot.z+(Math.floor(now/8000+slot.x)%2? .75:-.75)),alert:false};
 }
 const inside=players.filter(v=>predatorTerritory(v.pos,slot));
 const sensed=(v,retaining)=>{const r=predatorRisk(slot,v.pos),distance=dist(v.pos,pos);return distance<=(retaining?r.retain:r.acquire)&&(v.visible!==false||(v.heard===true&&distance<=r.hear))};
 const remembered=track?.id?inside.find(v=>targetId(v)===track.id):null;
 // A target crossing the leash boundary is abandoned immediately, not attacked at the edge.
 if(track?.id&&!remembered)return {kind:'return',goal:homePoint(slot),alert:false,track:{returning:true}};
 const available=inside.filter(v=>sensed(v,false)).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos));
 const intruder=remembered&&sensed(remembered,true)?remembered:available[0];
 if(intruder){
  const id=targetId(intruder),risk=predatorRisk(slot,intruder.pos);
  return {kind:'defend',goal:predatorPoint(slot,intruder.pos),target:intruder,alert:true,risk,track:{id,last:{...intruder.pos},until:now+risk.memory}};
 }
 if(remembered&&track.until>now&&track.last)return {kind:'investigate',goal:predatorPoint(slot,track.last),alert:true,risk:predatorRisk(slot,track.last),track};
 if(track?.id||(track?.returning&&dist(pos,slot)>.45))return {kind:'return',goal:homePoint(slot),alert:false,track:{returning:true}};
 const prey=others.filter(v=>v.species==='mete'&&v.zone===slot.zone&&predatorTerritory(v.pos,slot)&&dist(v.pos,pos)<10).sort((a,b)=>dist(a.pos,pos)-dist(b.pos,pos))[0];
 // Secondary sentinel avoids doubling routine predation pressure on the three meadow prey.
 if((life?.hunger??hunger)>=(slot.sentinel?82:45)&&prey&&(!life||life.fatigue<85))return {kind:'hunt',goal:predatorPoint(slot,prey.pos),target:prey,alert:true,track:null};
 const a=PREDATOR_TERRITORIES[slot.zone];
 return {kind:'rest',goal:predatorPoint(slot,{x:pos.x+((Math.floor(now/12000+slot.x)%2)?-1.5:1.5),z:slot.z-a.outward*.75}),alert:false,track:null};
}
function wildTag(e){try{return e.getTags().find(t=>{const m=/^eco:([mr]\d+):([1-9]\d*)$/.exec(t);return m&&IDS.has(m[1])})}catch{return undefined}}
export function ecoIdentity(e){
 const k=wildTag(e);if(!k)return null;const [,id,gen]=k.split(':');const slot=ECO_SLOTS.find(v=>v.id===id);if(!slot||e.typeId!==speciesType[slot.species])return null;
 return {slot,wildId:k,gen:Number(gen)};
}
export function loadedWild(d){return Object.values(speciesType).flatMap(type=>d.getEntities({type})).map(e=>({e,...ecoIdentity(e)})).filter(v=>v.wildId)}
const safeRemove=e=>{try{e.remove()}catch{}};
function stop(e){try{const v=e.getVelocity();if(Math.hypot(v.x,v.z)>.01)e.applyImpulse({x:-v.x,y:0,z:-v.z})}catch{}}
function face(e,from,to){try{if(Math.hypot(to.x-from.x,to.z-from.z)>.04)e.setRotation({x:0,y:Math.atan2(from.x-to.x,to.z-from.z)*180/Math.PI})}catch{}}
function moveWild(d,e,slot,wanted,cache=new Map()){
 const p=e.location,to=wanted.goal;if(!to||!ecologyClear(d,slot,p,cache)){stop(e);return}
 const dx=to.x-p.x,dz=to.z-p.z,n=Math.hypot(dx,dz);if(n<.24){stop(e);face(e,p,to);return}
 // Predator receives small continuous velocity corrections every 4 ticks. Each
 // projected segment is checked before movement (including collision footprint).
 const base=wanted.kind==='defend'?(wanted.risk?.speed??.26):wanted.kind==='investigate'?Math.max(.19,(wanted.risk?.speed??.26)*.72):wanted.kind==='hunt'?.22:wanted.kind==='return'?.22:wanted.kind==='flee'?.14:.075;
 if(towaPredator(slot)){
  // Full swept collision, real territory and sanctuary verification. Slower
  // near walls and the safe exit buffers; only combat speed is changed here.
  const safe=q=>ecologyClear(d,slot,q,cache)&&[...predatorMotions.values()].every(other=>{if(other.e.id===e.id||other.slot.zone!==slot.zone)return true;try{return dist(q,other.e.location)>=1.30||dist(q,other.e.location)>=dist(p,other.e.location)-.025}catch{return true}});
  combatPulse(e,to,{speed:base,period:4,clear:safe,detour:true});return;
 }
 const speed=Math.min(base,n/4);
 const direction={x:dx/n,z:dz/n};
 const candidates=[direction];
 if(slot.species==='rekkyu'&&n>.65){
  for(const k of [1,-1]){const angle=k*Math.PI/4;candidates.push({x:direction.x*Math.cos(angle)-direction.z*Math.sin(angle),z:direction.x*Math.sin(angle)+direction.z*Math.cos(angle)})}
 }
 let selected=null;
 for(const v of candidates){
  const stride=Math.min(Math.max(.45,speed*4+.1),n),step={x:p.x+v.x*stride,y:p.y,z:p.z+v.z*stride};
  let separated=true;
  if(slot.species==='rekkyu')for(const other of predatorMotions.values()){
   if(other.e.id===e.id||other.slot.zone!==slot.zone)continue;
   try{const q=other.e.location;if(dist(step,q)<1.30&&dist(step,q)<dist(p,q)-.025){separated=false;break}}catch{}
  }
  if(separated&&lineSafe(d,slot,p,step,cache)){selected=v;break}
 }
 if(!selected){stop(e);face(e,p,to);return}
 try{const v=e.getVelocity();e.applyImpulse({x:selected.x*speed-v.x,y:0,z:selected.z*speed-v.z});face(e,p,{x:p.x+selected.x,z:p.z+selected.z})}catch{stop(e)}
}
const attackAt=new Map(),playerHitAt=new Map(),lastObserved=new Set(),predatorTracks=new Map(),predatorMotions=new Map(),windups=new Map();
function survival(p){try{return ['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}}
// One synchronous decision pass, never cache player positions across ticks.
function observationPlayers(d,players){
 const seen=[];for(const p of players)try{if(p.dimension.id===d.id&&survival(p))seen.push({p,id:p.id,pos:p.location})}catch{}
 return seen;
}
const playersNear=(players,pos)=>players.filter(q=>dist(q.pos,pos)<=48);
const notify=(player,text)=>{try{readableActionBar(player,text)}catch{}};
function clearPredator(id){
 predatorTracks.delete(id);predatorMotions.delete(id);windups.delete(id);attackAt.delete(id);
}
// The upgrade can find an already-existing predator on a formerly dangerous
// return pad. Never replace or teleport it; suppress its attacks and walk it
// to the nearest verified habitat point. An obstructed egress stays stopped.
function recoverTowaSanctuary(d,e,slot,pos,cache){
 windups.delete(e.id);predatorTracks.delete(e.id);attackAt.delete(e.id);
 try{if(e.getProperty('lanternmap:alert')!==false)e.setProperty('lanternmap:alert',false)}catch{}
 const candidates=[homePoint(slot)];
 for(const r of [.7,1.4,2.1,2.8,3.5])for(let i=0;i<8;i++){const a=i*Math.PI/4;candidates.push({x:pos.x+Math.cos(a)*r,y:slot.y,z:pos.z+Math.sin(a)*r})}
 const physical=q=>ecologyClear(d,slot,q,cache,true);
 for(const q of candidates.filter(q=>dist(pos,q)<=3.6&&ecologyClear(d,slot,q,cache)).sort((a,b)=>dist(pos,a)-dist(pos,b)).slice(0,6)){
  const n=dist(pos,q),steps=Math.max(1,Math.ceil(n/.28));
  if(!Array.from({length:steps},(_,i)=>i+1).every(i=>physical({x:pos.x+(q.x-pos.x)*i/steps,y:slot.y,z:pos.z+(q.z-pos.z)*i/steps})))continue;
  if(combatPulse(e,q,{speed:.13,period:4,clear:physical}))return;
 }
 stop(e);
}
function movePredator(d,entry,now){
 const {slot,e,decision}=entry,id=e.id,player=decision.kind==='defend'?decision.target?.e:null;
 let pos;const cache=new Map();
 try{pos=e.location;
  if(towaPredator(slot)&&towaSanctuaryFootprint(pos)&&ecologyClear(d,slot,pos,cache,true)){recoverTowaSanctuary(d,e,slot,pos,cache);return}
  if(!ecologyClear(d,slot,pos,cache)){stop(e);return}
 }catch{clearPredator(id);return}
 if(player){
  let targetPos,valid=false,risk=RISK_PROFILES.safe;
  try{targetPos=player.location;risk=predatorRisk(slot,targetPos);valid=currentCombatant(decision.target,d)&&risk.level>0&&dist(targetPos,pos)<=risk.retain}catch{}
  if(!valid){windups.delete(id);moveWild(d,e,slot,{kind:'return',goal:homePoint(slot)},cache);return}
  // Revalidate current position and perception each motion tick. No damage through
  // walls, no attack outside territory; stale target positions never trigger hits.
  const visible=canSee(d,pos,targetPos);
  const heard=dist(pos,targetPos)<=risk.hear;
  if(visible||heard){
   const goal=predatorPoint(slot,targetPos);
   const tracked=predatorTracks.get(id);
   if(tracked?.id===player.id)predatorTracks.set(id,{id:player.id,last:{...targetPos},until:now+risk.memory});
   if(visible&&dist(pos,targetPos)<=2.2){
    stop(e);face(e,pos,targetPos);
    let w=windups.get(id);
    if(w&&w.target!==player.id){windups.delete(id);w=null}
    if(!w&&(attackAt.get(id)||0)<=now){
     windups.set(id,{target:player.id,ready:now+risk.windup});
     combatTell('rekkyu');notify(decision.target.owner,'裂穹が身構えた！ 距離を取ろう。');
     return;
    }
    if(w&&now>=w.ready){
     windups.delete(id);
     // Two creatures can pursue together, but never pile instant hits on one player.
     if((playerHitAt.get(player.id)||0)>now){attackAt.set(id,now+500);return}
     attackAt.set(id,now+risk.cooldown);playerHitAt.set(player.id,now+950);
     hitCombatant('rekkyu',d,e,decision.target,risk.damage,{reach:2.2,inside:q=>predatorTerritory(q,slot),sight:(a,b)=>canSee(d,a,b)})
    }
    return;
   }
   windups.delete(id);moveWild(d,e,slot,{...decision,goal,risk},cache);return;
  }
  windups.delete(id);moveWild(d,e,slot,{kind:'investigate',goal:decision.goal,risk:decision.risk},cache);return;
 }
 windups.delete(id);
 const target=decision.kind==='hunt'?decision.target?.e:null;
 if(target){
  try{const q=target.location;if(predatorTerritory(q,slot)&&dist(pos,q)<1.7&&canSee(d,pos,q)){
   stop(e);face(e,pos,q);
   if((attackAt.get(id)||0)<=now){attackAt.set(id,now+2500);target.applyDamage(3,{cause:'entityAttack',damagingEntity:e})}
   return;
  }}catch{}
 }
 moveWild(d,e,slot,decision,cache);
}
// Call from the existing 4-tick world movement loop. Five fixed hostiles maximum;
// expensive population scans/persistence still run only once per second.
export function tickEcologyMotion(d,now=Date.now()){
 for(const [id,entry] of predatorMotions){
  if(now-entry.at>2000){stop(entry.e);clearPredator(id);continue}
  if(now-(entry.lastMotion??-Infinity)<100)continue;
  entry.lastMotion=now;movePredator(d,entry,now);
 }
}
let reported=false;
export function tickEcology(world,d,players,now=Date.now()){
 let s;
 try{s=readEcology(world,now)}catch{if(!reported){console.warn('[lanternmap] ecology ledger invalid; paused');reported=true}return}
 const ready=highlandReady(world),activeSlots=ECO_SLOTS.filter(q=>!highland(q)||ready);
 const wild=loadedWild(d),observing=observationPlayers(d,players);
 const observedSlots=new Set(activeSlots.filter(q=>playersNear(observing,q).length).map(q=>q.id));
 const observedZones=new Set(activeSlots.filter(q=>observedSlots.has(q.id)).map(q=>q.zone));
 const observed=activeSlots.some(q=>!highland(q)&&observedSlots.has(q.id));
 const bySlot=new Map(),byZone=new Map(),predators=new Set(),removed=new Set(),clearCache=new Map();
 for(const v of wild){
  const a=bySlot.get(v.slot.id)??[];a.push(v);bySlot.set(v.slot.id,a);
  const b=byZone.get(v.slot.zone)??[];b.push(v);byZone.set(v.slot.zone,b);
  if(v.slot.species==='rekkyu')predators.add(v.e.id);
 }
 // Lazy snapshots are scoped to this invocation: no persistence or event can
 // turn a past observation into permission to spawn/remove a creature.
 let captures,targets;
 const captured=id=>{if(captures===undefined)captures=capturedWildIds(world);return captures===null?null:captures.has(id)};
 const remove=v=>{removed.add(v.id);safeRemove(v)};
 const zones=new Map();
 const neighbors=(zone,id)=>{
  if(!zones.has(zone)){const rows=[];for(const v of byZone.get(zone)??[])if(!removed.has(v.e.id))try{rows.push({id:v.e.id,species:v.slot.species,zone:v.slot.zone,pos:v.e.location,e:v.e})}catch{}zones.set(zone,rows)}
  return zones.get(zone).filter(v=>v.id!==id&&!removed.has(v.id));
 };
 const nearbyCombatants=pos=>{
  const owners=new Set(playersNear(observing,pos).map(v=>v.id));
  if(!owners.size)return [];
  if(targets===undefined)targets=combatants(d,observing.map(v=>v.p));
  return targets.filter(t=>owners.has(t.owner.id));
 };
 for(const [id,until] of playerHitAt)if(now>=until)playerHitAt.delete(id);
 let dirty=evolveEcology(s,now,{observed,grazing:wild.filter(x=>x.slot.species==='mete'&&x.slot.zone==='meadow').length})||s._upgraded===true||s._forageUpgraded===true;
 for(const zone of Object.keys(areas)){const f=s.forage[zone];if(!observedZones.has(zone))continue;if(now-f.at>=10000){f.at=now;f.units=Math.min(80,f.units+2);dirty=true}}
 for(const id of predatorMotions.keys())if(!predators.has(id))clearPredator(id);
 // Nothing is spawned or moved outside observed, loaded habitat.
 for(const stale of wild){const r=s.slots[stale.slot.id];if(stale.gen!==r.gen&&captured(stale.wildId)===true)remove(stale.e)}
 for(const slot of activeSlots){
  const r=s.slots[slot.id],matches=(bySlot.get(slot.id)??[]).filter(v=>v.gen===r.gen&&!removed.has(v.e.id)),e=matches[0]?.e;
  if(matches.length>1){for(const v of matches){stop(v.e);clearPredator(v.e.id)}continue}
  if(!observedSlots.has(slot.id)){if(e&&lastObserved.has(slot.id))stop(e);if(e)clearPredator(e.id);lastObserved.delete(slot.id);continue}
  lastObserved.add(slot.id);
  const capture=captured(tag(slot,r));if(capture===null)continue;
  if(capture&&r.state!=='cooldown'){if(e)remove(e);if(r.state==='alive'||r.state==='pending'){r.state='alive';retireSlot(s,slot.id,now,slot.species);dirty=true}continue}
  if(capture&&e){remove(e);continue}
  if(r.state==='pending'&&e){r.state='alive';dirty=true;continue}
  if(r.state==='pending'&&!e)continue; // state uncertainty does not mint duplicates
  if(r.state==='alive'&&!e)continue; // may be unloaded, never treat as a death
  if(canRegrow(s,slot,now)&&!e){
   if(!ecologyClear(d,slot,slot,clearCache)||d.getEntities({location:slot,maxDistance:1.6}).length)continue;
   if(r.state==='cooldown'){r.gen++;delete r.life;}
   r.state='pending';r.next=0;save(world,s);dirty=false;
   let spawned=null;try{spawned=d.spawnEntity(speciesType[slot.species],{x:slot.x,y:slot.y,z:slot.z});spawned.addTag(tag(slot,r));if(wildTag(spawned)!==tag(slot,r))throw Error('tag unconfirmed');r.state='alive';save(world,s)}catch{if(spawned&&!wildTag(spawned))safeRemove(spawned);console.warn('[lanternmap] ecology spawn uncertain; slot paused')}
   continue;
  }
  if(!e||r.state!=='alive')continue;
  const hadLife=!!r.life,life=lifeFor(r,slot.species,now);if(!hadLife)dirty=true;
  const others=neighbors(slot.zone,e.id);
  if(slot.species==='rekkyu'){

   const pos=e.location,prior=predatorTracks.get(e.id),ps=[];
   for(const p of nearbyCombatants(pos)){const q=p.pos,risk=predatorRisk(slot,q),distance=dist(pos,q);
    if(risk.level>0)ps.push({...p,visible:distance<=risk.retain&&canSee(d,pos,q),heard:distance<=risk.hear});
   }
   const decision=towaPredator(slot)&&towaSanctuaryFootprint(pos)?{kind:'return',goal:homePoint(slot),alert:false,track:null}:chooseWildIntent(slot,pos,others,s.hunger,now,ps,prior,life);
   if(evolveLife(life,slot.species,now,{kind:decision.kind,threat:decision.kind==="defend"}))dirty=true;
   if(decision.track)predatorTracks.set(e.id,decision.track);else predatorTracks.delete(e.id);
   if(decision.kind==='defend'&&targetId(decision.target)!==prior?.id){
    attackAt.set(e.id,now+(decision.risk?.grace??1000));windups.delete(e.id);
    notify(decision.target?.owner,decision.risk?.level===3?'外周の裂穹が襲ってくる！ 街側へ戻ろう。':'裂穹がこちらに気づいた！ 街側へ戻ろう。');
   }
   try{if(e.getProperty('lanternmap:alert')!==decision.alert)e.setProperty('lanternmap:alert',decision.alert)}catch{}
   const lastMotion=predatorMotions.get(e.id)?.lastMotion;
   predatorMotions.set(e.id,{slot,e,decision,at:now,lastMotion});
  }else{
   const decision=chooseWildIntent(slot,e.location,others,s.hunger,now,[],null,life);
   // A meal is counted only when the individual is physically in its grazing habitat on moss/ground.
   const floor=typeAt(d,{...e.location,y:slot.y-1}),forage=s.forage[slot.zone],grazed=decision.kind==="graze"&&forage.units>0&&["lanternmap:moss","lanternmap:ground"].includes(floor)&&ecologyClear(d,slot,e.location,clearCache);
   if(evolveLife(life,slot.species,now,{kind:decision.kind,grazed,threat:decision.kind==="flee"})){if(grazed)forage.units--;dirty=true;}
   try{if(e.getProperty('lanternmap:alert')!==decision.alert)e.setProperty('lanternmap:alert',decision.alert)}catch{}
   moveWild(d,e,slot,decision,clearCache);
  }
 }
 if(dirty)save(world,s);
 tickEcologyMotion(d,now);
}
export function retireCaptured(world,e,now=Date.now()){
 const ident=ecoIdentity(e);if(!ident)return false;
 if(isCapturedWild(world,ident.wildId)!==true)return false;
 try{const s=readEcology(world,now),r=s.slots[ident.slot.id];if(r.gen!==ident.gen)return false;if(r.state==='alive'){retireSlot(s,ident.slot.id,now,ident.slot.species);save(world,s)}safeRemove(e);return true}catch{return false}
}
export function onEcologyDeath(world,ev,ownerForCompanion=()=>null,now=Date.now(),companionParticipated=()=>false){
 const dead=ev.deadEntity,ident=ecoIdentity(dead);if(!ident)return;
 try{
  const s=readEcology(world,now),slot=ident.slot,r=s.slots[slot.id];if(r.state!=='alive'||r.gen!==ident.gen)return;
  const damager=ev.damageSource?.damagingEntity;
  if(slot.species==='mete'&&damager?.typeId===speciesType.rekkyu){
   const hunter=ecoIdentity(damager),rec=hunter&&s.slots[hunter.slot.id];
   if(rec?.state==="alive"&&rec.gen===hunter.gen){s.hunger=Math.max(0,s.hunger-35);verifiedMeal(lifeFor(rec,"rekkyu",now));}
  }
  const owner=damager?.typeId==='minecraft:player'?damager:ownerForCompanion(damager);
  if(owner&&survival(owner)){
   if(slot.species==='rekkyu'){
    const result=recordDefeatProof(world,owner,{species:'rekkyu',wildId:ident.wildId,evidenceId:'defeat:'+ident.wildId},now);
    if(result.ok)sendReadable(owner,'レッキュウを倒した証を入手！ 街の共同商店で仲間にできます。');
    else if(result.reason==='storage_uncertain')sendReadable(owner,'討伐報酬の記録状態を確認できないため、再付与しない。図鑑を確認してください。')
   }
   const active=getActiveSummon(world,owner,now);
   if(active.ok&&active.creature&&(damager?.typeId!=='minecraft:player'||companionParticipated(owner,active.creature.id,ident.wildId,now))){
    const xp=recordSummonActivity(world,owner,{creatureId:active.creature.id,evidenceId:'battle:'+ident.wildId,kind:'battle'},now);
    if(xp.ok)sendReadable(owner,active.creature.name+' が戦闘経験値を得た '+xp.awarded+' XP')
   }
  }
  retireSlot(s,slot.id,now,slot.species);save(world,s);
 }catch{console.warn('[lanternmap] ecology death outcome uncertain; no auto retry')}
}

// An NPC sees actual loaded animals, not the complete ecology ledger or unloaded positions.
export function wildlifeFactsFor(d,resident,tick){
 try{
  return loadedWild(d).filter(v=>dist(v.e.location,resident.location)<=12&&canSee(d,resident.location,v.e.location)).slice(0,4).map(v=>{
   const name=v.slot.species==='rekkyu'?'裂穹':'芽蹄';
   return {id:"wild:"+v.wildId+":"+Math.floor(tick/1200),site:v.slot.zone,text:name+"を"+(Math.round(dist(v.e.location,resident.location)))+"m先に実際に見かけた。"+(v.slot.species==="rekkyu"?"街の安全な道を選ぶ必要がある。":"")};
  })
 }catch{return []}
}
