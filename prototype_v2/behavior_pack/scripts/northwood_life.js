import {REED_LIFE_PLAN as R} from './reed_life_plan.js';
import {CAMP_PLAN as C} from './camp_plan.js';
import {campReady} from './camp_site.js';
import {publishBattle} from './battle_display.js';
import {world,system,ItemStack} from '@minecraft/server';
import {LIFE_PLAN as P} from './northwood_life_plan.js';
import {groundTileReady} from './ground_tile.js';
import {groundMode} from './ocean.js';
import {slotRecord,prepareSpawn,spawnDecision,retired} from './east_rules.js';
import {lifeTag,distance,coord,allowed,center,escapeGoal,hungry,initialStrike,strike,CAMP_STRIKE,CAMP_THROW,campRole,campRoleCode,campRangedEligible,campPebbleBlocked,campWorldTarget,campFieldApproach,campSightCone,CAMP_VISION,campAlarmLock} from './northwood_life_rules.js';
import {campVisualRange,campMovementNoise,campHearNoise} from './camp_senses.js';
import {CAMP_ACTIVITY,campShift,campRoutinePlan,campRoutineActivity} from './camp_routine.js';
import {huntRecord,huntTag,huntReserve,huntDrop,huntCollect,huntCarry,huntAbort,huntPrepareMeal,huntMealDecision,huntMealDone} from './camp_hunt_rules.js';
import {bodyClear,canSee,nextMotion,stopMotion,planWalkSteps,typeAt,faceToward} from './navigation.js';
import {combatants,selectCombatant,hitCombatant,combatTell,living,currentCombatant} from './combat_targets.js';
import {companionOwnerFor} from './summon_game.js';
import {getActiveSummon,recordSummonActivity} from './summon_ledger.js';
import {readableActionBar,sendReadable} from './display_ja.js';
const N='lanternmap:',K=N+'northlife.slot.v1.',dim=()=>world.getDimension('overworld');
const type=s=>s.kind==='scenic_water_edge'?'reed_wader':s.kind==='forest_herd'?'moss_hart':s.kind==='camp_guard'?'camp_watcher':s.kind==='shore_frog'?'marsh_frog':s.kind==='shallow_fish'?'reed_fish':s.kind==='territorial'?'reed_stalker':'briar_wolf';
const hostile=s=>['briar_wolf','camp_watcher','reed_stalker'].includes(type(s));
const REED=new Set(R.slots.map(s=>s.id));const ALL=[...P.slots,...C.slots,...R.slots];const slots=new Map(ALL.map(s=>[s.id,s])),areas=new Map(Object.entries({...P.areas,camp_0:C.area,...R.areas}).map(([id,a])=>[id,new Map(a.cells.map(([x,y,z])=>[x+','+z,y]))]));
const animals=new Map(),motions=new Map(),health=new Map(),pebbles=new Map(),campAlarms=new Map(),campSteps=new Map(),campSounds=new Map(),stats={spawns:0,patrols:0,flees:0,herdFollows:0,preyTells:0,preyHits:0,meals:0,combatHits:0,companionHits:0,campSightings:0,campAlarms:0,campAlarmReceipts:0,campFootsteps:0,campInvestigations:0,campSleeps:0,campWatches:0,campWakes:0,campHuntStarts:0,campHuntHits:0,campHuntDrops:0,campHuntPickups:0,campHuntMeals:0,campHuntLost:0,clubHits:0,throws:0,pebbleHits:0,pebbleBlocks:0,pebbleMisses:0,pebbleLast:null,defeats:0,peakActive:0,maxMs:0,scanMaxMs:0,motionOver40:0,scanOver40:0};let cursor=0;
const ready=()=>groundTileReady('northwood_03');const reedReady=()=>groundTileReady('reed_basin_04');
const read=s=>slotRecord(world.getDynamicProperty(K+s.id));
const save=(s,r)=>{const raw=JSON.stringify(r);world.setDynamicProperty(K+s.id,raw);return world.getDynamicProperty(K+s.id)===raw};
const warn=(s,t)=>{if(health.get(s.id)!==t){health.set(s.id,t);if(!['ready','inactive'].includes(t))console.warn('[lanternmap] northwood life '+s.id+' '+t)}};
const ar=s=>areas.get(s.habitat),inside=(s,q)=>allowed(ar(s),q);
const isCamp=s=>type(s)==='camp_watcher';
const targetInside=(s,q)=>isCamp(s)?campWorldTarget(q):inside(s,q);
// Guard model collision height is 1.4m; sample actual torso, not just 1.5m above its body.
function guardSee(d,s,a,b){if(!isCamp(s))return canSee(d,a,b);return canSee(d,{...a,y:a.y-.45},{...b,y:b.y-.5})||canSee(d,{...a,y:a.y-.25},{...b,y:b.y-.8})}
function approachCamp(d,s,e,goal,m,now){
 if(!goal)return null;const a=e.location;
 if(!m.approachTarget||m.approachUntil<now||distance(m.approachTarget,goal)>1.0||m.approach&&distance(a,m.approach)<.35){
  m.approach=campFieldApproach(a,goal).find(q=>actualClear(d,s,q)&&guardSee(d,s,q,goal))??null;
  m.approachUntil=now+24;m.approachTarget={...goal}
 }
 return m.approach;
}
const validPlayer=p=>{try{return ready()&&groundMode(p)&&p.dimension.id===dim().id&&p.location.y<-12&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&living(p)}catch{return false}};
const nearSlot=(p,s)=>distance(p.location,center(s.spawn))<=28;
const matching=(e,s,r)=>{try{return e.typeId===N+type(s)&&e.hasTag(lifeTag(s,r))}catch{return false}};
const setWarn=(e,v)=>{try{if(e.getProperty(N+'warning')!==v)e.setProperty(N+'warning',v)}catch{}};
function roleSync(s,e){if(!isCamp(s))return;try{const code=campRoleCode(s);if(e.getProperty(N+'camp_role')!==code)e.setProperty(N+'camp_role',code)}catch{warn(s,'role property unavailable')}}
const pebbleType=N+'camp_pebble';
function disposePebble(e){try{if(e?.isValid)e.remove()}catch{}}
function takePebble(e){try{const key=e.id,rec=pebbles.get(key);if(!rec)return null;pebbles.delete(key);return rec??null}catch{return null}}
function firePebble(d,s,e,t){
 try{
  if(!isCamp(s)||campRole(s)!=='thrower'||!currentCombatant(t,d)||!targetInside(s,t.e.location)||!guardSee(d,s,e.location,t.e.location)||pebbles.size>=4||[...pebbles.values()].some(v=>v.e.id===e.id))return false;
  const a=e.location,b=t.e.location,dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);
  if(!campRangedEligible('thrower',distance(a,b))||n<.1)return false;
  const q={x:a.x+dx/n*.45,y:a.y+1.05,z:a.z+dz/n*.45};
  if(typeAt(d,q)!=='minecraft:air')return false;
  const shot=d.spawnEntity(pebbleType,q),component=shot.getComponent('minecraft:projectile');
  if(!component){disposePebble(shot);return false}
  const r=read(s);if(r?.phase!=='alive'||!matching(e,s,r)){disposePebble(shot);return false}
  component.owner=e;const h=t.kind==='player'?1.05:.65,ex=b.x-q.x,ey=b.y+h-q.y,ez=b.z-q.z,len=Math.hypot(ex,ey,ez);
  if(!Number.isFinite(len)||len<.2){disposePebble(shot);return false}
  const v={x:ex/len*.45,y:ey/len*.45,z:ez/len*.45};
  pebbles.set(shot.id,{shot,e,s,t,gen:r.gen,expires:system.currentTick+35,last:q,velocity:v});
  component.shoot(v);stats.throws++;return true;
 }catch{return false}
}
try{world.afterEvents.projectileHitEntity.subscribe(ev=>{
 const rec=takePebble(ev.projectile);if(!rec)return;
 try{
  const r=read(rec.s),hit=ev.getEntityHit().entity;
  if(system.currentTick<=rec.expires&&r?.phase==='alive'&&r.gen===rec.gen&&matching(rec.e,rec.s,r)&&hit.id===rec.t.id&&targetInside(rec.s,rec.t.owner.location)&&hitCombatant('camp_pebble',ev.dimension,rec.e,rec.t,2,{reach:CAMP_THROW.reach+1.5,inside:q=>targetInside(rec.s,q),sight:(x,y)=>guardSee(ev.dimension,rec.s,x,y)})){stats.pebbleHits++;stats.combatHits++;if(rec.t.kind==='summon')stats.companionHits++}
  else{stats.pebbleMisses++;stats.pebbleLast={reason:'entity',actual:hit.typeId,expected:rec.t.kind,at:ev.location}}
 }catch(e){stats.pebbleMisses++;stats.pebbleLast={reason:'entity error',detail:String(e).slice(0,100)}}finally{disposePebble(ev.projectile)}
})}catch{}
try{world.afterEvents.projectileHitBlock.subscribe(ev=>{const rec=takePebble(ev.projectile);if(rec){stats.pebbleBlocks++;stats.pebbleLast={reason:'native block',at:ev.location};disposePebble(ev.projectile)}})}catch{}
system.runInterval(()=>{for(const [id,rec] of pebbles)try{
 const d=rec.e.dimension;
 if(system.currentTick>rec.expires||!living(rec.e)||!currentCombatant(rec.t,d)||!targetInside(rec.s,rec.t.owner.location)||!targetInside(rec.s,rec.t.e.location)){pebbles.delete(id);stats.pebbleMisses++;stats.pebbleLast={reason:'target unavailable or expiry',at:rec.last};disposePebble(rec.shot);continue}
 // The Bedrock block event is not always delivered on a zero-damage impact. Read
 // the actual voxel cells along the observed native travel and next game step.
 const valid=rec.shot.isValid,from=valid?rec.shot.location:rec.last,v=valid?rec.shot.getVelocity():rec.velocity;
 const delta={x:from.x-rec.last.x,y:from.y-rec.last.y,z:from.z-rec.last.z};
 const aim=rec.t.e.location,near=Math.hypot(aim.x-from.x,aim.z-from.z),look=near>2?{x:v.x*2,y:v.y*2,z:v.z*2}:v;
 if(campPebbleBlocked(rec.last,delta,q=>typeAt(d,q))||campPebbleBlocked(from,look,q=>typeAt(d,q))){pebbles.delete(id);stats.pebbleBlocks++;stats.pebbleLast={reason:'voxel read',at:from,step:look};disposePebble(rec.shot);continue}
 if(!valid){pebbles.delete(id);stats.pebbleMisses++;stats.pebbleLast={reason:'native ended',at:rec.last};continue}
 rec.last={...from};rec.velocity={...v};
 }catch(e){pebbles.delete(id);stats.pebbleMisses++;stats.pebbleLast={reason:'flight error',detail:String(e).slice(0,100)};disposePebble(rec.shot)}},1);

