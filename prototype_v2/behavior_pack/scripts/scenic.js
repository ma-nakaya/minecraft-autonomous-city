import {world,system} from "@minecraft/server";
import {typeAt} from "./navigation.js";
import {SKY_ZONES,SKY_CAP,activeAt,slotTag,inFlight,course,steer,chunkSamples,distance} from "./scenic_rules.js";
const AIR=new Set(["minecraft:air","minecraft:cave_air","minecraft:void_air"]),over=p=>["overworld","minecraft:overworld"].includes(p.dimension?.id),dim=()=>world.getDimension("overworld");
const slots=new Map(),lastScan=new Map(),lastEmpty=new Map(),lastSeen=new Map(),stats={spawn:0,fade:0,blocked:0,errors:0,conflicts:0};
let observerCount=0;
const nearby=(z,p)=>over(p)&&p.location.y>49&&distance(p.location,z.center)<52;
const parts=z=>chunkSamples(z).every(p=>typeAt(dim(),p)!=null);
function clear(p,z){if(!inFlight(z,p))return false;const d=dim(),r=z.count===1?1.4:.8;
 return [[0,0],[-r,0],[r,0],[0,-r],[0,r],[-r,-r],[r,r],[-r,r],[r,-r]].every(([x,w])=>[0,.8,-.4].every(y=>AIR.has(typeAt(d,{x:p.x+x,y:p.y+y,z:p.z+w}))))}
function stop(e){try{const v=e.getVelocity();e.applyImpulse({x:-v.x,y:-v.y,z:-v.z})}catch{}}
function fade(e,tag){try{if(e.isValid&&e.hasTag(tag)){e.remove();stats.fade++;return true}}catch{}return false}
function scan(z,t,active){
 const d=dim(),all=d.getEntities({type:z.type,location:z.center,maxDistance:45});
 const knownTags=Array.from({length:z.count},(_,i)=>slotTag(z,i)),byTag=new Map(knownTags.map(key=>[key,all.filter(e=>e.hasTag(key))]));
 const loaded=parts(z),unknown=all.some(e=>!knownTags.some(tag=>e.hasTag(tag)));lastScan.set(z.id,t);
 if(unknown){stats.conflicts++;return}
 for(let i=0;i<z.count;i++){
  const key=slotTag(z,i),matches=byTag.get(key);
  if(matches.length>1){stats.conflicts++;for(const e of matches)stop(e);slots.delete(key);continue}
  if(matches.length===1){slots.set(key,matches[0]);if(active){lastSeen.set(key,t);lastEmpty.delete(key)}else if(t-(lastSeen.get(key)??lastEmpty.get(key)??t)>=100){if(fade(matches[0],key)){slots.delete(key);lastEmpty.set(key,t)}}else if(!lastSeen.has(key)&&!lastEmpty.has(key))lastEmpty.set(key,t);continue}
  slots.delete(key);
  // An unloaded region never proves absence. Persistent slot tags are rediscovered after restart.
  if(!loaded||!active)continue;
  if(!lastEmpty.has(key)){lastEmpty.set(key,t);continue}
  if(t-lastEmpty.get(key)<40)continue;
  const p=course(z,i,t);if(!clear(p,z)||all.some(e=>{try{return e.isValid&&distance(e.location,p)<1.1}catch{return false}}))continue;
  try{const e=d.spawnEntity(z.type,p);e.addTag(key);if(!e.hasTag(key)){e.remove();continue}slots.set(key,e);lastSeen.set(key,t);lastEmpty.delete(key);stats.spawn++}catch{stats.errors++}
 }
}
function tick(){
 if(world.getDynamicProperty("lanternmap:initialized_v2")!==true)return;
 const t=system.currentTick,time=world.getTimeOfDay(),players=world.getAllPlayers();observerCount=players.length;
 for(const z of SKY_ZONES){
  const observed=players.some(p=>nearby(z,p)),active=activeAt(z,time)&&observed;
  // Scan fixed slots even without players only if a known entity needs retirement.
  if(t-(lastScan.get(z.id)??-100)>=20&&(active||Array.from({length:z.count},(_,i)=>slotTag(z,i)).some(k=>slots.has(k))||players.some(p=>nearby(z,p))||t-(lastScan.get(z.id)??-100)>=100))scan(z,t,active);
  for(let i=0;i<z.count;i++){
   const key=slotTag(z,i),e=slots.get(key);if(!e)continue;
   try{
    if(!e.isValid){slots.delete(key);continue}
    if(!observed){stop(e);continue}
    if(active)lastSeen.set(key,t);const p=e.location;if(!inFlight(z,p)){stop(e);if(parts(z)&&fade(e,key)){slots.delete(key);lastEmpty.set(key,t)}continue}
    const goal=course(z,i,t),v=steer(p,goal,z.speed),q={x:p.x+v.x*5,y:p.y+v.y*5,z:p.z+v.z*5};
    if(!clear(p,z)||!clear({x:(p.x+q.x)/2,y:(p.y+q.y)/2,z:(p.z+q.z)/2},z)||!clear(q,z)){stop(e);stats.blocked++;continue}
    const old=e.getVelocity();e.applyImpulse({x:v.x-old.x,y:v.y-old.y,z:v.z-old.z});if(Math.hypot(v.x,v.z)>.02)e.setRotation({x:0,y:Math.atan2(-v.x,v.z)*180/Math.PI});
   }catch{stats.errors++;slots.delete(key)}
  }
 }
}
system.runInterval(()=>{try{tick()}catch{stats.errors++}},4);
export function scenicStatus(){return {time:world.getTimeOfDay(),players:observerCount,cap:SKY_CAP,stats:{...stats},entities:[...slots.entries()].flatMap(([slot,e])=>{try{return e.isValid?[{slot,type:e.typeId,pos:e.location,hp:e.getComponent("minecraft:health").currentValue,velocity:e.getVelocity()}]:[]}catch{return []}})}}
export function scenicSummary(p){if(!over(p)||p.location.y<49)return "";return "\n空の生き物：雲燕は昼に灯里の上空、夕帆魚は夕暮れに東の草地上空を回遊。どちらも観察専用で捕獲できません。"}
