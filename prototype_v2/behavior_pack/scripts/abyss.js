import {sendReadable} from './display_ja.js';
import {updateHealthTag} from "./entity_health_tag.js";
import {publishBattle} from "./battle_display.js";
import {world,system} from '@minecraft/server';
import {oceanReady,oceanWaterSafe,waterClear,playCue} from './ocean.js';
import {typeAt} from './navigation.js';
import {WATER,AIR} from './coast_rules.js';
import {HOME,ENTITY,TAG,RISK,distance,huntArea,beastArea,goal,riskSpeed,spawnRecord,spawnAllowed,nextSpawn,markDeath,tagOf,chooseTarget,attackAllowed,damageForDifficulty} from './ocean_rules.js';
const KEY='lanternmap:ocean.abyss.v1',dim=()=>world.getDimension('overworld');
const read=()=>spawnRecord(world.getDynamicProperty(KEY));
const save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(KEY,raw);return world.getDynamicProperty(KEY)===raw};
let beast=null,target=null,wind=null,cool=0,health='idle',scanned=-100,lastWarn=-100;
const hits=new Map(),over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const play=p=>{try{return over(p.dimension)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const has=(e,t)=>{try{return e.typeId===ENTITY&&e.hasTag(t)}catch{return false}};
const report=(code)=>{if(health!==code){health=code;console.log('[lanternmap] abyss '+code)}};
const point=e=>{try{return e?.location??null}catch{return null}};
function body(d,p){return beastArea(p)&&waterClear(d,p,2.15,3.2)&&WATER.has(typeAt(d,p))}
function line(d,a,b){if(!body(d,a)||!body(d,b))return false;const n=Math.max(1,Math.ceil(distance(a,b)*2));for(let i=1;i<n;i++){const f=i/n;if(!body(d,{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f}))return false}return true}
function visible(d,a,b){const q={x:a.x,y:a.y+1.45,z:a.z},n=Math.ceil(distance(q,b)*1.25);if(n>55)return false;for(let i=1;i<n;i++){const f=i/n,t=typeAt(d,{x:q.x+(b.x-q.x)*f,y:q.y+(b.y-q.y)*f,z:q.z+(b.z-q.z)*f});if(!WATER.has(t)&&t!==AIR)return false}return true}
function eligible(d,p){return play(p)&&huntArea(p.location)&&oceanWaterSafe(p)&&WATER.has(typeAt(d,p.location))&&[[0,0],[-1,0],[1,0],[0,-1],[0,1]].every(([x,z])=>WATER.has(typeAt(d,{x:p.location.x+x,y:-32,z:p.location.z+z})))}
function brake(e){try{const v=e.getVelocity();e.applyImpulse({x:-v.x,y:-v.y,z:-v.z})}catch{}}
function flags(e,a,w){try{e.setProperty('lanternmap:alert',a);e.setProperty('lanternmap:windup',w)}catch{}}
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
 const observed=players.some(p=>distance(p.location,HOME)<=37);
 if(!spawnAllowed(r,Date.now(),observed,body(d,HOME),es.length))return;
 if(players.some(p=>distance(p.location,HOME)<6))return; // never spawn on top of a player
 const pending=nextSpawn(r);if(!save(pending)){report('readback_failed');return}
 let e;try{e=d.spawnEntity(ENTITY,HOME);e.addTag(tagOf(pending));if(!has(e,tagOf(pending))||!save({...pending,phase:'alive'}))throw Error('spawn readback');beast=e;report('alive')}catch{report('spawn_uncertain');if(e&&!has(e,tagOf(pending)))try{e.remove()}catch{}}
}
function tick(){
 publishBattle("abyss",[]);if(!oceanReady())return;const now=system.currentTick,d=dim();if(now%20===0)for(const [k,v] of hits)if(v<=now)hits.delete(k);let ps=world.getAllPlayers().filter(p=>play(p)&&huntArea(p.location)&&oceanWaterSafe(p));
 if(!ps.length){if(beast){brake(beast);flags(beast,false,false)}target=null;wind=null;beast=null;return}
 if(now-scanned>=20||!point(beast)){if(now-scanned<15)return;scanned=now;scan(d,ps,now)}
 const e=beast,a=point(e);if(!a)return;
 const choices=ps.map(p=>({p,id:p.id,pos:p.location,eligible:eligible(d,p),sensed:visible(d,a,p.location)||distance(a,p.location)<=RISK.hear}));
 let t=chooseTarget({x:a.x,y:a.y+1.45,z:a.z},choices,target);
 if(!t){if(target)report('return');target=null;wind=null;flags(e,false,false);const angle=now/300,patrol={x:HOME.x+Math.sin(angle)*7,y:HOME.y+Math.sin(angle*.7),z:HOME.z+Math.cos(angle)*7};if(!move(d,e,patrol,RISK.cruise))move(d,e,HOME,RISK.cruise);return}
 if(target!==t.id){target=t.id;wind=null;report('pursuit');try{sendReadable(t.p,'遠くの水が震える。潮裂の巨影がこちらに気付いた。岩礁・浅瀬へ！')}catch{};playCue(t.p,'abyss_call',.75);lastWarn=now}
 updateHealthTag(e,"遠潮の巨影");
 publishBattle("abyss",[{player:t.p,key:e.id,entities:[e],warning:wind?.id===t.id?"海面・浅瀬へ！":""}]);
 flags(e,true,!!wind);
 const los=visible(d,a,t.pos),canHit=attackAllowed(t.pos,a,los,t.eligible);
 if(wind){
  if(wind.id!==t.id||!canHit){wind=null;flags(e,true,false)}
  else if(now<wind.due){brake(e);face(e,a,t.pos);return}
  else{
   wind=null;flags(e,true,false);cool=now+RISK.cooldown;
   if((hits.get(t.id)??0)<=now&&attackAllowed(t.p.location,a,visible(d,a,t.p.location),eligible(d,t.p))){
    hits.set(t.id,now+150);try{const d=damageForDifficulty(world.getDifficulty());if(d>0){const ok=t.p.applyDamage(d,{cause:'entityAttack',damagingEntity:e});if(ok)console.log('[lanternmap] abyss hit raw '+d)}}catch{}
   }return
  }
 }
 if(canHit&&now>=cool&&(hits.get(t.id)??0)<=now){
  brake(e);face(e,a,t.pos);wind={id:t.id,due:now+RISK.wind};flags(e,true,true);
  try{sendReadable(t.p,'巨影が身を反らす！ 今すぐ横へ逃げろ。')}catch{};playCue(t.p,'abyss_windup',.8);console.log('[lanternmap] abyss windup');return
 }
 if(canHit){brake(e);face(e,a,t.pos);return}
 const wanted=goal(t.pos);if(!move(d,e,wanted,riskSpeed(t.pos)))move(d,e,HOME,RISK.cruise)
 for(const [k,v] of hits)if(v<=now)hits.delete(k)
}
let faultAt=-1000;
system.runInterval(()=>{try{tick()}catch(e){if(system.currentTick-faultAt>200){faultAt=system.currentTick;console.warn('[lanternmap] abyss tick paused '+String(e).slice(0,100))}beast=null;wind=null;target=null}},2);
try{world.afterEvents.entityDie.subscribe(ev=>{try{const r=read(),e=ev.deadEntity;if(!r||!has(e,tagOf(r)))return;const s=markDeath(r,tagOf(r),Date.now());if(s&&save(s)){beast=null;target=null;wind=null;report('cooldown')}}catch{}})}catch{}
export function abyssStatus(){const s=read(),a=point(beast);return {record:s,health,target:!!target,wind:!!wind,entity:a?{pos:a,hp:beast.getComponent('minecraft:health')?.currentValue,tag:s&&has(beast,tagOf(s))}:null}}
