import {sendReadable} from './display_ja.js';
import {updateHealthTag} from "./entity_health_tag.js";
import {publishBattle} from "./battle_display.js";
import {world,system} from '@minecraft/server';
import {oceanReady,oceanWaterSafe,waterClear,playCue} from './ocean.js';
import {typeAt} from './navigation.js';
import {WATER,AIR} from './coast_rules.js';
import {HOME,ENTITY,TAG,RISK,distance,huntArea,pursuitArea,sightSamples,beastArea,goal,riskSpeed,spawnRecord,spawnAllowed,nextSpawn,markDeath,tagOf,chooseTarget,attackChoice,strikeVolume,damageForDifficulty} from './ocean_rules.js';
const KEY='lanternmap:ocean.abyss.v1',dim=()=>world.getDimension('overworld');
const read=()=>spawnRecord(world.getDynamicProperty(KEY));
const save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(KEY,raw);return world.getDynamicProperty(KEY)===raw};
let beast=null,target=null,wind=null,cool=0,health='idle',scanned=-100,lastWarn=-100,lastAttack=null,flash=null;
const hits=new Map(),sightCache=new Map(),vision={calls:0,rays:0,checks:0,cacheHits:0,maxMs:0},over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const play=p=>{try{return over(p.dimension)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const has=(e,t)=>{try{return e.typeId===ENTITY&&e.hasTag(t)}catch{return false}};
const report=(code)=>{if(health!==code){health=code;console.log('[lanternmap] abyss '+code)}};
const point=e=>{try{return e?.location??null}catch{return null}};
function body(d,p){return beastArea(p)&&waterClear(d,p,2.15,3.2)&&WATER.has(typeAt(d,p))}
function line(d,a,b){if(!body(d,a)||!body(d,b))return false;const n=Math.max(1,Math.ceil(distance(a,b)*2));for(let i=1;i<n;i++){const f=i/n;if(!body(d,{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f}))return false}return true}
function visible(d,a,b){const q={x:a.x,y:a.y+1.45,z:a.z},n=Math.ceil(distance(q,b)*1.25);if(n>74)return false;for(let i=1;i<n;i++){const f=i/n,t=typeAt(d,{x:q.x+(b.x-q.x)*f,y:q.y+(b.y-q.y)*f,z:q.z+(b.z-q.z)*f});if(!WATER.has(t)&&t!==AIR)return false}return true}
function playerSees(d,e,a,p,yaw){
 let eye;try{eye=p.getHeadLocation()}catch{eye={...p.location,y:p.location.y+1.4}}
 if(distance(eye,a)>RISK.acquire+8)return false;
 return sightSamples(a,yaw).some(b=>{
  vision.rays++;
  const n=Math.max(1,Math.ceil(distance(eye,b)*1.2));if(n>126)return false;
  const endpoint=typeAt(d,b);if(!WATER.has(endpoint)&&endpoint!==AIR)return false;
  for(let i=1;i<n;i++){vision.checks++;const f=i/n,t=typeAt(d,{x:eye.x+(b.x-eye.x)*f,y:eye.y+(b.y-eye.y)*f,z:eye.z+(b.z-eye.z)*f});if(!WATER.has(t)&&t!==AIR)return false}
  return true
 });
}
function sensed(d,e,a,p,now){
 if(distance(a,p.location)<=RISK.hear)return true;
 let yaw=0;try{yaw=e.getRotation().y}catch{}
 const loc=p.location,c=sightCache.get(p.id);
 const turn=c?Math.abs(((yaw-c.yaw+540)%360)-180):360;
 // At most a 0.3-second sight cache. Exact hit LOS is always rechecked independently.
 if(c&&now-c.at<6&&distance(a,c.beast)<3&&distance(loc,c.player)<2.5&&turn<35){vision.cacheHits++;return c.value}
 const start=Date.now(),value=playerSees(d,e,a,p,yaw);vision.calls++;vision.maxMs=Math.max(vision.maxMs,Date.now()-start);
 sightCache.set(p.id,{at:now,beast:{...a},player:{...loc},yaw,value});return value
}
function canPursue(d,p){return play(p)&&pursuitArea(p.location)&&oceanWaterSafe(p)&&WATER.has(typeAt(d,p.location))}
function eligible(d,p){return play(p)&&huntArea(p.location)&&oceanWaterSafe(p)&&WATER.has(typeAt(d,p.location))&&[[0,0],[-1,0],[1,0],[0,-1],[0,1]].every(([x,z])=>WATER.has(typeAt(d,{x:p.location.x+x,y:-32,z:p.location.z+z})))}
function brake(e){try{const v=e.getVelocity();e.applyImpulse({x:-v.x,y:-v.y,z:-v.z})}catch{}}
function flags(e,a,w,phase=0){try{if(e.getProperty('lanternmap:alert')!==a)e.setProperty('lanternmap:alert',a);if(e.getProperty('lanternmap:windup')!==w)e.setProperty('lanternmap:windup',w);if(e.getProperty('lanternmap:attack_phase')!==phase)e.setProperty('lanternmap:attack_phase',phase)}catch{}}
function orient(e,yaw){try{e.setRotation({x:0,y:yaw})}catch{}}
const phase=(kind,strike=false)=>kind==='bite'?(strike?2:1):(strike?4:3);
function face(e,a,b){try{e.setRotation({x:Math.max(-15,Math.min(15,(a.y-b.y)*3)),y:Math.atan2(a.x-b.x,b.z-a.z)*180/Math.PI})}catch{}}
function move(d,e,to,speed){const a=point(e);if(!a||!body(d,a)){brake(e);report('body_blocked');return false}const dx=to.x-a.x,dy=to.y-a.y,dz=to.z-a.z,n=Math.hypot(dx,dy,dz);if(n<.4){brake(e);return true}
 const v={x:dx/n,y:dy/n,z:dz/n},stride=Math.min(n,Math.max(.45,speed*3+.25)),q={x:a.x+v.x*stride,y:a.y+v.y*stride,z:a.z+v.z*stride};if(!line(d,a,q)){brake(e);return false}
 try{const old=e.getVelocity();const s=Math.min(speed,n/2);e.applyImpulse({x:v.x*s-old.x,y:v.y*s-old.y,z:v.z*s-old.z});face(e,a,to);return true}catch{brake(e);return false}
}
function scan(d,players,now){
 const r=read();if(!r){beast=null;report('corrupt');return}
 const es=d.getEntities({type:ENTITY});const matches=es.filter(e=>has(e,tagOf(r)));
 if(matches.length>1||es.some(e=>!has(e,tagOf(r)))){for(const e of es)brake(e);beast=null;report('identity_conflict');return}
 if(matches.length===1){if(r.phase==='pending'){if(!save({...r,phase:'alive'})){report('readback_failed');return}}else if(r.phase!=='alive'){brake(matches[0]);beast=null;report('identity_conflict');return}beast=matches[0];if(['idle','unobserved','spawn_uncertain','body_blocked'].includes(health))report('alive');return}
 beast=null;
 if(r.phase==='alive'||r.phase==='pending'){report('unobserved');return}
 const observed=players.some(p=>distance(p.location,HOME)<=RISK.acquire);
 if(!spawnAllowed(r,Date.now(),observed,body(d,HOME),es.length))return;
 if(players.some(p=>distance(p.location,HOME)<6))return; // never spawn on top of a player
 const pending=nextSpawn(r);if(!save(pending)){report('readback_failed');return}
 let e;try{e=d.spawnEntity(ENTITY,HOME);e.addTag(tagOf(pending));if(!has(e,tagOf(pending))||!save({...pending,phase:'alive'}))throw Error('spawn readback');beast=e;report('alive')}catch{report('spawn_uncertain');if(e&&!has(e,tagOf(pending)))try{e.remove()}catch{}}
}
function tick(){
 publishBattle("abyss",[]);if(!oceanReady())return;const now=system.currentTick,d=dim();if(now%20===0)for(const [k,v] of hits)if(v<=now)hits.delete(k);let ps=world.getAllPlayers().filter(p=>canPursue(d,p));
 if(!ps.length){if(beast){brake(beast);flags(beast,false,false)}target=null;wind=null;flash=null;lastAttack=null;sightCache.clear();beast=null;return}
 if(now-scanned>=20||!point(beast)){if(now-scanned<15)return;scanned=now;scan(d,ps,now)}
 const e=beast,a=point(e);if(!a)return;
 const pids=new Set(ps.map(p=>p.id));for(const id of sightCache.keys())if(!pids.has(id))sightCache.delete(id);
 const choices=ps.map(p=>({p,id:p.id,pos:p.location,eligible:canPursue(d,p),attackEligible:eligible(d,p),sensed:distance(a,p.location)<=RISK.retain&&(sensed(d,e,a,p,now))}));
 let t=chooseTarget({x:a.x,y:a.y+1.45,z:a.z},choices,target);
 if(!t){if(target)report('return');target=null;wind=null;flash=null;lastAttack=null;flags(e,false,false);const angle=now/300,patrol={x:HOME.x+Math.sin(angle)*7,y:HOME.y+Math.sin(angle*.7),z:HOME.z+Math.cos(angle)*7};if(!move(d,e,patrol,RISK.cruise))move(d,e,HOME,RISK.cruise);return}
 if(target!==t.id){target=t.id;wind=null;flash=null;lastAttack=null;report('pursuit');try{sendReadable(t.p,'遠くの水が震える。潮裂の巨影がこちらに気付いた。岩礁・浅瀬へ！')}catch{};playCue(t.p,'abyss_call',.75);lastWarn=now}
 updateHealthTag(e,"遠潮の巨影");
 publishBattle("abyss",[{player:t.p,key:e.id,entities:[e],warning:wind?.id===t.id?"海面・浅瀬へ！":""}]);
 const los=visible(d,a,t.pos);
 if(flash){if(now<flash.until){brake(e);orient(e,flash.yaw);flags(e,true,false,phase(flash.kind,true));return}flash=null}
 if(wind){
  if(wind.id!==t.id||!t.attackEligible){wind=null;flags(e,true,false)}
  else if(now<wind.due){brake(e);orient(e,wind.yaw);flags(e,true,true,phase(wind.kind));return}
  else{
   const strike=wind;wind=null;lastAttack=strike.kind;cool=now+RISK.cooldown;
   flash={...strike,until:now+6};flags(e,true,false,phase(strike.kind,true));orient(e,strike.yaw);brake(e);
   if((hits.get(t.id)??0)<=now&&visible(d,a,t.p.location)&&eligible(d,t.p)&&strikeVolume(t.p.location,a,strike.yaw,strike.kind)){
    hits.set(t.id,now+60);try{const dmg=damageForDifficulty(world.getDifficulty());if(dmg>0){const ok=t.p.applyDamage(dmg,{cause:'entityAttack',damagingEntity:e});if(ok)console.log('[lanternmap] abyss hit '+strike.kind+' raw '+dmg)}}catch{}
   }return
  }
 }
 flags(e,true,false);
 const f=los&&t.attackEligible?attackChoice(a,t.pos,lastAttack):null;
 if(f&&now>=cool&&(hits.get(t.id)??0)<=now){
  brake(e);orient(e,f.yaw);wind={id:t.id,due:now+(f.kind==='tail'?RISK.tailWind:RISK.wind),...f};flags(e,true,true,phase(f.kind));
  try{sendReadable(t.p,f.kind==='bite'?'巨影が大きな口を開いた！ 逃げろ！':'巨影の尾が迫る！ 逃げろ！')}catch{};playCue(t.p,'abyss_windup',.8);console.log('[lanternmap] abyss windup '+f.kind);return
 }
 if(f){brake(e);return}
 const wanted=goal(t.pos),speed=riskSpeed(t.pos);
 // If the direct approach meets the sea floor or reef, attempt a few bounded local paths
 // rather than immediately swimming back home while the player can still see the creature.
 if(!move(d,e,wanted,speed)){
  const dx=wanted.x-a.x,dz=wanted.z-a.z,n=Math.hypot(dx,dz);
  if(n>1){for(const side of [-1,1]){const q={x:a.x+dx/n*2-dz/n*side*2,y:a.y,z:a.z+dz/n*2+dx/n*side*2};if(move(d,e,q,speed*.68))break}}
 }
 for(const [k,v] of hits)if(v<=now)hits.delete(k)
}
let faultAt=-1000;
system.runInterval(()=>{try{tick()}catch(e){if(system.currentTick-faultAt>200){faultAt=system.currentTick;console.warn('[lanternmap] abyss tick paused '+String(e).slice(0,100))}beast=null;wind=null;target=null}},2);
try{world.afterEvents.entityDie.subscribe(ev=>{try{const r=read(),e=ev.deadEntity;if(!r||!has(e,tagOf(r)))return;const s=markDeath(r,tagOf(r),Date.now());if(s&&save(s)){beast=null;target=null;wind=null;report('cooldown')}}catch{}})}catch{}
export function abyssStatus(){const s=read(),a=point(beast);return {record:s,health,target:!!target,wind:!!wind,attack:wind?.kind??flash?.kind??null,vision:{...vision},phase:a?beast.getProperty('lanternmap:attack_phase'):null,entity:a?{pos:a,hp:beast.getComponent('minecraft:health')?.currentValue,tag:s&&has(beast,tagOf(s))}:null}}
