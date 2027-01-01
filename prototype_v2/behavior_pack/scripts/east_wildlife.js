import {inventoryWhistle} from './whistle_rules.js';
import {sendReadable,readableActionBar} from './display_ja.js';
import {combatants,selectCombatant,hitCombatant,combatTell} from "./combat_targets.js";
import {world,system} from '@minecraft/server';
import {EAST_PLAN as P} from './east_plan.js';
import {eastReady,eastNodeState,eastGraze,eastAnimalDiscovery,eastHasObservation} from './east.js';
import {groundMode} from './ocean.js';
import {bodyClear,clearLine,canSee,typeAt} from './navigation.js';
import {SPECIES,slotRecord,slotTag,spawnDecision,prepareSpawn,retired,withinZone} from './east_rules.js';
import {captureSummon,recordDefeatProof,isCapturedWild,getActiveSummon,recordSummonActivity} from './summon_ledger.js';
const NS='lanternmap:',K=NS+'east.life.v1.',dim=()=>world.getDimension('overworld'),over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),slots=new Map(P.slots.map(x=>[x.id,x])),animals=new Map(),motions=new Map(),errors=new Set(),stats={spawn:0,grazes:0,hunts:0,observations:0,captures:0,combatHits:0,combatSummonHits:0};
const read=x=>slotRecord(world.getDynamicProperty(K+x.id));
function save(x,s){const raw=JSON.stringify(s);world.setDynamicProperty(K+x.id,raw);return world.getDynamicProperty(K+x.id)===raw}
function warn(id){if(!errors.has(id)){errors.add(id);console.warn('[lanternmap] east wildlife quarantine '+id)}}
function playable(p){try{return eastReady()&&over(p.dimension)&&groundMode(p)&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}}
const nearRegion=p=>p.location.x>=65&&p.location.x<=172&&p.location.z>=-225&&p.location.z<=-125;
const point=e=>{try{return e?.location??null}catch{return null}};
const pPos=x=>({x:x.x+.5,y:x.y,z:x.z+.5});
const validFloor=(d,p)=>[NS+'ground',NS+'moss',NS+'path'].includes(typeAt(d,{...p,y:p.y-1}));
function clear(d,s,p){return withinZone(p,P.zones[s.zone])&&Math.abs(p.y-s.y)<.55&&validFloor(d,p)&&bodyClear(d,p,.42)}
function stop(e){try{const v=e.getVelocity();e.applyImpulse({x:-v.x,y:0,z:-v.z})}catch{}}
function setFeed(e,v){try{e.setProperty(NS+'feeding',v)}catch{}}
function matching(e,s,r){try{return e.typeId===SPECIES[s.species].type&&e.hasTag(slotTag(s.id,r))}catch{return false}}
function has(p,type){try{const inv=p.getComponent('minecraft:inventory')?.container;for(let i=0;i<inv.size;i++)if(inv.getItem(i)?.typeId===NS+type)return true}catch{}return false}
let companionOwner=()=>null;
export function setEastCompanionOwner(fn){companionOwner=fn}
function retireCapturedEast(d,s,r,e,now){
 if(isCapturedWild(world,slotTag(s.id,r))!==true)return false;
 if(r.phase==='alive'&&!save(s,retired(r,now))){warn(s.id);return false}
 try{e.remove()}catch{warn(s.id);return false}
 animals.delete(s.id);motions.delete(s.id);return true
}
function capture(p,s,r,kind){
 return captureSummon(world,p,{species:s.species,kind,wildId:slotTag(s.id,r),evidenceId:'eastbind:'+slotTag(s.id,r)})
}
export function eastCaptureVeilback(p,target=null){
 if(!playable(p))return false;
 const d=p.dimension,near=[...animals.entries()].filter(([id,e])=>{try{return (!target||e.id===target.id)&&slots.get(id).species==='veilback'&&distance(p.location,e.location)<=3.5&&canSee(d,p.location,e.location)}catch{return false}}).sort((a,b)=>distance(p.location,a[1].location)-distance(p.location,b[1].location));
 if(!near.length){sendReadable(p,'霞野で霞背獣の3.5m以内に近づこう。');return true}
 const [id,e]=near[0],s=slots.get(id),r=read(s);
 if(!r||r.phase!=='alive'||!matching(e,s,r)||d.getEntities({type:SPECIES[s.species].type,location:s,maxDistance:22}).filter(x=>matching(x,s,r)).length!==1||isCapturedWild(world,slotTag(id,r))!==false){sendReadable(p,'この個体の状態は確認できません。');return true}
 if(!has(p,'scent_lantern')||!eastHasObservation(p,'veilback')){sendReadable(p,'霞背獣を調査し、香灯をクラフトしてから契約しよう。');return true}
 if([...animals.entries()].some(([k,x])=>slots.get(k).species==='cinderling'&&point(x)&&distance(x.location,e.location)<4.5)){sendReadable(p,'捕食者が近い。安全になるまで待とう。');return true}
 const result=capture(p,s,r,'craft');
 if(isCapturedWild(world,slotTag(id,r))===true)retireCapturedEast(d,s,r,e,Date.now());
 if(result.ok){stats.captures++;sendReadable(p,'霞背獣 '+result.creature.id+' が仲間になった！')}else sendReadable(p,'契約できませんでした。手帳の記録を確認してください。');
 return true
}
export function eastHostiles(d){return [...animals.entries()].flatMap(([id,e])=>{try{const s=slots.get(id),r=read(s);return s.species==='cinderling'&&r?.phase==='alive'&&matching(e,s,r)&&isCapturedWild(world,slotTag(id,r))===false?[{e,wildId:slotTag(id,r),slot:s}]:[]}catch{return []}})}
function scan(d,ps,now){
 for(const s of P.slots){
  const r=read(s);if(!r){warn(s.id);continue}
  const es=d.getEntities({type:SPECIES[s.species].type,location:s,maxDistance:22}).filter(e=>matching(e,s,r)),observed=ps.some(p=>distance(p.location,s)<28);
  // Reconcile only exact captured generation. Never mint on an unreadable ledger.
  if(es.length===1&&isCapturedWild(world,slotTag(s.id,r))===true){retireCapturedEast(d,s,r,es[0],now);continue}
  if(es.length===1&&isCapturedWild(world,slotTag(s.id,r))===null){warn(s.id);animals.delete(s.id);continue}
  if(es.length===0&&['ready','cooldown'].includes(r.phase)&&d.getEntities({type:SPECIES[s.species].type,location:s,maxDistance:22}).some(e=>{try{return e.getTags().some(t=>t.startsWith('east:'+s.id+':')&&isCapturedWild(world,t)===true)&&(e.remove(),true)}catch{return true}}))continue;
  const op=spawnDecision(r,es.length,now,observed);
  if(op==='spawn'&&isCapturedWild(world,slotTag(s.id,r))===null){warn(s.id);continue}
  if(op==='conflict'){warn(s.id);animals.delete(s.id);continue}
  if(op==='confirm'){if(!save(s,{...r,phase:'alive'})){warn(s.id);continue}}
  if(es.length===1){animals.set(s.id,es[0]);continue}
  animals.delete(s.id);motions.delete(s.id);
  if(op!=='spawn'||!clear(d,s,s)||ps.some(p=>distance(p.location,s)<2.5)||d.getEntities({location:s,maxDistance:1.0}).length)continue;
  const pending=prepareSpawn(r);if(!save(s,pending)){warn(s.id);continue}
  try{const e=d.spawnEntity(SPECIES[s.species].type,{x:s.x,y:s.y,z:s.z});e.addTag(slotTag(s.id,pending));if(!matching(e,s,pending))throw Error('tag');if(!save(s,{...pending,phase:'alive'}))throw Error('readback');animals.set(s.id,e);stats.spawn++}
  catch{warn(s.id)}
 }
}
function nearest(items,p,max){return items.map(x=>[x,distance(p,x.location??x)]).filter(x=>x[1]<max).sort((a,b)=>a[1]-b[1])[0]?.[0]}
function chooseWalk(d,s,e,goal,speed){
 const a=e.location,z=P.zones[s.zone];if(!withinZone(a,[z[0]-1,z[1]+1,z[2]-1,z[3]+1])||Math.abs(a.y-s.y)>.55||!validFloor(d,a)||!bodyClear(d,a,.42)){stop(e);return false}
 const dx=goal.x-a.x,dz=goal.z-a.z,n=Math.hypot(dx,dz);if(n<.35){stop(e);return false}
 const q={x:a.x+dx/n*Math.min(n,speed*3+.18),y:a.y,z:a.z+dz/n*Math.min(n,speed*3+.18)};
 if(!clear(d,s,q)||!clearLine(d,a,q)){stop(e);return false}
 try{const v=e.getVelocity();e.applyImpulse({x:dx/n*speed-v.x,y:0,z:dz/n*speed-v.z});e.setRotation({x:0,y:Math.atan2(a.x-q.x,q.z-a.z)*180/Math.PI});return true}catch{return false}
}
function roam(d,s,e,m,now){
 if(!withinZone(e.location,P.zones[s.zone])){const z=P.zones[s.zone],q={x:Math.max(z[0]+.75,Math.min(z[1]+.25,e.location.x)),y:s.y,z:Math.max(z[2]+.75,Math.min(z[3]+.25,e.location.z))};if(chooseWalk(d,s,e,q,.10))return}
 if(!m.goal||now>=m.until||distance(e.location,m.goal)<.65){
  const z=P.zones[s.zone],choices=[];
  for(let i=0;i<8;i++){const a=(i*45+(Math.floor(now/1000)+s.id.charCodeAt(1)*13)%360)*Math.PI/180;const q={x:e.location.x+Math.cos(a)*2.8,y:s.y,z:e.location.z+Math.sin(a)*2.8};if(clear(d,s,q)&&clearLine(d,e.location,q))choices.push(q)}
  m.goal=choices[0]??s;m.until=now+3000
 }
 chooseWalk(d,s,e,m.goal,SPECIES[s.species].speed*.68)
}
function act(d,s,e,ps,now){
 const r=read(s);if(r?.phase!=='alive'||!matching(e,s,r)||isCapturedWild(world,slotTag(s.id,r))!==false)return;
 const m=motions.get(s.id)??{until:0,hitAt:0,feedUntil:0};motions.set(s.id,m);
 const a=e.location;if(!ps.some(p=>distance(p.location,a)<30)){stop(e);return}
 if(m.feedUntil>now){stop(e);setFeed(e,true);return}setFeed(e,false);
 const player=nearest(ps,a,4);
 const others=[...animals.entries()].filter(([id,x])=>id!==s.id&&slots.get(id)?.zone===s.zone).map(([id,x])=>({s:slots.get(id),e:x,location:x.location}));
 const predator=nearest(others.filter(x=>x.s.species==='cinderling'),a,4.5);
 if(s.species==='veilback'&&(player&&!has(player,'scent_lantern')||predator)){const b=(player??predator).location,n=Math.hypot(a.x-b.x,a.z-b.z)||1,goal={x:a.x+(a.x-b.x)/n*3,y:s.y,z:a.z+(a.z-b.z)/n*3};if(!chooseWalk(d,s,e,goal,.23)){m.goal=null;roam(d,s,e,m,now)}return}
 if(s.species==='cinderling'){
  const eligible=t=>withinZone(t,P.zones[s.zone])&&Math.abs(t.y-s.y)<1.7;
  const targets=combatants(d,ps).filter(t=>eligible(t.pos)),night=world.getTimeOfDay()>=12000;
  const pick=selectCombatant(targets,a,m.lock,now,{acquire:night?8:5,retain:12,hear:2,memory:4000,sight:t=>canSee(d,a,t.pos)});m.lock=pick.lock;
  if(m.wind){
   const target=targets.find(t=>t.id===m.wind.id);
   if(now<m.wind.until){stop(e);return}
   m.wind=null;m.hitAt=now+2500;
   if(target&&hitCombatant('cinderling',d,e,target,2,{reach:2.1,inside:eligible,sight:(x,y)=>canSee(d,x,y)})){stats.combatHits++;if(target.kind==='summon')stats.combatSummonHits++}
   stop(e);return
  }
  if(pick.target&&distance(a,pick.target.pos)<=1.9&&canSee(d,a,pick.target.pos)){
   stop(e);if(now>=m.hitAt){m.wind={id:pick.target.id,until:now+750};combatTell('cinderling');try{readableActionBar(pick.target.owner,pick.target.kind==='summon'?"燈尾虫が相棒を狙う！":"燈尾虫が身構えた！");d.spawnParticle(NS+'opening_glint',{x:a.x,y:a.y+.5,z:a.z})}catch{}}
   return
  }
  if(pick.goal){if(chooseWalk(d,s,e,pick.goal,night?.25:.21))return;stop(e);return}
 }
 if(s.species==='veilback'&&now-r.lastMeal>60000){
  const plant=nearest(P.plants.filter(x=>x.species==='veilflower'&&withinZone(pPos(x),P.zones[s.zone])&&eastNodeState(x)?.phase==='ready'&&typeAt(d,x)===x.block).map(x=>({...x,location:pPos(x)})),a,8);
  if(plant){
   if(distance(a,plant.location)<1.6&&eastGraze(d,plant)){if(save(s,{...r,meals:r.meals+1,lastMeal:now})){stats.grazes++;m.feedUntil=now+1800;setFeed(e,true);stop(e);return}}
   if(chooseWalk(d,s,e,plant.location,SPECIES[s.species].speed))return
  }
 }
 if(s.species==='cinderling'&&world.getTimeOfDay()>=12000&&now-r.lastMeal>30000&&now-r.lastAttack>12000){
  const prey=nearest(others.filter(x=>x.s.species==='veilback'),a,7);
  if(prey){
   if(distance(a,prey.location)<1.6&&now>=m.hitAt&&canSee(d,a,prey.location)){
    m.hitAt=now+3500;try{if(prey.e.applyDamage(SPECIES[s.species].attack,{cause:'entityAttack',damagingEntity:e})){stats.hunts++;save(s,{...r,lastAttack:now});m.feedUntil=now+1500;setFeed(e,true)}}catch{};stop(e);return
   }
   if(chooseWalk(d,s,e,prey.location,SPECIES[s.species].speed))return
  }
 }
 roam(d,s,e,m,now)
}
system.runInterval(()=>{if(!eastReady())return;const ps=world.getAllPlayers().filter(playable);if(!ps.length){animals.clear();motions.clear();return}if(!ps.some(nearRegion)){animals.clear();motions.clear();return;}
 const d=dim(),now=Date.now();try{scan(d,ps,now)}catch{warn('scan')}
},20);
system.runInterval(()=>{if(!eastReady()||!animals.size)return;const ps=world.getAllPlayers().filter(playable),d=dim(),now=Date.now();if(!ps.some(nearRegion)){animals.clear();motions.clear();return}for(const [id,e] of animals)try{act(d,slots.get(id),e,ps,now)}catch{warn(id)}},4);
export function eastObserve(p,e){if(!playable(p)||distance(p.location,e.location)>4.5||!canSee(p.dimension,p.location,e.location))return false;
 for(const [id,x] of animals){if(x.id!==e.id)continue;const s=slots.get(id),r=read(s);if(!r||r.phase!=='alive'||!matching(e,s,r))return false;
  if(isCapturedWild(world,slotTag(id,r))!==false||!eastAnimalDiscovery(p,s.species))return false;stats.observations++;sendReadable(p,'【生物図鑑：'+SPECIES[s.species].label+'】'+SPECIES[s.species].description);return true
 }return false
}
export function eastObserveNearest(p){
 if(!playable(p))return false;
 const e=[...animals.values()].filter(x=>{try{return distance(p.location,x.location)<=4.5&&canSee(p.dimension,p.location,x.location)}catch{return false}}).sort((a,b)=>distance(p.location,a.location)-distance(p.location,b.location))[0];
 if(!e){sendReadable(p,'見える位置の生物に近づいて調べよう。');return true}
 return eastObserve(p,e)
}
const observationTool=p=>{try{return [NS+'scent_lantern',NS+'adventure_journal'].includes(p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId)}catch{return false}};
const eastAnimal=e=>Object.values(SPECIES).some(s=>e?.typeId===s.type)&&e.getTags().some(t=>t.startsWith('east:'));
try{world.beforeEvents.entityHurt.subscribe(ev=>{const p=ev.damageSource?.damagingEntity;if(p?.typeId==='minecraft:player'&&eastAnimal(ev.hurtEntity)&&observationTool(p)){ev.cancel=true;const e=ev.hurtEntity;system.run(()=>eastObserve(p,e))}})}catch{warn('observe_protection')}
try{world.afterEvents.entityDie.subscribe(ev=>{if(!eastReady())return;const e=ev.deadEntity;for(const s of P.slots){const r=read(s);if(r?.phase!=='alive'||!matching(e,s,r))continue;const next=retired(r,Date.now());if(next&&!save(s,next)){warn(s.id);return}const killer=ev.damageSource?.damagingEntity;
 if(s.species==='cinderling'&&killer){
  const owner=killer.typeId==='minecraft:player'?killer:companionOwner(killer);
  if(owner&&playable(owner)&&distance(owner.location,s)<36&&inventoryWhistle(owner)&&(killer.typeId==='minecraft:player'||(()=>{const a=getActiveSummon(world,owner);return a.ok&&a.creature&&killer.hasTag('bond:'+a.creature.id)})())){
   const wid=slotTag(s.id,r),result=recordDefeatProof(world,owner,{species:'cinderling',wildId:wid,evidenceId:'eastbind:'+wid});
     if(result.ok)sendReadable(owner,'トウビムシを倒した証 '+result.count+'/'+result.required+'。そろったら街の共同商店で仲間にできます。')
   if(killer.typeId!=='minecraft:player'){const a=getActiveSummon(world,owner);if(a.ok&&a.creature&&killer.hasTag('bond:'+a.creature.id)){const xp=recordSummonActivity(world,owner,{creatureId:a.creature.id,kind:'battle',evidenceId:'eastbattle:'+slotTag(s.id,r)});if(xp.ok)sendReadable(owner,a.creature.name+' が共闘で '+xp.awarded+' XP を得た。')}}
  }
 }
 if(s.species==='veilback'&&killer)for(const k of P.slots.filter(x=>x.species==='cinderling')){const kr=read(k);if(kr?.phase==='alive'&&matching(killer,k,kr)){if(!save(k,{...kr,meals:kr.meals+1,lastMeal:Date.now()}))warn(k.id);break}}animals.delete(s.id);motions.delete(s.id);return}})}catch{warn('death_event')}
export function eastWildStatus(){return {slots:P.slots.map(s=>({id:s.id,species:s.species,state:read(s),pos:point(animals.get(s.id))})),loaded:animals.size,errors:[...errors],stats:{...stats}}}

