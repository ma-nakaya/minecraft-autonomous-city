import {world,system} from '@minecraft/server';
import {MINE_PLAN as P} from './mine_plan.js';
import {mineReady,markMineDefeat} from './mine_site.js';
import {slotRecord,spawnDecision,prepareSpawn,retired} from './east_rules.js';
import {mineTag,zoneContains,distance,initialAttack,mineAttack,fleePoint} from './mine_wildlife_rules.js';
import {bodyClear,canSee,nextMotion,stopMotion,planWalk} from './navigation.js';
import {combatants,selectCombatant,hitCombatant,combatTell,living} from './combat_targets.js';
import {companionOwnerFor} from './summon_game.js';
import {getActiveSummon,recordSummonActivity,recordDefeatProof} from './summon_ledger.js';
import {readableActionBar,sendReadable} from './display_ja.js';
const N='lanternmap:',K=N+'mine.life.v1.',dim=()=>world.getDimension('overworld');
const slots=new Map(P.slots.map(s=>[s.id,s])),animals=new Map(),motions=new Map(),health=new Map(),stats={spawns:0,hits:0,companionHits:0,tells:0,defeats:0,flees:0,patrols:0};
const read=s=>slotRecord(world.getDynamicProperty(K+s.id));
const save=(s,r)=>{const raw=JSON.stringify(r);world.setDynamicProperty(K+s.id,raw);return world.getDynamicProperty(K+s.id)===raw};
const warn=(s,t)=>{if(health.get(s.id)!==t){health.set(s.id,t);if(t!=='ready'&&t!=='inactive')console.warn('[lanternmap] mine wildlife '+s.id+' '+t)}};
const validPlayer=p=>{try{return p.dimension.id===dim().id&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&p.location.y>=48&&p.location.y<=56&&living(p)}catch{return false}};
const point=s=>({x:s.x+.5,y:s.y,z:s.z+.5}),zone=(s,q)=>zoneContains(q,s.zone),matching=(e,s,r)=>{try{return e.typeId===N+s.type&&e.hasTag(mineTag(s.id,r))}catch{return false}};
const setWarn=(e,v)=>{try{if(e.getProperty(N+'warning')!==v)e.setProperty(N+'warning',v)}catch{}};
const candidate=(d,s,q)=>zone(s,q)&&bodyClear(d,q,s.type==='mine_claw'?.46:.24);
const nearSlot=(p,s)=>distance(p.location,point(s))<=18;
function loaded(d,s){return d.getEntities({type:N+s.type,location:point(s),maxDistance:16}).filter(e=>{try{const tags=e.getTags().filter(t=>t.startsWith('mine:'));return tags.some(t=>t.startsWith('mine:'+s.id+':'))||zone(s,e.location)&&(!tags.length||!tags.some(t=>[...slots.keys()].some(id=>t.startsWith('mine:'+id+':'))))}catch{return false}})}
export function mineHostiles(d){return [...animals.entries()].flatMap(([id,e])=>{const s=slots.get(id),r=read(s);return s.type==='mine_claw'&&r?.phase==='alive'&&matching(e,s,r)&&living(e)&&zone(s,e.location)&&e.dimension.id===d.id?[{e,wildId:mineTag(id,r),slot:{species:'mine_claw'}}]:[]})}
function move(d,e,s,goal,m){
 if(!goal||!zone(s,goal))return false;const a=e.location,dx=goal.x-a.x,dz=goal.z-a.z,n=Math.hypot(dx,dz);
 if(n<.22){stopMotion(e);return true}
 const next={x:a.x+dx/n*.28,y:a.y,z:a.z+dz/n*.28};
 if(candidate(d,s,next)&&canSee(d,a,next)&&nextMotion(e,d,goal).ok)return true;
 const now=system.currentTick;if(!m.route||m.routeUntil<now||distance(m.goal??a,goal)>1.5){m.route=planWalk(d,a,goal,{maxNodes:90,allow:q=>candidate(d,s,q)})??[];m.routeUntil=now+30;m.goal={...goal}}
 while(m.route.length&&distance(a,m.route[0])<.3)m.route.shift();
 return !!m.route.length&&nextMotion(e,d,m.route[0]).ok;
}
system.runInterval(()=>{
 if(!mineReady())return;const d=dim(),ps=world.getAllPlayers().filter(validPlayer),now=Date.now();
 for(const s of P.slots)try{
  if(!ps.some(p=>nearSlot(p,s))){const e=animals.get(s.id);if(e&&living(e)){stopMotion(e);setWarn(e,false)}animals.delete(s.id);motions.delete(s.id);warn(s,'inactive');continue}
  const r=read(s);if(!r){warn(s,'corrupt');animals.delete(s.id);continue}
  const es=loaded(d,s),matches=es.filter(e=>matching(e,s,r));
  if(es.some(e=>!matching(e,s,r))||matches.length>1){warn(s,'identity conflict');animals.delete(s.id);continue}
  const observed=ps.some(p=>distance(p.location,point(s))<12),op=spawnDecision(r,matches.length,now,observed);
  if(op==='conflict'){warn(s,'identity conflict');animals.delete(s.id);continue}
  if(op==='confirm'&&!save(s,{...r,phase:'alive'})){warn(s,'pending');continue}
  if(matches.length===1){animals.set(s.id,matches[0]);warn(s,'ready');continue}
  animals.delete(s.id);motions.delete(s.id);
  if(op==='unobserved'){warn(s,'unresolved');continue}
  const q=point(s);if(op!=='spawn'||!candidate(d,s,q)||ps.some(p=>distance(p.location,q)<2)||d.getEntities({location:q,maxDistance:1}).length)continue;
  const pending=prepareSpawn(r);if(!save(s,pending)){warn(s,'pending save');continue}
  const e=d.spawnEntity(N+s.type,q);e.addTag(mineTag(s.id,pending));
  if(!matching(e,s,pending)||!save(s,{...pending,phase:'alive'})){warn(s,'spawn uncertain');continue}
  animals.set(s.id,e);stats.spawns++;warn(s,'ready');
 }catch{warn(s,'unavailable')}
},20);
system.runInterval(()=>{
 if(!animals.size)return;const d=dim(),ps=world.getAllPlayers().filter(validPlayer),targets=combatants(d,ps),now=system.currentTick;
 for(const [id,e] of animals){const s=slots.get(id);try{
  const r=read(s);if(!r||r.phase!=='alive'||!matching(e,s,r)||!living(e)){animals.delete(id);continue}
  if(!zone(s,e.location)){stopMotion(e);warn(s,'outside habitat');continue}
  const a=e.location,m=motions.get(id)??{attack:initialAttack(),lock:null,routeUntil:0,patrolAt:0,patrol:0};motions.set(id,m);
  if(s.type!=='mine_claw'){
   const threat=ps.filter(p=>distance(p.location,a)<3&&canSee(d,a,p.location)).sort((p,q)=>distance(p.location,a)-distance(q.location,a))[0];
   if(threat){setWarn(e,true);const q=fleePoint(a,threat.location,s.zone);if(move(d,e,s,q,m))stats.flees++;else stopMotion(e);continue}
   setWarn(e,false);
  }else{
   const ts=targets.filter(t=>zone(s,t.pos)),pick=selectCombatant(ts,a,m.lock,now,{acquire:10,retain:15,hear:2,memory:60,sight:t=>canSee(d,a,t.pos)});m.lock=pick.lock;
   const t=m.attack.until>0?ts.find(t=>t.id===m.attack.target):pick.target;
   const step=mineAttack(m.attack,now,t?.id??null,t?distance(a,t.e.location):Infinity,!!t&&canSee(d,a,t.e.location),!!t&&zone(s,t.e.location));m.attack=step.m;
   if(step.kind==='tell'){stats.tells++;combatTell('mine_claw');setWarn(e,true);stopMotion(e);try{readableActionBar(t.owner,'カゲヅメが前脚を振り上げた！');t.owner.spawnParticle(N+'opening_glint',{x:a.x,y:a.y+1,z:a.z})}catch{};continue}
   if(step.kind==='warn'){stopMotion(e);setWarn(e,true);continue}
   setWarn(e,false);
   if(step.kind==='hit'){if(hitCombatant('mine_claw',d,e,t,2,{reach:2.2,inside:q=>zone(s,q),sight:(x,y)=>canSee(d,x,y)})){stats.hits++;if(t.kind==='summon')stats.companionHits++}stopMotion(e);continue}
   if(step.kind==='miss'||step.kind==='cooldown'){stopMotion(e);continue}
   if(pick.goal){if(!move(d,e,s,pick.goal,m))stopMotion(e);continue}
  }
  // Slow local patrol, with pauses; no pathfinding or movement when no player is nearby.
  if(now>=m.patrolAt){m.patrol=(m.patrol+1)%s.patrol.length;m.patrolAt=now+80;stats.patrols++}
  const goal=s.patrol[m.patrol];if(!move(d,e,s,{x:goal[0]+.5,y:51,z:goal[1]+.5},m))stopMotion(e);
 }catch{warn(s,'motion unavailable')}}
},4);
try{world.afterEvents.entityDie.subscribe(ev=>{const e=ev.deadEntity;if(e.typeId!==N+'mine_claw')return;for(const [id,s] of slots){try{
 const r=read(s);if(s.type!=='mine_claw'||r?.phase!=='alive'||!matching(e,s,r))continue;
 if(loaded(dim(),s).some(o=>o.id!==e.id&&matching(o,s,r))){warn(s,'death conflict');return}
 const next=retired(r,Date.now());if(!next||!save(s,next)){warn(s,'death uncertain');return}animals.delete(id);motions.delete(id);stats.defeats++;
 const killer=ev.damageSource?.damagingEntity,p=killer?.typeId==='minecraft:player'?killer:killer?companionOwnerFor(killer):null;
 if(!p||!validPlayer(p)||!nearSlot(p,s))return;
 if(markMineDefeat(p,id))sendReadable(p,'カゲヅメを倒した。奥の坑道を調べよう。');
 const proof=recordDefeatProof(world,p,{species:'mine_claw',wildId:mineTag(id,r),evidenceId:'defeat:'+mineTag(id,r)});if(proof.ok)sendReadable(p,'カゲヅメの討伐証 '+proof.count+'/'+proof.required+'。2つ集めて共同商店で契約できるよ。');
 if(killer.typeId!=='minecraft:player'){const a=getActiveSummon(world,p);if(a.ok&&a.creature&&killer.hasTag('bond:'+a.creature.id))recordSummonActivity(world,p,{kind:'battle',creatureId:a.creature.id,evidenceId:'battle:'+mineTag(id,r)})}
 return
 }catch{warn(s,'death unavailable')}}})}catch{}
export function mineWildStatus(){return {stats:{...stats},slots:P.slots.map(s=>({id:s.id,state:read(s),health:health.get(s.id)??'unobserved',loc:animals.get(s.id)?.location??null})),active:animals.size}}
