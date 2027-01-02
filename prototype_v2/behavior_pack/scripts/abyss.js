import {combatants,currentCombatant,hitCombatant,combatMetrics} from './combat_targets.js';
import {sendReadable} from './display_ja.js';
import {updateHealthTag} from "./entity_health_tag.js";
import {publishBattle} from "./battle_display.js";
import {world,system} from '@minecraft/server';
import {oceanReady,oceanWaterSafe,waterClear,playCue} from './ocean.js';
import {typeAt} from './navigation.js';
import {WATER,AIR} from './coast_rules.js';
import {HOME,ENTITY,TAG,RISK,distance,huntArea,pursuitArea,sightSamples,beastArea,goal,riskSpeed,pursuitYaw,headingAlignment,detourGoals,spawnRecord,spawnAllowed,nextSpawn,markDeath,tagOf,chooseTarget,attackChoice,strikeVolume,damageForDifficulty} from './ocean_rules.js';
const KEY='lanternmap:ocean.abyss.v1',dim=()=>world.getDimension('overworld');
const read=()=>spawnRecord(world.getDynamicProperty(KEY));
const save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(KEY,raw);return world.getDynamicProperty(KEY)===raw};
let targetKind=null;
let beast=null,target=null,wind=null,cool=0,health='idle',scanned=-100,lastWarn=-100,lastAttack=null,flash=null,lastSeen=null,detour=null,lastMotion=null;
const steering={direct:0,detours:0,blocked:0,recovery:0,headingSamples:0,headingMin:1,headingTotal:0,retainedOcclusion:0,maxTickMs:0,ticks:0,over10:0};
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
function wetCombatant(d,t){try{return currentCombatant(t,d)&&pursuitArea(t.e.location)&&WATER.has(typeAt(d,t.e.location))&&(t.kind==='player'?canPursue(d,t.e):true)}catch{return false}}
function attackableCombatant(d,t){if(!wetCombatant(d,t))return false;const q=t.e.location;if(t.kind==='player')return eligible(d,t.e);return huntArea(q)&&[[0,0],[-1,0],[1,0],[0,-1],[0,1]].every(([x,z])=>WATER.has(typeAt(d,{x:q.x+x,y:-32,z:q.z+z})))}

