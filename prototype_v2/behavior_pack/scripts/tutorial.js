import {TOWA_TUTORIAL,combatPulse} from './towa_combat_rules.js';
import {sendReadable,readableActionBar} from './display_ja.js';
import {combatants,selectCombatant,hitCombatant,combatTell} from "./combat_targets.js";
import {world,system,ItemStack} from '@minecraft/server';
import {TUTORIAL_PLAN as P,TUTORIAL_SHA as SHA} from './tutorial_plan.js';
import {typeAt,bodyClear,canSee,nextMotion,stopMotion} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {drainStatus} from './drain.js';
import {lifeRecord,lifeTag,spawnOp,reserveLife,retireLife,personal,doorRecord,inArena,attackStep,tutorialSpawnCell,tutorialSummonReach} from './tutorial_rules.js';
import {getActiveSummon,recordSummonActivity,SUMMON_KEY} from './summon_ledger.js';
import {activeCompanion} from './trial_rules.js';
import {matchesManifest} from './summon_manifestation.js';
import {TUTORIAL_COOP_KEY as COOP,coopRead,coopHit,coopSeal,coopDone,coopEmptyDone,coopEvidence} from './tutorial_coop_rules.js';
const N='lanternmap:',K=N+'tutorial.install.v1',D=N+'tutorial.door.v1',L=N+'tutorial.life.v1',R=N+'tutorial.player.v1.',TYPE=N+'pipe_shell',dim=()=>world.getDimension('overworld');
const AIR='minecraft:air',count=P.edits.length,over=p=>['overworld','minecraft:overworld'].includes(p?.dimension?.id);
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),eq=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
const who=p=>p.name.normalize('NFC').toLowerCase();
const pk=p=>R+encodeURIComponent(who(p));
const save=(k,s)=>{try{const raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw}catch{return false}};
function installRecord(){const raw=world.getDynamicProperty(K);if(raw===undefined)return null;try{const s=JSON.parse(raw);return s?.v===1&&s.sha===SHA&&['installing','complete'].includes(s.phase)&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<=count&&(s.phase!=='complete'||s.cursor===count)?s:undefined}catch{return undefined}}
export const tutorialReady=()=>installRecord()?.phase==='complete';
let job=null,health='idle';function warn(m){if(health!==m){health=m;console.warn('[lanternmap] tutorial '+m)}}
export function tutorialStatus(){const s=installRecord();return {phase:s===undefined?'corrupt':s?.phase??'absent',cursor:s?.cursor??0,total:count,digest:SHA,health,task:job?.phase??null}}
export function beginTutorialInstall(){if(world.getAllPlayers().length||job||drainStatus(world).status!=='complete')return false;const s=installRecord();if(s===undefined)return false;if(s?.phase==='complete')return true;job={phase:'preflight',i:0,resume:s?.cursor??0,existing:!!s};return true}
function exact(d,e,t){return typeAt(d,e.p)===t}
system.runInterval(()=>{
 if(!job)return;if(world.getAllPlayers().length){job=null;warn('occupied');return}
 const d=dim();try{for(let n=0;n<14&&job;n++){
  if(job.phase==='preflight'){
   const all=[...P.edits,...P.guards];if(job.i===all.length){if(!job.existing&&!save(K,{v:1,sha:SHA,phase:'installing',cursor:0}))throw Error('reserve');job.phase='write';continue}
   const i=job.i,e=all[i],t=typeAt(d,e.p),ok=i>=count?t===e.old:!job.existing?t===e.old:i<job.resume?t===e.new:i===job.resume?[e.old,e.new].includes(t):t===e.old;
   if(!ok){job=null;warn('conflict preflight '+i);return}job.i++;continue
  }
  if(job.phase==='write'){
   const s=installRecord();if(!s||s.phase!=='installing')throw Error('journal');if(s.cursor===count){job.phase='verify';job.i=0;continue}
   const e=P.edits[s.cursor],b=d.getBlock(e.p);if(!b||![e.old,e.new].includes(b.typeId)){job=null;warn('conflict write '+s.cursor);return}
   if(b.typeId!==e.new)b.setType(e.new);
   if(!exact(d,e,e.new)||!save(K,{...s,cursor:s.cursor+1}))throw Error('write readback');continue
  }
  if(job.phase==='verify'){
   if(job.i===count){if(!save(K,{v:1,sha:SHA,phase:'complete',cursor:count}))throw Error('commit');job=null;health='complete';console.log('[lanternmap] tutorial complete '+count);return}
   const e=P.edits[job.i];if(!exact(d,e,e.new)){job=null;warn('conflict verify '+job.i);return}job.i++
  }
 }}catch(e){job=null;warn('blocked '+String(e).slice(0,100))}
},1);
const record=p=>{try{return personal(world.getDynamicProperty(pk(p)),who(p))}catch{return null}};
export function tutorialProgress(p){return tutorialReady()?record(p):null}
const door=()=>doorRecord(world.getDynamicProperty(D)),life=()=>lifeRecord(world.getDynamicProperty(L));
const eligible=p=>{try{return tutorialReady()&&over(p)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const arena=p=>inArena(p,P.arena);
const loaded=()=>dim().getEntities({type:TYPE,location:P.spawn,maxDistance:18});
let lock=null,animal=null,motion={target:null,windupUntil:0,cooldownUntil:0},lastWarn='',ownerFor=()=>null;
const metrics={spawns:0,tells:0,hits:0,hitsSummon:0,misses:0,defeats:0,rewards:0,pursuits:0,motionBlocked:0};
export function configureTutorialOwner(fn){ownerFor=fn}
function tagMatch(e,r){try{return e.typeId===TYPE&&e.hasTag(lifeTag(r))}catch{return false}}
function setWarn(e,value){try{e.setProperty(N+'warning',value)}catch{}}
function liveTarget(e,r){try{return r?.phase==='alive'&&tagMatch(e,r)&&arena(e.location)&&e.getComponent('minecraft:health').currentValue>0}catch{return false}}
export function tutorialHostiles(d){try{if(!animal||!tutorialReady())return [];const r=life();const es=loaded().filter(e=>liveTarget(e,r));return es.length===1?[{e:es[0],wildId:lifeTag(r),slot:{species:'pipe_shell'}}]:[]}catch{return []}}
system.runInterval(()=>{
 if(!tutorialReady())return;
 if(!settleCoop())return;
 const ps=world.getAllPlayers().filter(eligible),nearby=ps.some(p=>near(p.location,P.spawn)<20&&Math.abs(p.location.y-66)<4);
 if(!nearby){if(animal)try{stopMotion(animal);setWarn(animal,false)}catch{}animal=null;lock=null;motion={target:null,windupUntil:0,cooldownUntil:0};return}
 try{const r=life();if(!r){warn('life corrupt');return}const es=loaded().filter(e=>tagMatch(e,r)),op=spawnOp(r,es.length,Date.now(),ps.some(p=>arena(p.location)||near(p.location,P.entry)<3));
  if(op==='conflict'){animal=null;warn('life conflict');return}
  if(op==='confirm'&&!save(L,{...r,phase:'alive'}))return;
  if(es.length===1){animal=es[0];return}
  animal=null;const d=dim();if(op!=='spawn')return;
  const candidates=[P.spawn,{x:-22.5,y:66,z:14.5},{x:-21.5,y:66,z:13.5},{x:-20.5,y:66,z:14.5}];
  const q=tutorialSpawnCell(candidates,ps.map(p=>p.location),q=>arena(q)&&bodyClear(d,q,.4),q=>d.getEntities({location:q,maxDistance:1}).length>0);if(!q)return;
  const pending=reserveLife(r);if(!save(L,pending))return;
  const e=d.spawnEntity(TYPE,q);e.addTag(lifeTag(pending));if(!tagMatch(e,pending)||!save(L,{...pending,phase:'alive'})){warn('spawn uncertain');return}animal=e;metrics.spawns++;
 }catch(e){warn('life unavailable')}
},20);
system.runInterval(()=>{
 if(!animal)return;try{
  const e=animal,r=life(),a=e.location,d=dim();if(!liveTarget(e,r)){
   // A real displaced shell is not a missing/dead slot. Verify the floor and walk
   // back to the authored arena, never mint another or attack beyond the boundary.
   if(r?.phase==='alive'&&tagMatch(e,r)&&e.getComponent('minecraft:health').currentValue>0&&Math.abs(a.y-66)<.65&&near(a,P.spawn)<8){
    const q={x:Math.max(P.arena[0]+.6,Math.min(P.arena[1]+.4,a.x)),y:66,z:Math.max(P.arena[2]+.6,Math.min(P.arena[3]+.4,a.z))};
    if(arena(q)&&bodyClear(d,q,.4)&&nextMotion(e,d,q).ok){health='returning';return}
   }
   stopMotion(e);warn('shell outside arena');return
  }
  if(health==='returning'||health==='shell outside arena')health='ready';
  const targets=combatants(d,world.getAllPlayers().filter(eligible)).filter(t=>arena(t.pos));
  const now=system.currentTick,pick=selectCombatant(targets,a,lock,now,{acquire:8,retain:12,hear:1.8,memory:60,sight:t=>canSee(d,a,t.pos)});lock=pick.lock;
  // The warning remains fixed to the actual originally targeted entity.
  const t=motion.windupUntil>0?targets.find(q=>q.id===motion.target):pick.target,p=t?.e,n=p?near(p.location,a):Infinity;
  const step=attackStep(motion,now,p?.id??null,n,!!p&&canSee(d,a,p.location),!!p&&arena(p.location));motion=step.m;
  if(step.kind==='tell'){metrics.tells++;combatTell('pipe_shell');setWarn(e,true);stopMotion(e);try{readableActionBar(t.owner,t.kind==='summon'?"管殻虫が相棒を狙っている！":"管殻虫が殻を振り上げた！");t.owner.spawnParticle(N+'opening_glint',{x:a.x,y:a.y+1,z:a.z})}catch{};return}
  if(step.kind==='warn'){setWarn(e,true);stopMotion(e);return}
  setWarn(e,false);
  if(step.kind==='hit'){if(hitCombatant('pipe_shell',d,e,t,TOWA_TUTORIAL.damage,{reach:TOWA_TUTORIAL.reach,inside:arena,sight:(x,y)=>canSee(d,x,y)})){metrics.hits++;if(t.kind==='summon')metrics.hitsSummon++}stopMotion(e);return}
  if(step.kind==='miss'){metrics.misses++;stopMotion(e);return}
  if(step.kind==='pursue'||step.kind==='idle'&&pick.goal){
   const q=pick.goal??p?.location;
   if(q&&combatPulse(e,{...q,y:66},{speed:TOWA_TUTORIAL.speed,period:4,detour:true,clear:v=>arena(v)&&bodyClear(d,v,.4)})){metrics.pursuits++;return}
   if(q)metrics.motionBlocked++;
  }
  stopMotion(e)
 }catch{warn('motion unavailable')}
},4);
const coop=()=>coopRead(world.getDynamicProperty(COOP));
function verifiedAttacker(source,victim){
 try{
  if(!source||!over(source)||near(source.location,P.spawn)>12)return null;
  const p=source.typeId==='minecraft:player'?source:ownerFor(source);
  if(!p||!eligible(p)||near(p.location,P.spawn)>12||!over(p))return null;
  if(source.typeId==='minecraft:player')return {who:who(p),cid:null};
  if(!tutorialSummonReach(source.location,victim?.location,P.arena,(a,b)=>canSee(dim(),a,b)))return null;
  const a=getActiveSummon(world,p);
  if(!a.ok||!a.creature||!source.hasTag('bond:'+a.creature.id)||!matchesManifest(world,source,a.creature.id))return null;
  return {who:who(p),cid:a.creature.id}
 }catch{return null}
}
const notifyOwner=(name,text)=>{const p=world.getAllPlayers().find(q=>who(q)===name);if(p)try{sendReadable(p,text)}catch{}};
function xpReceipt(id,cid){try{const s=JSON.parse(world.getDynamicProperty(SUMMON_KEY));return s.activities.filter(a=>a.evidenceId===id&&a.creatureId===cid&&a.kind==='battle').length===1}catch{return false}}
function settleCoop(){
 const c=coop();if(c===undefined){warn('cooperative record corrupt');return false}if(c?.phase!=='sealed')return true;
 const r=life();if(!r||r.gen!==c.gen){warn('cooperative life mismatch');return false}
 if(r.phase==='alive'){
  // The death event seal was saved first. Refuse a live or duplicated entity; a missing
  // entity alone never creates a seal. Resuming a committed death is safe after restart.
  if(loaded().some(e=>tagMatch(e,r)&&e.getComponent('minecraft:health')?.currentValue>0)){warn('death seal conflicts with live shell');return false}
  const next=retireLife(r,c.deathAt);if(!next||!save(L,next)){warn('cooperative death commit uncertain');return false}
  animal=null;lock=null;motion={target:null,windupUntil:0,cooldownUntil:0};
 }else if(r.phase!=='cooldown'){warn('cooperative life phase mismatch');return false}
 const v=c.rows.find(r=>!r.done);
 if(!v){const n=coopEmptyDone(c);return !!n&&save(COOP,n)}
 if(v.award){
  const p={name:v.who},old=record(p);if(!old){warn('cooperative personal record corrupt');return false}
  if(!old.defeated&&!save(pk(p),{...old,defeated:true}))return false;
  if(v.cid){
   const evidenceId=coopEvidence(c.gen,v.cid),result=recordSummonActivity(world,p,{kind:'battle',creatureId:v.cid,evidenceId});
   if(result.ok){notifyOwner(v.who,result.creature.name+' が共闘で '+result.awarded+' XP を得た。')}
   else if(!(result.reason==='evidence_used'&&xpReceipt(evidenceId,v.cid))&&!['not_owned','not_active','trade_locked','max_level'].includes(result.reason)){warn('cooperative XP '+result.reason);return false}
  }
 }
 const n=coopDone(c,v.who);if(!n||!save(COOP,n))return false;
 if(v.award){metrics.defeats++;notifyOwner(v.who,'管殻虫をたおした！ 点検弁を回して奥の記録箱を調べよう。')}
 return n.phase==='settled';
}
try{world.afterEvents.entityHurt.subscribe(ev=>{
 try{const r=life(),e=ev.hurtEntity;if(!r||r.phase!=='alive'||!tagMatch(e,r)||!arena(e.location)||!Number.isFinite(ev.damage)||ev.damage<=0||loaded().filter(q=>tagMatch(q,r)).length!==1)return;
 const actor=verifiedAttacker(ev.damageSource?.damagingEntity,e);if(!actor)return;
 const n=coopHit(coop(),r.gen,actor.who,actor.cid,Date.now(),true);if(n&&!save(COOP,n))warn('cooperative hit uncertain')
 }catch{warn('cooperative hit unavailable')}
})}catch{warn('cooperative hurt route unavailable')}
try{world.afterEvents.entityDie.subscribe(ev=>{
 const e=ev.deadEntity;try{const r=life();if(r?.phase!=='alive'||!tagMatch(e,r))return;
 if(loaded().some(x=>x.id!==e.id&&tagMatch(x,r))){warn('death identity conflict');return}
 const actor=verifiedAttacker(ev.damageSource?.damagingEntity,e),now=Date.now(),seal=coopSeal(coop(),r.gen,now,actor,name=>record({name})?.defeated===false);
 if(!seal||!save(COOP,seal)){warn('cooperative death unconfirmed');return}
 settleCoop()
 }catch{warn('death unavailable')}
})}catch{warn('death event unavailable')}
function doorPhysical(d,s){
 const allowed=(a,b)=>s.phase==='locked'?[a]:s.phase==='open'?[b]:[a,b];
 return P.door.every(p=>allowed(N+'sluice_door',AIR).includes(typeAt(d,p)))&&allowed(N+'sluice_valve',N+'sluice_valve_open').includes(typeAt(d,P.valve))&&allowed(N+'sluice_indicator_off',N+'sluice_indicator_on').includes(typeAt(d,P.indicator))
}
function openDoor(p){
 const d=p.dimension,s=door(),r=record(p);if(!r||!s||!doorPhysical(d,s)){sendReadable(p,'点検設備の状態を確認できません。');return true}
 if(s.phase==='open'){sendReadable(p,'点検扉は開放済み。奥の記録箱へ。');return true}
 if(!r.defeated){sendReadable(p,'管殻虫の攻撃をかわして倒し、安全確認してから点検弁を回そう。');return true}
 if(s.phase==='locked'&&!save(D,{v:1,phase:'opening'}))return false;
 for(const [q,a,b] of [...P.door.map(q=>[q,N+'sluice_door',AIR]),[P.valve,N+'sluice_valve',N+'sluice_valve_open'],[P.indicator,N+'sluice_indicator_off',N+'sluice_indicator_on']]){
  const block=d.getBlock(q);if(!block||![a,b].includes(block.typeId))return false;if(block.typeId!==b)block.setType(b);if(typeAt(d,q)!==b)return false;
 }
 if(!save(D,{v:1,phase:'open'}))return false;sendReadable(p,'点検扉が開いた。奥に整備員の記録箱がある。');return true
}
function cabinet(p){
 const r=record(p),s=door(),d=p.dimension;if(!r||s?.phase!=='open'||!doorPhysical(d,s))return false;
 if(!r.defeated){sendReadable(p,'整備員の記録：管殻虫の殻を点検材料として回収する。あなたも退治した記録を残そう。');return true}
 if(r.reward==='done'){sendReadable(p,'点検記録と管殻片は受領済み。旧宿場へ向かおう。');return true}
 if(r.reward==='pending'){sendReadable(p,'受領結果を確認できません。再付与しません。');return true}
 const inv=p.getComponent('minecraft:inventory')?.container;if(!inv||!Array.from({length:inv.size},(_,i)=>inv.getItem(i)).some(x=>!x||x.typeId===N+'material_pipe_shell'&&x.amount<64)){sendReadable(p,'持ち物に空きを作ろう。');return true}
 if(!save(pk(p),{...r,reward:'pending'}))return false;
 if(inv.addItem(new ItemStack(N+'material_pipe_shell',1)))return false;
 if(!save(pk(p),{...r,reward:'done'}))return false;
 metrics.rewards++;sendReadable(p,'入手：管殻片 ×1。整備員の記録を手帳に残した。旧宿場の灯塔へ向かおう。');return true
}
export function tutorialBlock(b){return !!b&&(eq(b.location,P.valve)&&[N+'sluice_valve',N+'sluice_valve_open'].includes(b.typeId)||eq(b.location,P.cabinet)&&b.typeId===N+'drain_cabinet')}
export function tutorialTap(p,b){try{if(!eligible(p)||!tutorialBlock(b)||typeAt(p.dimension,b.location)!==b.typeId||!visibleBlock(p,b.location,.55,3.8))return false;return eq(b.location,P.valve)?openDoor(p):cabinet(p)}catch{return false}}
export function tutorialCue(p){try{if(!eligible(p)||near(p.location,P.entry)>12||Math.abs(p.location.y-66)>.8)return null;const r=record(p);if(!r)return '地下点検：記録確認不能';if(arena(p.location)&&!r.defeated)return activeCompanion(world,p,8,false)?'相棒と共闘：膨らんだら後退':'管殻虫：膨らんだら後退・護身杖で攻撃';if(r.defeated&&r.reward==='new')return '点検弁を回し、奥の記録箱をタップ';return null}catch{return null}}
export function tutorialLiveStatus(){const d=dim(),r=life(),s=door();return {life:r,door:s,entity:animal?(()=>{try{return {pos:animal.location,hp:animal.getComponent('minecraft:health').currentValue,warning:animal.getProperty(N+'warning')}}catch{return null}})():null,blocks:P.door.map(q=>typeAt(d,q)),valve:typeAt(d,P.valve),indicator:typeAt(d,P.indicator),metrics:{...metrics},cooperative:{phase:coop()===undefined?'corrupt':coop()?.phase??null,gen:coop()?.gen??null,participants:coop()?.rows.length??0},health}}