const water=t=>['minecraft:water','minecraft:flowing_water'].includes(t);
const actualClear=(d,s,q)=>(isCamp(s)?campWorldTarget(q):allowed(ar(s),q,.3))&&(type(s)==='reed_fish'?water(typeAt(d,q))&&typeAt(d,{...q,y:q.y+1})==='minecraft:air':bodyClear(d,q,type(s)==='reed_wader'||type(s)==='marsh_frog'?.22:type(s)==='moss_hart'?.39:.44));
function loaded(d,s,cached=null){return (cached??d.getEntities({type:N+type(s),location:center(s.spawn),maxDistance:30})).filter(e=>{try{
 const tags=e.getTags().filter(t=>t.startsWith('northlife:'));return tags.some(t=>t.startsWith('northlife:'+s.id+':'))||inside(s,e.location)&&(!tags.length||!tags.some(t=>[...slots.keys()].some(id=>t.startsWith('northlife:'+id+':'))))
 }catch{return false}})}
export function northwoodHostiles(d){return [...animals.entries()].flatMap(([id,e])=>{const s=slots.get(id);if(!hostile(s))return [];const r=read(s);return r?.phase==='alive'&&matching(e,s,r)&&living(e)&&(isCamp(s)?campWorldTarget(e.location):inside(s,e.location))&&e.dimension.id===d.id?[{e,wildId:lifeTag(s,r),slot:{species:type(s)}}]:[]})}
// Fish occupy the actual shallow water cell, without scripted teleports.
function swim(d,s,e,m,ps,now){
 const a=e.location,area=ar(s),rows=[...area].map(([code,y])=>{const [x,z]=code.split(',').map(Number);return{x:x+.5,y:y+.12,z:z+.5}}).filter(q=>actualClear(d,s,q));
 const here=rows.find(q=>coord(q)===coord(a));
 const threat=ps.filter(p=>distance(a,p.location)<3.5).sort((x,y)=>distance(a,x.location)-distance(a,y.location))[0];
 if(!m.swim||distance(a,m.swim)<.23||now>m.swimAt||threat){
  const candidates=rows.filter(q=>distance(q,a)>.25&&distance(q,a)<=1.7&&(!threat||distance(q,threat.location)>distance(a,threat.location)+.1));
  m.swim=candidates.length?candidates[(m.patrol++)%candidates.length]:here??rows.sort((x,y)=>distance(x,a)-distance(y,a))[0];m.swimAt=now+60;
  if(threat&&candidates.length)stats.flees++;else if(candidates.length)stats.patrols++;
 }
 const brake=()=>{const v=e.getVelocity();e.applyImpulse({x:-v.x,y:-v.y,z:-v.z})};
 const q=m.swim;if(!q||distance(q,a)>2){brake();warn(s,'outside habitat');return}
 const dx=q.x-a.x,dz=q.z-a.z,n=Math.hypot(dx,dz),speed=Math.min(.065,n/7),v=e.getVelocity(),vx=n>.01?dx/n*speed:0,vz=n>.01?dz/n*speed:0;
 const next={x:a.x+vx*8,y:q.y,z:a.z+vz*8};if(!allowed(area,next,.3)||!water(typeAt(d,next))){brake();m.swim=null;return}
 e.applyImpulse({x:vx-v.x,y:Math.max(-.07,Math.min(.07,(q.y-a.y)*.12))-v.y,z:vz-v.z});if(n>.04)e.setRotation({x:0,y:Math.atan2(-dx,dz)*180/Math.PI});warn(s,'ready')
}
function move(d,s,e,goal,m,now,routeAllowed=true){if(!goal||!inside(s,goal))return false;const from=e.location,dx=goal.x-from.x,dz=goal.z-from.z,n=Math.hypot(dx,dz);
 if(n<.3&&Math.abs(goal.y-from.y)<.6){stopMotion(e);return true}
 if(n<.35&&from.y-goal.y>.6){const q=[...ar(s)].map(([code,y])=>{const [x,z]=code.split(',').map(Number);return{x:x+.5,y,z:z+.5}}).filter(q=>Math.abs(q.y-goal.y)<.1&&Math.hypot(q.x-from.x,q.z-from.z)>.5&&Math.hypot(q.x-goal.x,q.z-goal.z)<=1.2&&actualClear(d,s,q)).sort((p,q)=>distance(p,from)-distance(q,from))[0];if(q&&nextMotion(e,d,q).ok)return true}
 if(n<=1.55&&Math.abs(goal.y-from.y)<=1.2&&actualClear(d,s,goal)&&nextMotion(e,d,goal).ok)return true;
 const q={x:from.x+dx/Math.max(n,.01)*.5,y:from.y,z:from.z+dz/Math.max(n,.01)*.5},yy=ar(s).get(coord(q));
 if(Number.isFinite(yy)&&Math.abs(yy-from.y)<=1.05&&actualClear(d,s,{...q,y:yy})&&Math.abs(goal.y-from.y)<1.1&&nextMotion(e,d,{...goal,y:yy}).ok)return true;
 if(!routeAllowed)return false;
 if((!m.route||m.routeUntil<now||distance(m.goal??from,goal)>2)&&(!m.job||distance(m.goal??from,goal)>2)){m.job=planWalkSteps(d,from,goal,{maxNodes:100,nodesPerSlice:4,allow:p=>allowed(ar(s),p,1.05)});m.route=[];m.routeUntil=now+40;m.goal={...goal}}
 if(m.job){const r=m.job.next();if(!r.done)return false;m.job=null;m.route=r.value??[];m.routeUntil=now+35}
 while(m.route.length&&distance(from,m.route[0])<.35)m.route.shift();
 return !!m.route.length&&nextMotion(e,d,m.route[0]).ok
}
function sampleCampSounds(ps,now){
 const active=new Set(ps.map(p=>p.id));
 for(const id of campSteps.keys())if(!active.has(id))campSteps.delete(id);
 for(const [id,e] of campSounds)if(!active.has(id)||e.until<=now)campSounds.delete(id);
 for(const p of ps)try{
  const current={id:p.id,pos:{...p.location},tick:now,grounded:p.isOnGround===true,sneaking:p.isSneaking===true,sprinting:p.isSprinting===true};
  const evt=campMovementNoise(campSteps.get(p.id),current,now);campSteps.set(p.id,current);if(evt){campSounds.set(p.id,evt);stats.campFootsteps++}
 }catch{}
}
function campActivityRead(e){try{return e?.getProperty(N+'camp_activity')??null}catch{return null}}
function setCampActivity(e,v){
 try{const old=e.getProperty(N+'camp_activity');if(old!==v){e.setProperty(N+'camp_activity',v);if(v===CAMP_ACTIVITY.sleep)stats.campSleeps++;if(v===CAMP_ACTIVITY.watch)stats.campWatches++;if(old===CAMP_ACTIVITY.sleep&&v!==CAMP_ACTIVITY.sleep)stats.campWakes++}}catch{}
}
function wakeCamp(e,m,now){m.sleeping=false;m.awakeUntil=now+100;setCampActivity(e,CAMP_ACTIVITY.awake)}
function campNightRoutine(d,s,e,m,now){
 const tod=world.getTimeOfDay(),a=e.location;
 const plan=campRoutinePlan(campRole(s),tod,{alert:now<(m.awakeUntil??0),clear:q=>actualClear(d,s,q),roof:q=>typeAt(d,{...q,y:q.y+3})===N+'camp_canvas',occupied:q=>d.getEntities({location:q,maxDistance:1.2}).some(v=>v.id!==e.id&&distance(v.location,q)<.9)});
 if(!plan.goal){m.sleeping=false;setCampActivity(e,CAMP_ACTIVITY.awake);return false}
 const code=campRoutineActivity(plan,a,distance);
 if(code===CAMP_ACTIVITY.awake){m.sleeping=false;setCampActivity(e,code);m.diag={...m.diag,mode:plan.mode==='sleep'?'going_to_sleep':'going_to_watch',goal:plan.goal};if(!moveCamp(d,s,e,plan.goal,m,now,.12))stopMotion(e);return true}
 m.sleeping=code===CAMP_ACTIVITY.sleep;setCampActivity(e,code);stopMotion(e);
 m.diag={...m.diag,mode:m.sleeping?'sleep':'lookout',goal:plan.goal};
 if(!m.sleeping&&now>=(m.watchAt??0)){const angles=[-90,-135,-45,0],i=(m.watchIndex??0)%angles.length;e.setRotation({x:0,y:angles[i]});m.watchIndex=i+1;m.watchAt=now+40}
 return true;
}
// One authentic food task per club guard, never per player. All writes read back.
const huntKey=s=>N+'campfood.v1.'+s.id;
const readHunt=s=>huntRecord(world.getDynamicProperty(huntKey(s)));
const saveHunt=(s,r)=>{if(!r)return false;const raw=JSON.stringify(r);world.setDynamicProperty(huntKey(s),raw);return world.getDynamicProperty(huntKey(s))===raw};
const huntHome=center(C.fire),HUNT_STRIKE=Object.freeze({reach:2.6,tellTicks:5,cooldownTicks:20});
const huntHours=()=>{const t=world.getTimeOfDay();return t>=4500&&t<10000};
const huntBound=q=>campWorldTarget(q)&&distance(q,huntHome)<28;
const herdSlotFor=e=>{const s=P.slots.find(s=>s.habitat==='h5'&&matching(e,s,read(s)));return s?read(s):null};
const huntHerd=()=>[...animals.entries()].filter(([id,e])=>slots.get(id)?.habitat==='h5'&&living(e)&&read(slots.get(id))?.phase==='alive'&&huntBound(e.location));
const campFood=(e,v)=>{try{if(e.getProperty(N+'camp_food')!==v)e.setProperty(N+'camp_food',v)}catch{}};
function huntFire(d){try{const b=d.getBlock({x:C.fire[0],y:C.fire[1],z:C.fire[2]});return b?.typeId==='minecraft:campfire'&&b.permutation.getState('extinguished')===false}catch{return false}}
function huntLost(s,r){if(r&&!['idle','done','lost'].includes(r.phase)&&saveHunt(s,{...r,phase:'lost'}))stats.campHuntLost++}
function guardHuntPrey(d,s,e,r,m,now,combat){
 if(combat||m.noise||!huntHours()||!hungry(r,Date.now())||campRole(s)!=='club'){m.huntTarget=null;m.huntScan=null;return null}
 const h=readHunt(s);if(!h||!['idle','done','lost'].includes(h.phase)&&h.guardGen===r.gen){m.huntTarget=null;m.huntScan=null;return null}
 if((m.huntRetry??0)>now||h.created&&Date.now()-h.created<180000&&!['idle','done'].includes(h.phase)){m.huntTarget=null;m.huntScan=null;return null}
 const herd=huntHerd();if(herd.length<3){m.huntTarget=null;m.huntScan=null;return null}
 const a=e.location;
 if(!huntBound(a)){m.huntTarget=null;m.huntScan=null;return null}
 if(!m.huntScan){m.huntScan={until:now+1000};stats.campHuntStarts++}
 if(m.huntScan.until<=now){m.huntScan=null;m.huntTarget=null;m.huntRetry=now+600;return null}
 const rows=herd.filter(([,v])=>distance(a,v.location)<20&&guardSee(d,s,a,v.location)).sort((x,y)=>distance(a,x[1].location)-distance(a,y[1].location));
 const target=rows.find(([,v])=>v.id===m.huntTarget)?.[1]??rows[0]?.[1]??null;
 m.huntTarget=target?.id??null;
 return target;
}
function huntApproach(d,s,e,goal,m,now){
 const a=e.location;
 if(!m.huntApproach||now>=m.huntApproachUntil||distance(goal,m.huntApproachTarget??a)>.55){
  const rows=[];const x=Math.floor(goal.x),z=Math.floor(goal.z),y=Math.floor(goal.y+.06);
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(const dy of [0,-1,1]){
   const q={x:x+dx+.5,y:y+dy,z:z+dz+.5},n=distance(q,goal);
   if(n>=.95&&n<=1.85&&huntBound(q))rows.push({q,n,score:distance(a,q)+Math.abs(n-1.2)*2})
  }
  m.huntApproach=rows.sort((u,v)=>u.score-v.score).slice(0,16).find(row=>actualClear(d,s,row.q)&&guardSee(d,s,row.q,goal))?.q??null;
  m.huntApproachUntil=now+10;m.huntApproachTarget={...goal}
 }
 return m.huntApproach;
}
function huntScout(d,s,e,m,now){
 if(!m.huntScan)return false;
 const a=e.location;
 if(!m.huntScan.goal||!actualClear(d,s,m.huntScan.goal)){
  const rows=[...ar(P.slots.find(v=>v.habitat==='h5'))].map(([code,y])=>{const [x,z]=code.split(',').map(Number);return{x:x+.5,y,z:z+.5}}).filter(q=>huntBound(q)).sort((x,y)=>distance(x,huntHome)-distance(y,huntHome));
  m.huntScan.goal=rows.slice(0,16).find(q=>actualClear(d,s,q))??null;
 }
 const goal=m.huntScan.goal;
 if(!goal)return false;
 if(distance(a,goal)<1.5){if(now>=(m.huntLook??0)){e.setRotation({x:0,y:e.getRotation().y+55});m.huntLook=now+20}stopMotion(e);return true}
 if(!moveCamp(d,s,e,goal,m,now))stopMotion(e);
 m.diag={...m.diag,mode:'hunt_scout',goal};return true;
}
function createHuntDrop(d,s,e,prey,pr,at,now){
 const guard=read(s),m=motions.get(s.id);
 if(guard?.phase!=='alive'||!matching(e,s,guard)||campRole(s)!=='club'||m?.huntStrike?.id!==prey.id||m.huntStrike.gen!==pr.gen||system.currentTick-m.huntStrike.tick>20||!huntBound(at))return;
 const next=huntReserve(readHunt(s),{guardGen:guard.gen,prey:pr.id,preyGen:pr.gen,at,now});
 if(!next||!saveHunt(s,next))return;
 try{
  const item=d.spawnItem(new ItemStack('minecraft:beef',1),at);item.addTag(huntTag(next));
  if(item.getComponent('minecraft:item')?.itemStack?.typeId!=='minecraft:beef'||!item.hasTag(huntTag(next)))return;
  if(saveHunt(s,huntDrop(next,item.id)))stats.campHuntDrops++;
 }catch{}
 m.huntTarget=null;m.huntScan=null;
}
function campHuntFood(d,s,e,m,now,combat){
 if(campRole(s)!=='club')return false;
 const guard=read(s);let h=readHunt(s);
 if(!h||!guard){campFood(e,0);return false}
 const nearFire=distance(e.location,huntHome)<=2.7;
 if(h.phase==='meal_pending'){
  const op=huntMealDecision(h,guard);
  if(op==='verified'){if(saveHunt(s,huntMealDone(h,guard)))stats.campHuntMeals++;campFood(e,0);return false}
  if(op!=='apply'||Date.now()>=h.expires){huntLost(s,h);campFood(e,0);return false}
  if(combat||!nearFire||!huntFire(d)){campFood(e,combat?0:1);return false}
  if(save(s,{...guard,meals:h.beforeMeals+1,lastMeal:h.mealAt})&&saveHunt(s,huntMealDone(h,read(s)))){stats.campHuntMeals++;campFood(e,0)}
  return true
 }
 const checked=huntAbort(h,guard.gen,Date.now());
 if(checked?.phase==='lost'&&h.phase!=='lost'){huntLost(s,h);campFood(e,0);return false}
 if(['idle','done','lost'].includes(h.phase)){campFood(e,0);return false}
 if(combat){m.cookAt=null;campFood(e,0);return false}
 if(h.phase==='dropped'){
  const matches=d.getEntities({type:'minecraft:item',location:h.at,maxDistance:8}).filter(v=>v.hasTag(huntTag(h)));
  const item=matches.length===1&&matches[0].id===h.itemId&&matches[0].getComponent('minecraft:item')?.itemStack?.typeId==='minecraft:beef'?matches[0]:null;
  if(!item){huntLost(s,h);return false}
  const q=item.location,a=e.location;
  if(distance(a,q)<=1.35&&guardSee(d,s,a,q)){
   const take=huntCollect(h,item.id,true,true);
   if(take&&saveHunt(s,take)){item.remove();if(!item.isValid&&saveHunt(s,huntCarry(take,true))){campFood(e,1);stats.campHuntPickups++}}
   stopMotion(e);return true;
  }
  const goal=actualClear(d,s,q)?q:approachCamp(d,s,e,q,m,now);if(!moveCamp(d,s,e,goal,m,now,.2))stopMotion(e);
  m.diag={...m.diag,mode:'hunt_pickup',goal};return true
 }
 if(h.phase==='carrying'){
  campFood(e,1);
  if(nearFire&&huntFire(d)){
   stopMotion(e);faceToward(e,huntHome);m.cookAt??=now;campFood(e,2);
   if(now-m.cookAt>=80){const pending=huntPrepareMeal(h,guard,Date.now(),true,true,true);if(pending&&saveHunt(s,pending)&&save(s,{...guard,meals:pending.beforeMeals+1,lastMeal:pending.mealAt})&&saveHunt(s,huntMealDone(pending,read(s)))){stats.campHuntMeals++;campFood(e,0);m.cookAt=null}}
   m.diag={...m.diag,mode:'hunt_cooking',goal:huntHome};return true;
  }
  m.cookAt=null;
  const goal=approachCamp(d,s,e,huntHome,m,now);
  if(!moveCamp(d,s,e,goal,m,now))stopMotion(e);
  m.diag={...m.diag,mode:'hunt_carry',goal};return true;
 }
 return false;
}
function moveCamp(d,s,e,goal,m,now,tolerance=.3){
 if(!goal||!campWorldTarget(goal)||!actualClear(d,s,goal))return false;
 const from=e.location,dx=goal.x-from.x,dz=goal.z-from.z,n=Math.hypot(dx,dz);
 if(n<tolerance&&Math.abs(goal.y-from.y)<.6){stopMotion(e);m.job=null;m.route=[];return true}
 if(m.goal&&distance(m.goal,goal)>2){m.job=null;m.route=[]}
 // A corner waypoint must be centered before turning, otherwise a native
 // collision can leave a guard leaning against the wall forever.
 while(m.route?.length&&distance(from,m.route[0])<.095)m.route.shift();
 if(!m.job&&!m.route?.length){
  const step={x:from.x+dx/Math.max(n,.01)*Math.min(.5,n),y:from.y,z:from.z+dz/Math.max(n,.01)*Math.min(.5,n)};
  if(Math.abs(goal.y-from.y)<.25&&actualClear(d,s,step)&&nextMotion(e,d,{...goal,y:from.y}).ok)return true;
 }
 if((!m.route?.length||m.routeUntil<now)&&!m.job){
  m.job=planWalkSteps(d,from,goal,{maxNodes:220,nodesPerSlice:6,allow:campWorldTarget});m.route=[];m.routeUntil=now+120;m.goal={...goal};
 }
 if(m.job){const r=m.job.next();if(!r.done)return false;m.job=null;m.route=r.value??[];m.routeUntil=now+100}
 while(m.route?.length&&distance(from,m.route[0])<.095)m.route.shift();
 if(!m.route?.length)return false;
 if(nextMotion(e,d,m.route[0]).ok)return true;
 m.route=[];m.job=null;return false;
}
function patrolGoal(s,m,now,e){if(type(s)==='briar_wolf'){
 const q=P.predator_to_herd[m.patrol%P.predator_to_herd.length];if(distance(e.location,center(q))<1.0||Math.hypot(e.location.x-q[0]-.5,e.location.z-q[2]-.5)<.32&&Math.abs(e.location.y-q[1])<=1.3){m.patrol=(m.patrol+1)%P.predator_to_herd.length}return center(P.predator_to_herd[m.patrol%P.predator_to_herd.length])
 }
 if(!m.patrolGoal||now>=m.patrolAt||distance(e.location,m.patrolGoal)<.4){
  const rows=[...ar(s)].map(([code,y])=>{const [x,z]=code.split(',').map(Number);return {x:x+.5,y,z:z+.5}}).filter(q=>distance(q,e.location)>1.5&&distance(q,e.location)<5);
  m.patrol=(m.patrol+1)%Math.max(rows.length,1);m.patrolGoal=rows[m.patrol]??center(s.spawn);m.patrolAt=now+100;stats.patrols++
 }return m.patrolGoal
}
system.runInterval(()=>{
 if(!ready())return;const start=Date.now(),d=dim(),ps=world.getAllPlayers().filter(validPlayer),now=Date.now(),groupCache=new Map();
 for(const kind of ['reed_wader','moss_hart','briar_wolf',...(campReady()?['camp_watcher']:[]),...(reedReady()?['marsh_frog','reed_fish','reed_stalker']:[])]){const es=new Map();for(const p of ps)for(const e of d.getEntities({type:N+kind,location:p.location,maxDistance:55}))es.set(e.id,e);groupCache.set(kind,[...es.values()])}
 // Explicitly disallow broad permanent spawning; persistent records are only re-observed near a player.
 for(const s of ALL)try{
  if(s.kind==='camp_guard'&&!campReady()||REED.has(s.id)&&!reedReady())continue;
  if(!ps.some(p=>nearSlot(p,s)||isCamp(s)&&groupCache.get(type(s))?.some(e=>matching(e,s,read(s))&&distance(p.location,e.location)<=42))){const e=animals.get(s.id);if(e&&living(e)){stopMotion(e);setWarn(e,false)}animals.delete(s.id);motions.delete(s.id);campAlarms.delete(s.id);warn(s,'inactive');continue}
  const r=read(s);if(!r){warn(s,'corrupt');animals.delete(s.id);continue}
  const es=loaded(d,s,groupCache.get(type(s))),matches=es.filter(e=>matching(e,s,r));
  if(es.some(e=>!matching(e,s,r))||matches.length>1){warn(s,'identity conflict');animals.delete(s.id);continue}
  const observed=ps.some(p=>distance(p.location,center(s.spawn))<24),op=spawnDecision(r,matches.length,now,observed);
  if(op==='conflict'){warn(s,'identity conflict');animals.delete(s.id);continue}
  if(op==='confirm'&&!save(s,{...r,phase:'alive'})){warn(s,'pending');continue}
  if(matches.length===1){animals.set(s.id,matches[0]);roleSync(s,matches[0]);if(isCamp(s)?campWorldTarget(matches[0].location):allowed(ar(s),matches[0].location,1.3))warn(s,'ready');else if(!['outside habitat','returning'].includes(health.get(s.id)))warn(s,'outside habitat');continue}
  animals.delete(s.id);motions.delete(s.id);
  if(op==='unobserved'){warn(s,'unresolved');continue}
  const q=center(s.spawn);if(op!=='spawn'||animals.size>=16||!actualClear(d,s,q)||ps.some(p=>distance(p.location,q)<2)||d.getEntities({location:q,maxDistance:1}).length)continue;
  const pending=prepareSpawn(r);if(!save(s,pending)){warn(s,'pending save');continue}
  const e=d.spawnEntity(N+type(s),type(s)==='reed_fish'?{...q,y:q.y+.12}:q);e.addTag(lifeTag(s,pending));if(!matching(e,s,pending)||!save(s,{...pending,phase:'alive'})){warn(s,'spawn uncertain');continue}animals.set(s.id,e);roleSync(s,e);stats.spawns++;warn(s,'ready');
 }catch{warn(s,'unavailable')}
 stats.peakActive=Math.max(stats.peakActive,animals.size);const ms=Date.now()-start;stats.scanMaxMs=Math.max(stats.scanMaxMs,ms);if(ms>40)stats.scanOver40++
},20);
system.runInterval(()=>{
 publishBattle('camp',[]);if(!animals.size)return;const start=Date.now(),d=dim(),ps=world.getAllPlayers().filter(validPlayer),targets=combatants(d,ps),now=system.currentTick,entries=[...animals.entries()];
 // The predator is serviced every slice; other animals rotate through a capped budget.
 const predator=entries.find(([id])=>type(slots.get(id))==='briar_wolf'),camp=entries.filter(([id])=>isCamp(slots.get(id))),others=entries.filter(e=>e!==predator&&!camp.includes(e)),work=[...camp,...(predator?[predator]:[])];
 if(camp.length)sampleCampSounds(ps,now);
 const budget=Math.max(1,5-camp.length);for(let i=0;i<Math.min(budget,others.length);i++)work.push(others[(cursor+i)%others.length]);if(others.length)cursor=(cursor+budget)%others.length;
 for(const [id,e] of work){if(Date.now()-start>7)break;const s=slots.get(id);try{
  const r=read(s);if(!r||r.phase!=='alive'||!matching(e,s,r)||!living(e)){animals.delete(id);continue}
  const a=e.location;if(type(s)==='reed_fish'){const m=motions.get(id)??{patrol:0,swim:null,swimAt:0};motions.set(id,m);swim(d,s,e,m,ps,now);continue}if(!isCamp(s)&&!allowed(ar(s),a,1.3)){const q=[...ar(s)].map(([code,y])=>{const [x,z]=code.split(',').map(Number);return{x:x+.5,y,z:z+.5}}).filter(q=>distance(a,q)<1.6&&actualClear(d,s,q)).sort((p,q)=>distance(a,p)-distance(a,q))[0];if(q&&nextMotion(e,d,q).ok){warn(s,'returning');continue}stopMotion(e);warn(s,'outside habitat');continue}
  const initial=!motions.has(id)&&type(s)==='briar_wolf'?P.predator_to_herd.reduce((best,q,i)=>distance(center(q),a)<distance(center(P.predator_to_herd[best]),a)?i:best,0):0;const m=motions.get(id)??{strike:initialStrike(),lock:null,routeUntil:0,patrolAt:0,patrol:initial};motions.set(id,m);
  if(hostile(s)){
   const ts=targets.filter(t=>targetInside(s,t.pos));
   if(isCamp(s)&&m.sleeping&&campShift(campRole(s),world.getTimeOfDay())!=='sleep'){m.sleeping=false;setCampActivity(e,CAMP_ACTIVITY.awake)}
   if(isCamp(s)&&!m.lock){for(const [source,alarm] of campAlarms){if(alarm.until<=now){campAlarms.delete(source);continue}m.alarmSeen??=new Map();const lock=campAlarmLock({recipient:id,from:a,alarm,now,targets:ts,seenUntil:m.alarmSeen.get(source)??null});if(lock){m.alarmSeen.set(source,alarm.until);m.lock=lock;stats.campAlarmReceipts++;break}}}
   const old=m.lock,pick=selectCombatant(ts,a,old,now,isCamp(s)?{...CAMP_VISION,sight:t=>(!m.sleeping||old?.id===t.id)&&guardSee(d,s,a,t.pos)&&(old?.id===t.id||distance(a,t.pos)<=campVisualRange(t.kind,t.kind==='player'&&t.e.isSneaking===true)&&campSightCone(a,t.pos,e.getRotation().y))}:{acquire:10,retain:16,hear:3,memory:70,sight:t=>guardSee(d,s,a,t.pos)});m.lock=pick.lock;
   if(isCamp(s)){
    if(pick.lock){m.noise=null;if(m.sleeping)wakeCamp(e,m,now);else setCampActivity(e,CAMP_ACTIVITY.awake)}
    else {
     if(m.noise?.until<=now)m.noise=null;
     const heard=campHearNoise(a,campSounds.values(),now,q=>!guardSee(d,s,a,q));
     if(heard&&m.noise?.id!==heard.id){m.noise=heard;m.noiseScanAt=0;stats.campInvestigations++;if(m.sleeping)wakeCamp(e,m,now);else setCampActivity(e,CAMP_ACTIVITY.awake)}
    }
   }
   if(isCamp(s)&&pick.target&&m.seenTarget!==pick.target.id){
    m.seenTarget=pick.target.id;stats.campSightings++;
    // Alert on new actual visual contact, once per contact; never relay hidden position.
    campAlarms.set(id,{source:id,origin:{...a},id:pick.target.id,last:{...pick.target.pos},until:now+100});
    stats.campAlarms++;try{readableActionBar(pick.target.owner,'ヨルガラが気づいた！')}catch{}
   }else if(isCamp(s)&&!pick.lock)m.seenTarget=null;
   let t=m.strike.until>0?ts.find(t=>t.id===m.strike.target):pick.target,prey=null;
   if(isCamp(s)){
    if(campHuntFood(d,s,e,m,now,!!pick.lock||!!m.noise))continue;
    if(!pick.lock&&!m.noise&&!m.sleeping)prey=guardHuntPrey(d,s,e,r,m,now,false);
    else if(campRole(s)==='club')guardHuntPrey(d,s,e,r,m,now,true);
   }
   if(type(s)==='briar_wolf'&&!t&&hungry(r,Date.now())){
    prey=[...animals.entries()].filter(([k,v])=>type(slots.get(k))==='moss_hart'&&living(v)&&inside(s,v.location)&&distance(a,v.location)<14&&(canSee(d,a,v.location)||distance(a,v.location)<3)).sort((x,y)=>distance(a,x[1].location)-distance(a,y[1].location))[0]?.[1]??null
    if(m.strike.until>0&&prey?.id!==m.strike.target)prey=[...animals.values()].find(v=>v.id===m.strike.target&&living(v)&&inside(s,v.location))??null
   }
   const target=t?.e??prey,range=target?distance(a,target.location):Infinity,visible=!!target&&guardSee(d,s,a,target.location),inRange=!!target&&targetInside(s,target.location);
   const ranged=isCamp(s)&&(m.strike.until>0?m.ranged===true:campRangedEligible(campRole(s),range));
   const step=strike(m.strike,now,target?.id??null,range,visible,inRange,isCamp(s)?(prey?HUNT_STRIKE:ranged?CAMP_THROW:CAMP_STRIKE):undefined);m.strike=step.m;if(step.kind==='tell')m.ranged=ranged;
   if(isCamp(s))m.diag={mode:pick.target?'pursuit':pick.goal?'search':m.noise?'investigate':!inside(s,a)?'return':'patrol',kind:step.kind,role:campRole(s),ranged,range:Number.isFinite(range)?range:null,visible,inside:inRange,target:target?.id??null,tick:now,goal:pick.goal??m.noise?.at??null};
   if(step.kind==='tell'){setWarn(e,true);if(target)faceToward(e,target.location);stopMotion(e);if(prey)stats.preyTells++;else if(t){combatTell(type(s));try{readableActionBar(t.owner,type(s)==='briar_wolf'?'イバラガミが低くうなっている！':ranged?'ヨルガラが小石を構えた！':'ヨルガラが腕を振り上げた！')}catch{}}continue}
   if(step.kind==='warn'){setWarn(e,true);if(isCamp(s)&&target)faceToward(e,target.location);stopMotion(e);continue}
   setWarn(e,false);
   if(step.kind==='hit'){if(t&&ranged){firePebble(d,s,e,t);stopMotion(e);continue}if(t){if(hitCombatant(type(s),d,e,t,type(s)==='camp_watcher'?2:3,{reach:isCamp(s)?CAMP_STRIKE.reach:2.4,inside:q=>targetInside(s,q),sight:(x,y)=>guardSee(d,s,x,y)})){stats.combatHits++;if(isCamp(s))stats.clubHits++;if(t.kind==='summon')stats.companionHits++}}
    else if(prey&&living(prey)&&(isCamp(s)?huntBound(prey.location):inside(s,prey.location))&&distance(a,prey.location)<=(isCamp(s)?HUNT_STRIKE.reach:2.4)&&guardSee(d,s,a,prey.location) ){if(isCamp(s)){const row=herdSlotFor(prey);if(row)m.huntStrike={id:prey.id,gen:row.gen,at:{...prey.location},tick:now}}if(prey.applyDamage(4,{cause:'entityAttack',damagingEntity:e})){stats.preyHits++;if(isCamp(s))stats.campHuntHits++;}}stopMotion(e);continue}
   if(step.kind==='miss'||step.kind==='cooldown'&&(!isCamp(s)||!target||range<=(ranged?CAMP_THROW.reach:CAMP_STRIKE.reach)&&visible)){if(isCamp(s)&&target)faceToward(e,target.location);stopMotion(e);continue}
   // An acquired camp target may be 10–16m away: don't silently patrol instead.
   // Walk to a verified adjacent cell rather than trying to enter an occupied or fire cell.
   let goal;if(isCamp(s)){if(prey){goal=huntApproach(d,s,e,prey.location,m,now);if(!moveCamp(d,s,e,goal,m,now))stopMotion(e);m.diag={...m.diag,mode:'hunt_pursuit',goal};continue}else if(pick.goal){goal=approachCamp(d,s,e,pick.goal,m,now);if(!goal&&actualClear(d,s,pick.goal))goal=pick.goal;if(!target&&distance(a,pick.goal)<2.5){faceToward(e,pick.goal);stopMotion(e);continue}}else if(m.noise){if(distance(a,m.noise.at)<2.2){if(now>=(m.noiseScanAt??0)){e.setRotation({x:0,y:e.getRotation().y+50});m.noiseScanAt=now+18}stopMotion(e);continue}goal=approachCamp(d,s,e,m.noise.at,m,now)??(actualClear(d,s,m.noise.at)?m.noise.at:null)}else if(huntScout(d,s,e,m,now))continue;else if(campNightRoutine(d,s,e,m,now))continue;else goal=!inside(s,a)?center(s.spawn):patrolGoal(s,m,now,e);if(!moveCamp(d,s,e,goal,m,now))stopMotion(e);continue}
   else goal=target&&distance(a,target.location)<7?target.location:pick.goal&&distance(a,pick.goal)<8?pick.goal:patrolGoal(s,m,now,e);
   if(!move(d,s,e,goal,m,now))stopMotion(e);continue
  }
  const neighbors=entries.filter(([k,v])=>k!==id&&slots.get(k).habitat===s.habitat&&living(v)).map(v=>v[1].location);const close=neighbors.find(q=>distance(a,q)<.85);if(close){const q=escapeGoal(ar(s),a,close,neighbors);if(q&&move(d,s,e,q,m,now,false))continue}
  const predator=entries.find(([k,v])=>type(slots.get(k))==='briar_wolf'&&living(v)&&distance(v.location,a)<8)?.[1],player=ps.filter(p=>distance(p.location,a)<(type(s)==='reed_wader'?3.5:4.5)).sort((x,y)=>distance(x.location,a)-distance(y.location,a))[0],hunter=type(s)==='moss_hart'?camp.find(([k,v])=>motions.get(k)?.huntTarget===e.id&&living(v)&&distance(v.location,a)<8)?.[1]:null,threat=predator??hunter??player;
  if(threat){setWarn(e,true);const q=escapeGoal(ar(s),a,threat.location,neighbors);if(q&&move(d,s,e,q,m,now,false)){stats.flees++}else stopMotion(e);continue}
  setWarn(e,false);
  // Herd follows an actual live leader (not a shared teleport), pauses in daylight and moves more at dawn/dusk.
  if(type(s)==='moss_hart'){const leader=entries.filter(([k,v])=>slots.get(k).habitat===s.habitat&&living(v)).sort((u,v)=>u[0].localeCompare(v[0]))[0];if(leader&&leader[0]!==id){const l=leader[1].location,dist=distance(a,l);if(dist>2.5){if(move(d,s,e,l,m,now,false))stats.herdFollows++;continue}else if(dist<2){stopMotion(e);continue}}}
  const hour=world.getTimeOfDay();if(hour>5000&&hour<10500&&now%160<80){stopMotion(e);continue}
  const q=patrolGoal(s,m,now,e);if(!move(d,s,e,q,m,now,false))stopMotion(e)
 }catch{warn(s,'motion unavailable')}}
 const guards=[...animals.entries()].filter(([id,e])=>type(slots.get(id))==='camp_watcher'&&living(e)&&campWorldTarget(e.location));
 const rows=ps.flatMap(p=>{const involved=guards.some(([id])=>{const m=motions.get(id),t=targets.find(t=>t.id===m?.lock?.id);return t?.owner.id===p.id&&targetInside(slots.get(id),p.location)});return involved?[{player:p,key:'northwood_camp_01',entities:guards.map(v=>v[1])}]:[]});publishBattle('camp',rows);
 const elapsed=Date.now()-start;stats.maxMs=Math.max(stats.maxMs,elapsed);if(elapsed>40)stats.motionOver40++
},5);
try{world.afterEvents.entityHurt.subscribe(ev=>{try{const e=ev.hurtEntity;if(e?.typeId!==N+'camp_watcher'||!(ev.damage>0))return;for(const [id,v] of animals){if(v.id!==e.id)continue;const m=motions.get(id);if(m)wakeCamp(e,m,system.currentTick);return}}catch{}})}catch{}
try{world.afterEvents.entityDie.subscribe(ev=>{const e=ev.deadEntity;if(![N+'moss_hart',N+'briar_wolf',N+'camp_watcher',N+'reed_stalker'].includes(e.typeId))return;
 for(const s of ALL)try{const r=read(s);if(r?.phase!=='alive'||!matching(e,s,r))continue;
  if(loaded(dim(),s).some(v=>v.id!==e.id&&matching(v,s,r))){warn(s,'death conflict');return}
  const next=retired(r,Date.now());if(!next||!save(s,next)){warn(s,'death uncertain');return}animals.delete(s.id);motions.delete(s.id);
  const killer=ev.damageSource?.damagingEntity;
  if(type(s)==='moss_hart'&&killer?.typeId===N+'camp_watcher'){
   const guardSlot=C.slots.find(q=>matching(killer,q,read(q)));
   if(guardSlot){let at;try{at={...e.location}}catch{at=motions.get(guardSlot.id)?.huntStrike?.at}if(at)createHuntDrop(dim(),guardSlot,killer,e,{id:s.id,gen:r.gen},at,Date.now())}
   return
  }
  if(type(s)==='moss_hart'&&killer?.typeId===N+'briar_wolf'){
   const predatorSlot=P.slots.find(q=>type(q)==='briar_wolf'),pr=read(predatorSlot);
   if(pr?.phase==='alive'&&matching(killer,predatorSlot,pr)&&save(predatorSlot,{...pr,meals:pr.meals+1,lastMeal:Date.now()}))stats.meals++;
   return
  }
  stats.defeats++;const p=killer?.typeId==='minecraft:player'?killer:killer?companionOwnerFor(killer):null;
  if(hostile(s)&&p&&validPlayer(p)){sendReadable(p,type(s)==='reed_stalker'?'アシカミを倒した。':type(s)==='briar_wolf'?'イバラガミをしりぞけた。森の奥へ進める。':'ヨルガラをしりぞけた。');if(killer.typeId!=='minecraft:player'){const a=getActiveSummon(world,p);if(a.ok&&a.creature&&killer.hasTag('bond:'+a.creature.id))recordSummonActivity(world,p,{kind:'battle',creatureId:a.creature.id,evidenceId:'battle:'+lifeTag(s,r)})}}
  return
 }catch{warn(s,'death unavailable')}
})}catch{}
function regionalStatus(reed){const chosen=ALL.filter(s=>REED.has(s.id)===reed);return {stats:{...stats,activePebbles:pebbles.size},slots:chosen.map(s=>({id:s.id,kind:s.kind,state:read(s),health:health.get(s.id)??'unobserved',loc:animals.get(s.id)?.location??null,activity:isCamp(s)?campActivityRead(animals.get(s.id)):null,hunt:isCamp(s)?readHunt(s):null,motion:(type(s)==='briar_wolf'||isCamp(s))&&motions.has(s.id)?{patrol:motions.get(s.id).patrol,goal:motions.get(s.id).goal??null,route:motions.get(s.id).route?.slice(0,3)??[],planning:!!motions.get(s.id).job,diag:motions.get(s.id).diag??null}:null})),active:chosen.filter(s=>animals.has(s.id)).length}}
export const northwoodLifeStatus=()=>regionalStatus(false);
export const reedLifeStatus=()=>regionalStatus(true);