function brake(e){try{const v=e.getVelocity();e.applyImpulse({x:-v.x,y:-v.y,z:-v.z})}catch{}}
function flags(e,a,w,phase=0){try{if(e.getProperty('lanternmap:alert')!==a)e.setProperty('lanternmap:alert',a);if(e.getProperty('lanternmap:windup')!==w)e.setProperty('lanternmap:windup',w);if(e.getProperty('lanternmap:attack_phase')!==phase)e.setProperty('lanternmap:attack_phase',phase)}catch{}}
function orient(e,yaw){try{e.setRotation({x:0,y:yaw})}catch{}}
const phase=(kind,strike=false)=>kind==='bite'?(strike?2:1):(strike?4:3);
function face(e,a,b){try{e.setRotation({x:Math.max(-15,Math.min(15,(a.y-b.y)*3)),y:pursuitYaw(a,b)})}catch{}}
function observeHeading(e,a,now){if(lastMotion?.id!==e.id||now-lastMotion.at>6)return;const score=headingAlignment(lastMotion.yaw,a.x-lastMotion.pos.x,a.z-lastMotion.pos.z);if(score!==null){steering.headingSamples++;steering.headingMin=Math.min(steering.headingMin,score);steering.headingTotal+=score}}
function rememberHeading(e,a,now){try{lastMotion={id:e.id,pos:{...a},yaw:e.getRotation().y,at:now}}catch{lastMotion=null}}
function move(d,e,to,speed){const a=point(e);if(!a||!body(d,a)){brake(e);report('body_blocked');return false}const dx=to.x-a.x,dy=to.y-a.y,dz=to.z-a.z,n=Math.hypot(dx,dy,dz);if(n<.4){brake(e);return true}
 const v={x:dx/n,y:dy/n,z:dz/n},stride=Math.min(n,Math.max(.45,speed*3+.25)),q={x:a.x+v.x*stride,y:a.y+v.y*stride,z:a.z+v.z*stride};if(!line(d,a,q)){brake(e);return false}
 try{const old=e.getVelocity();const s=Math.min(speed,n/2);e.applyImpulse({x:v.x*s-old.x,y:v.y*s-old.y,z:v.z*s-old.z});face(e,a,to);rememberHeading(e,a,system.currentTick);return true}catch{brake(e);return false}
}
function deficit(d,q){
 if(!q||!WATER.has(typeAt(d,q)))return null;
 const outside=Math.hypot(Math.max(-22-q.x,q.x-37,0),Math.max(-43-q.y,q.y+28.8,0),Math.max(-196-q.z,q.z+162,0));
 if(outside>4)return null;let problems=outside*64;const top=Math.floor(q.y+3.2-.01);
 for(const dx of [-2.15,2.15])for(const dz of [-2.15,2.15])for(let y=Math.floor(q.y);y<=top;y++){
  const t=typeAt(d,{x:q.x+dx,y,z:q.z+dz});if(t===null||t===undefined)return null;if(!WATER.has(t)&&!(y>=-24&&t===AIR))problems++
 }
 return problems
}
function recoverBody(d,e,a){
 const before=deficit(d,a);if(!before){brake(e);return false}
 for(const [x,y,z] of [[0,-1,0],[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]]){
  const q={x:a.x+x*1.25,y:a.y+y*1.25,z:a.z+z*1.25},m={x:a.x+x*.5,y:a.y+y*.5,z:a.z+z*.5},mid=deficit(d,m),end=deficit(d,q);
  if(mid===null||end===null||mid>before||end>=before)continue;
  try{const old=e.getVelocity();e.applyImpulse({x:x*.28-old.x,y:y*.38-old.y,z:z*.28-old.z});face(e,a,q);rememberHeading(e,a,system.currentTick);steering.recovery++;return true}catch{}
 }
 brake(e);return false
}
function steer(d,e,a,wanted,speed,now){
 if(move(d,e,wanted,speed)){steering.direct++;detour=null;return true}
 if(detour&&now<detour.until&&distance(wanted,detour.target)<5&&move(d,e,detour.point,speed*.78)){steering.detours++;return true}
 // Bound the more expensive search to once per 6 ticks, direct motion remains responsive.
 if(detour&&now<detour.retry){steering.blocked++;return false}
 detour={target:{...wanted},point:null,until:0,retry:now+6};
 for(const q of detourGoals(a,wanted))if(move(d,e,q,speed*.78)){detour={target:{...wanted},point:q,until:now+10,retry:now+6};steering.detours++;return true}
 steering.blocked++;return false
}
function scan(d,players,now){
 const r=read();if(!r){beast=null;report('corrupt');return}
 const es=d.getEntities({type:ENTITY});const matches=es.filter(e=>has(e,tagOf(r)));
 if(matches.length>1||es.some(e=>!has(e,tagOf(r)))){for(const e of es)brake(e);beast=null;report('identity_conflict');return}
 if(matches.length===1){if(r.phase==='pending'){if(!save({...r,phase:'alive'})){report('readback_failed');return}}else if(r.phase!=='alive'){brake(matches[0]);beast=null;report('identity_conflict');return}beast=matches[0];if(['idle','unobserved','spawn_uncertain'].includes(health))report('alive');return}
 beast=null;
 if(r.phase==='alive'||r.phase==='pending'){report('unobserved');return}
 const observed=players.some(p=>distance(p.location,HOME)<=RISK.acquire);
 if(!spawnAllowed(r,Date.now(),observed,body(d,HOME),es.length))return;
 if(players.some(p=>distance(p.location,HOME)<6))return; // never spawn on top of a player
 const pending=nextSpawn(r);if(!save(pending)){report('readback_failed');return}
 let e;try{e=d.spawnEntity(ENTITY,HOME);e.addTag(tagOf(pending));if(!has(e,tagOf(pending))||!save({...pending,phase:'alive'}))throw Error('spawn readback');beast=e;report('alive')}catch{report('spawn_uncertain');if(e&&!has(e,tagOf(pending)))try{e.remove()}catch{}}
}
function tick(){
 publishBattle("abyss",[]);if(!oceanReady())return;const now=system.currentTick,d=dim();if(now%20===0)for(const [k,v] of hits)if(v<=now)hits.delete(k);const ps=world.getAllPlayers().filter(p=>play(p)&&(pursuitArea(p.location)||distance(p.location,HOME)<=RISK.retain+18));
 const wet=combatants(d,ps).filter(t=>wetCombatant(d,t));
 if(!wet.length){if(beast){brake(beast);flags(beast,false,false)}target=null;targetKind=null;wind=null;flash=null;lastAttack=null;lastSeen=null;detour=null;lastMotion=null;sightCache.clear();beast=null;return}
 if(now-scanned>=20||!point(beast)){if(now-scanned<15)return;scanned=now;scan(d,wet.map(t=>t.e),now)}
 const e=beast,a=point(e);if(!a)return;observeHeading(e,a,now);if(!body(d,a)){wind=null;flash=null;flags(e,!!target,false);recoverBody(d,e,a);report('body_blocked');return}
 const pids=new Set(wet.map(t=>t.id));for(const id of sightCache.keys())if(!pids.has(id))sightCache.delete(id);
 const choices=wet.map(t=>({...t,p:t.owner,pos:t.e.location,eligible:wetCombatant(d,t),attackEligible:attackableCombatant(d,t),sensed:distance(a,t.e.location)<=RISK.retain&&(t.kind==='player'?sensed(d,e,a,t.e,now):distance(a,t.e.location)<=RISK.hear||visible(d,a,t.e.location)),retainable:t.id===target&&lastSeen?.id===t.id&&now-lastSeen.at<=60}));
 let t=chooseTarget({x:a.x,y:a.y+1.45,z:a.z},choices,target);
 if(!t){if(target)report('return');target=null;targetKind=null;lastSeen=null;detour=null;wind=null;flash=null;lastAttack=null;flags(e,false,false);const angle=now/300,patrol={x:HOME.x+Math.sin(angle)*7,y:HOME.y+Math.sin(angle*.7),z:HOME.z+Math.cos(angle)*7};if(!move(d,e,patrol,RISK.cruise))move(d,e,HOME,RISK.cruise);return}
 if(target!==t.id){target=t.id;targetKind=t.kind;lastSeen=null;detour=null;wind=null;flash=null;lastAttack=null;report('pursuit');try{sendReadable(t.p,t.kind==='summon'?'相棒が巨影に狙われている！ 笛で帰還させよう。':'遠くの水が震える。潮裂の巨影がこちらに気付いた。岩礁・浅瀬へ！')}catch{};playCue(t.p,'abyss_call',.75);lastWarn=now}
 if(health==='body_blocked')report('pursuit');
 if(t.sensed)lastSeen={id:t.id,at:now,pos:{...t.pos}};else steering.retainedOcclusion++;
 updateHealthTag(e,"遠潮の巨影");
 publishBattle("abyss",[{player:t.p,key:e.id,entities:[e],warning:wind?.id===t.id?(t.kind==="summon"?"相棒を帰還させよう！":"海面・浅瀬へ！"):""}]);
 const los=visible(d,a,t.pos);
 if(flash){if(now<flash.until){brake(e);orient(e,flash.yaw);flags(e,true,false,phase(flash.kind,true));return}flash=null}
 if(wind){
  if(wind.id!==t.id||!t.attackEligible){wind=null;flags(e,true,false)}
  else if(now<wind.due){brake(e);orient(e,wind.yaw);flags(e,true,true,phase(wind.kind));return}
  else{
   const strike=wind;wind=null;lastAttack=strike.kind;cool=now+RISK.cooldown;
   flash={...strike,until:now+6};flags(e,true,false,phase(strike.kind,true));orient(e,strike.yaw);brake(e);
   if((hits.get(t.id)??0)<=now&&attackableCombatant(d,t)&&strikeVolume(t.e.location,a,strike.yaw,strike.kind)){
    // Revalidate canonical manifestation, world and living owner at strike time.
    const dmg=damageForDifficulty(world.getDifficulty()),ok=hitCombatant('abyss',d,e,t,dmg,{reach:12,inside:()=>attackableCombatant(d,t),sight:(from,to)=>visible(d,from,to)&&strikeVolume(to,from,strike.yaw,strike.kind)});
    if(ok){hits.set(t.id,now+60);console.log('[lanternmap] abyss hit '+strike.kind+' '+t.kind+' raw '+dmg)}
   }return
  }
 }
 flags(e,true,false);
 const f=los&&t.attackEligible?attackChoice(a,t.pos,lastAttack):null;
 if(f&&now>=cool&&(hits.get(t.id)??0)<=now){
  brake(e);orient(e,f.yaw);wind={id:t.id,due:now+(f.kind==='tail'?RISK.tailWind:RISK.wind),...f};flags(e,true,true,phase(f.kind));
  try{sendReadable(t.p,t.kind==='summon'?'巨影が相棒を狙っている！ すぐに帰還させよう。':f.kind==='bite'?'巨影が大きな口を開いた！ 逃げろ！':'巨影の尾が迫る！ 逃げろ！')}catch{};playCue(t.p,'abyss_windup',.8);console.log('[lanternmap] abyss windup '+f.kind);return
 }
 if(f){brake(e);face(e,a,t.pos);return}
 const wanted=goal(t.sensed?t.pos:lastSeen?.pos??t.pos),speed=riskSpeed(t.pos);
 steer(d,e,a,wanted,speed,now);
 for(const [k,v] of hits)if(v<=now)hits.delete(k)
}
let faultAt=-1000;
system.runInterval(()=>{const start=Date.now();try{tick()}catch(e){if(system.currentTick-faultAt>200){faultAt=system.currentTick;console.warn('[lanternmap] abyss tick paused '+String(e).slice(0,100))}beast=null;wind=null;target=null;targetKind=null;lastSeen=null;detour=null;lastMotion=null}finally{const ms=Date.now()-start;steering.ticks++;steering.maxTickMs=Math.max(steering.maxTickMs,ms);if(ms>10)steering.over10++}},2);
try{world.afterEvents.entityDie.subscribe(ev=>{try{const r=read(),e=ev.deadEntity;if(!r||!has(e,tagOf(r)))return;const s=markDeath(r,tagOf(r),Date.now());if(s&&save(s)){beast=null;target=null;targetKind=null;wind=null;report('cooldown')}}catch{}})}catch{}
export function abyssStatus(){const s=read(),a=point(beast);return {record:s,health,target:!!target,targetKind:targetKind,combat:combatMetrics().abyss??null,wind:!!wind,attack:wind?.kind??flash?.kind??null,vision:{...vision},steering:{...steering},phase:a?beast.getProperty('lanternmap:attack_phase'):null,entity:a?{pos:a,rotation:beast.getRotation(),velocity:beast.getVelocity(),hp:beast.getComponent('minecraft:health')?.currentValue,tag:s&&has(beast,tagOf(s))}:null}}
