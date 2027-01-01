import {world,system} from '@minecraft/server';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {bodyClear,canSee,nextMotion,stopMotion,typeAt} from './navigation.js';
import {activeCompanion} from './trial_rules.js';
import {companionOwnerFor} from './summon_game.js';
import {combatants,hitCombatant,living} from './combat_targets.js';
import {publishBattle} from './battle_display.js';
import {sendReadable,readableActionBar} from './display_ja.js';
import {viewContains} from './erasure_scene_rules.js';
import {SPAWN,ZONE,ROLL_MS,GRACE_MS,inRareZone,roadEscape,night,rareState,canRoll,rollHit,reserveRare,coolRare,rareTag,rareKey,rareReceipt,warnRare,markRare} from './rare_encounter_rules.js';
const N='lanternmap:',TYPE=N+'dusk_maw',KEY=N+'rare.northwood.v1',dim=()=>world.getDimension('overworld'),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const read=()=>rareState(world.getDynamicProperty(KEY)),save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(KEY,raw);return world.getDynamicProperty(KEY)===raw};
const receipts=p=>{const k=rareKey(p.name);return k?rareReceipt(world.getDynamicProperty(k),p.name):null};
function saveReceipt(p,r){if(!r)return false;const k=rareKey(p.name),raw=JSON.stringify(r);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}
const mark=(p,s,k)=>{const a=receipts(p),b=markRare(a,s.gen,k);return !!b&&(a===b||saveReceipt(p,b))};
const valid=p=>{try{return groundMode(p)&&p.dimension.id===dim().id&&living(p)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const clear=(d,q)=>inRareZone(q)&&bodyClear(d,q,.39)&&[[-.39,-.39],[-.39,.39],[.39,-.39],[.39,.39]].every(([x,z])=>['lanternmap:ground','lanternmap:moss'].includes(typeAt(d,{x:q.x+x,y:-58,z:q.z+z})));
const observed=d=>[322.5,325.5].every(x=>[-250.5,-243.5].every(z=>typeAt(d,{x,y:-57,z})!==null));
const actuals=d=>d.getEntities({type:TYPE,location:SPAWN,maxDistance:30});
const hasBond=p=>{try{const a=activeCompanion(world,p,18,false);return !!a&&companionOwnerFor(a.entity)?.id===p.id}catch{return false}};
let current=null,health='idle',absentSince=0,emptySince=0,attack=null,lastHit=0;const stats={rolls:0,spawns:0,warnings:0,hits:0,escapes:0,defeats:0,retire:0};
function status(v){if(health!==v){health=v;console.log('[lanternmap] rare encounter '+v)}}
function witness(p,e){try{return canSee(p.dimension,p.location,e.location)&&viewContains(p.location,p.getViewDirection(),e.location)&&distance(p.location,e.location)<=10}catch{return false}}
function warn(p,s){const r=receipts(p),n=warnRare(r,s.gen,Date.now());if(!n)return false;if(r?.gen===s.gen)return true;if(!saveReceipt(p,n))return false;stats.warnings++;sendReadable(p,'森の奥から低いうなり声が聞こえる。自然のヌシが相棒に気づいた！ 北の街道へ逃げられる。');try{p.playSound('mob.wolf.growl',{volume:1,pitch:.65})}catch{}return true}
function eligible(p){return valid(p)&&inRareZone(p.location)&&hasBond(p)}
function retire(s,e,d,now){if(e){stopMotion(e);e.remove();return}if(observed(d)&&save(coolRare(s,now))){stats.retire++;current=null;status('cooldown')}}
function scan(){
 if(!groundTileReady('northwood_03'))return;
 const d=dim(),ps=world.getAllPlayers().filter(valid),near=ps.filter(p=>distance(p.location,SPAWN)<28);if(!near.length)return;
 const s=read();if(!s){status('corrupt');return}
 if(!observed(d)){status('unloaded');return}
 const es=actuals(d),match=es.filter(e=>e.hasTag(rareTag(s.gen)));if(es.length>1||es.some(e=>!match.includes(e))){current=null;status('identity conflict');return}
 const e=match[0],now=Date.now(),candidates=near.filter(eligible);
 if(['idle','cooldown'].includes(s.phase)){
  current=null;if(e){status('unexpected entity');return}
  if(!bodyClear(d,{x:323.5,y:-57,z:-251.5})||typeAt(d,{x:323.5,y:-58,z:-251.5})!==N+'path'||!canRoll(s,now,world.getTimeOfDay(),candidates.some(p=>distance(p.location,SPAWN)>=4&&distance(p.location,SPAWN)<=8))||!clear(d,SPAWN)||d.getEntities({location:SPAWN,maxDistance:2}).length)return;
  // One persisted roll per region per interval, not per player or per tick.
  if(!save({...s,nextAt:now+ROLL_MS}))return;stats.rolls++;
  if(!rollHit(Math.random()))return;
  const n=reserveRare(s,now);if(!save(n))return;const actor=d.spawnEntity(TYPE,SPAWN);actor.addTag(rareTag(n.gen));if(!actor.hasTag(rareTag(n.gen))){actor.remove();return}
  actor.nameTag='ヨイカムイ';stats.spawns++;if(!save({...n,phase:'active'}))return;current={e:actor,gen:n.gen};for(const p of candidates)warn(p,n);return
 }
 if(s.phase==='reserved'){if(e){if(!save({...s,phase:'active'}))return;current={e,gen:s.gen}}else if(now-s.started>10000)save(coolRare(s,now));return}
 if(s.phase==='retiring'){retire(s,e,d,now);return}
 if(!e){current=null;if(!absentSince)absentSince=now;if(now-absentSince>3000)save({...s,phase:'retiring'});return}absentSince=0;current={e,gen:s.gen};
 // Players must actually enter the safe, surveyed road; being offline or far away is not an escape proof.
 for(const p of near)if(roadEscape(p.location)&&typeAt(d,{...p.location,y:p.location.y-1})===N+'path'){const r=receipts(p);if(r?.gen===s.gen&&r.seen&&!r.escaped&&!r.defeated&&mark(p,s,'escaped')){stats.escapes++;sendReadable(p,'街道に戻り、ヌシの縄張りから逃げ切った。')}}
 for(const p of candidates)if(warn(p,s)&&witness(p,e))mark(p,s,'seen');
 if(candidates.length)emptySince=0;else if(!emptySince)emptySince=now;
 if(now>=s.expires||emptySince&&now-emptySince>=5000||!inRareZone(e.location)){if(save({...s,phase:'retiring'})){current=null;attack=null;retire(s,e,d,now)}return}
 status('active')
}
system.runInterval(()=>{try{scan()}catch(e){status('scan failed '+String(e).slice(0,70))}},20);
function motion(){
 const s=read(),e=current?.e,d=dim(),now=Date.now();if(!s||s.phase!=='active'||current?.gen!==s.gen||!living(e)||!inRareZone(e.location)){publishBattle('rare',[]);return}
 const ps=world.getAllPlayers().filter(eligible).filter(p=>{const r=receipts(p);return r?.gen===s.gen&&now-r.warnedAt>=GRACE_MS});const ts=combatants(d,ps).filter(t=>inRareZone(t.pos)&&canSee(d,e.location,t.pos));
 publishBattle('rare',ps.filter(p=>receipts(p)?.seen).map(p=>({player:p,key:'northwood-'+s.gen,entities:[e],warning:attack?'かみつき注意':''})));
 if(!ts.length){attack=null;try{e.setProperty(N+'warning',false)}catch{}stopMotion(e);return}
 let t=attack?ts.find(t=>t.id===attack.id):ts.sort((a,b)=>(a.kind==='summon'?0:1)-(b.kind==='summon'?0:1)||distance(a.pos,e.location)-distance(b.pos,e.location))[0];
 if(attack){stopMotion(e);if(now<attack.until)return;attack=null;lastHit=now;try{e.setProperty(N+'warning',false)}catch{};if(t&&hitCombatant('dusk_maw',d,e,t,5,{reach:2.3,inside:inRareZone,sight:(x,y)=>canSee(d,x,y)}))stats.hits++;return}
 if(!t){stopMotion(e);return}
 const a=e.location,n=distance(a,t.pos);
 if(n<=2.3){stopMotion(e);if(now-lastHit>=2300){attack={id:t.id,until:now+700};e.setProperty(N+'warning',true);readableActionBar(t.owner,'ヨイカムイが口を開いた！')}return}
 const step={x:a.x+(t.pos.x-a.x)/n*Math.min(.5,n),y:a.y,z:a.z+(t.pos.z-a.z)/n*Math.min(.5,n)};
 if(clear(d,step)&&nextMotion(e,d,t.pos).ok)return;stopMotion(e)
}
system.runInterval(()=>{try{motion()}catch{publishBattle('rare',[])}},4);
export function rareHostiles(d){const s=read(),e=current?.e;return s?.phase==='active'&&current?.gen===s.gen&&Date.now()-s.started>=GRACE_MS&&living(e)&&e.dimension.id===d.id&&inRareZone(e.location)?[{e,wildId:rareTag(s.gen),slot:{species:'dusk_maw'}}]:[]}
world.afterEvents.entityDie.subscribe(ev=>{try{const e=ev.deadEntity,s=read();if(e.typeId!==TYPE||s?.phase!=='active'||!e.hasTag(rareTag(s.gen))||current?.e.id!==e.id)return;
 if(!save(coolRare(s,Date.now())))return;current=null;stats.defeats++;const killer=ev.damageSource?.damagingEntity,p=killer?.typeId==='minecraft:player'?killer:killer?companionOwnerFor(killer):null;if(p&&valid(p)&&mark(p,s,'defeated'))sendReadable(p,'自然のヌシをしりぞけた。ヨイカムイは召喚獣にはできない。');
}catch{}});
export function rareSummary(p){const r=receipts(p);return r?.seenCount?'\n北の森：ヨイカムイ遭遇 '+r.seenCount+'｜逃走 '+r.escapeCount+'｜撃退 '+r.defeatCount:''}
export function rareStatus(){const d=dim(),s=read();return {state:s,health,stats:{...stats},entities:actuals(d).map(e=>({id:e.id,loc:e.location,hp:e.getComponent('minecraft:health')?.currentValue,tags:e.getTags()}))}}
