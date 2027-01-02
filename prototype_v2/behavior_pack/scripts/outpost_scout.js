import {world,system} from '@minecraft/server';
import {GROUND_GUARD_OUTPOST as P} from './ground_guard_outpost_plan.js';
import {groundTileReady} from './ground_tile.js';
import {slotRecord,prepareSpawn,spawnDecision,retired} from './east_rules.js';
import {recoveryProgress,recoveryCommit} from './outpost_residents.js';
import {canTrainingCredit} from './recovery_rules.js';
import {groundMode} from './ocean.js';
import {principal} from './exploration_rules.js';
import {combatants,currentCombatant,selectCombatant,hitCombatant,combatTell,living} from './combat_targets.js';
import {isStaff} from './staff_rules.js';
import {playerAttack} from './summon_game.js';
import {updateHealthTag} from './entity_health_tag.js';
import {bodyClear,clearLine,canSee,nextMotion,stopMotion,faceToward,planWalkSteps} from './navigation.js';
import {sendReadable} from './display_ja.js';
const N='lanternmap:',T=N+'outpost_scout',K=N+'outpost.scout.v1',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),home=q(P.patrol),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),over=x=>['overworld','minecraft:overworld'].includes(x?.id);
const ready=()=>groundTileReady(P.id),inside=p=>p.x>=872&&p.x<=894&&p.z>=120&&p.z<=155&&!(p.x<875.5&&p.z>=137&&p.z<=145)&&p.y>=-61&&p.y<=-49;
const eligible=p=>{try{return living(p)&&over(p.dimension)&&groundMode(p)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}};
const who=p=>principal(p.name),raw=()=>slotRecord(world.getDynamicProperty(K));
function read(){const s=raw();return s&&(!s.contributions||Array.isArray(s.contributions)&&s.contributions.every(x=>x&&principal(x.who)===x.who&&['player','summon'].includes(x.kind)))?s:null}
function save(s){if(!s)return false;try{const v=JSON.stringify(s);world.setDynamicProperty(K,v);return world.getDynamicProperty(K)===v}catch{return false}}
const tag=s=>'outpost:scout:'+s.gen,match=(e,s)=>{try{return !!s&&e?.typeId===T&&e.hasTag(tag(s))}catch{return false}};
const hm=new Map(P.height.map(([x,z,y])=>[x+','+z,y]));const patrol=[[882,140],[890,143],[883,131]].map(([x,z])=>({x:x+.5,y:hm.get(x+','+z)+1,z:z+.5}));let patrolIndex=0;
let actor=null,lock=null,phase='idle',until=0,target=null,route=[],job=null,goal=null,retry=0,stats={spawns:0,walks:0,tells:0,hits:0,playerHits:0,playerDamage:0,companionHits:0,companionDamage:0,summonVictims:0,defeats:0,credits:0};
function prop(e,k,v){try{if(e.getProperty(N+k)!==v)e.setProperty(N+k,v)}catch{}}
function reset(){lock=null;phase='idle';target=null;route=[];job=null;goal=null;retry=0}
function scan(){if(!ready())return;const dim=d(),ps=world.getAllPlayers().filter(eligible);if(!ps.some(p=>dist(p.location,home)<30)){if(living(actor))stopMotion(actor);actor=null;reset();return}
 try{const r=read();if(!r)return;const all=dim.getEntities({type:T,location:home,maxDistance:32}),es=all.filter(e=>match(e,r));if(all.length!==es.length||es.length>1){actor=null;return}const op=spawnDecision(r,es.length,Date.now(),true);
 if(op==='confirm'&&!save({...r,phase:'alive'}))return;if(es.length===1){actor=es[0];return}
 actor=null;if(op!=='spawn'||!bodyClear(dim,home)||ps.some(p=>dist(p.location,home)<3)||dim.getEntities({location:home,maxDistance:1}).length)return;
 const n={...prepareSpawn(r),contributions:[]};if(!save(n))return;actor=dim.spawnEntity(T,home);actor.addTag(tag(n));actor.nameTag='巡り手の斥候';if(!match(actor,n)||!save({...n,phase:'alive'})){actor=null;return}stats.spawns++;reset()
 }catch{}
}
function move(e,t){const a=e.location;if(dist(a,t)<.25){stopMotion(e);route=[];job=null;goal=null;return}
 if(!goal||dist(goal,t)>.7){route=[];job=null;goal=t;retry=0}
 if(Math.abs(a.y-t.y)<.2&&clearLine(d(),a,t)){const dx=t.x-a.x,dz=t.z-a.z,n=Math.hypot(dx,dz),speed=Math.min(.25,Math.max(.04,n*.2)),v=e.getVelocity();if(n>.02&&bodyClear(d(),{x:a.x+dx/n*.5,y:a.y,z:a.z+dz/n*.5})){e.applyImpulse({x:dx/n*speed-v.x,y:0,z:dz/n*speed-v.z});faceToward(e,t);stats.walks++;return}}
 if(job){const r=job.next();if(r.done){job=null;route=r.value??[];if(!route.length)retry=system.currentTick+20}return}
 if(!route.length){stopMotion(e);if(system.currentTick>=retry)job=planWalkSteps(d(),a,t,{maxNodes:200,nodesPerSlice:10,allow:inside});return}
 while(route.length&&dist(a,route[0])<.10)route.shift();if(route.length&&nextMotion(e,d(),route[0]).ok)stats.walks++;else {route=[];job=null;goal=null}
}
function tick(){const e=actor,r=read();if(!living(e)||r?.phase!=='alive'||!match(e,r))return;try{
 const ps=world.getAllPlayers().filter(eligible).filter(p=>inside(p.location)||dist(p.location,e.location)<12),targets=combatants(d(),ps).filter(t=>inside(t.e.location)),now=system.currentTick;
 updateHealthTag(e,'巡り手の斥候');
 if(e.getProperty(N+'attack_request')===true){e.setProperty(N+'attack_request',false);const hits=ps.filter(p=>isStaff(p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId)&&p.getEntitiesFromViewDirection({maxDistance:4}).some(v=>v.entity.id===e.id));if(hits.length===1)playerAttack(world,hits[0],e,Date.now(),true)}
 const selected=selectCombatant(targets,e.location,lock,now,{acquire:13,retain:20,hear:3,memory:70,sight:t=>canSee(d(),e.location,t.pos)});lock=selected.lock;
 if(phase==='windup'){if(now<until)return;prop(e,'warning',false);prop(e,'striking',true);const t=targets.find(t=>t.id===target);if(t&&hitCombatant('outpost',d(),e,t,4,{reach:3,inside,sight:(a,b)=>canSee(d(),a,b)})){stats.hits++;if(t.kind==='summon')stats.summonVictims++}phase='recover';until=now+12;return}
 if(phase==='recover'){if(now<until)return;prop(e,'striking',false);phase='idle'}
 if(selected.target&&dist(selected.target.pos,e.location)<2.7){stopMotion(e);faceToward(e,selected.target.pos);phase='windup';until=now+10;target=selected.target.id;prop(e,'warning',true);combatTell('outpost');stats.tells++}else if(selected.goal)move(e,selected.goal);else {let point=patrol[patrolIndex%patrol.length];if(!bodyClear(d(),point)||dist(e.location,point)<.6){patrolIndex++;point=patrol[patrolIndex%patrol.length]}move(e,bodyClear(d(),point)?point:home)}
 }catch{}}
system.runInterval(scan,20);system.runInterval(tick,2);
try{world.afterEvents.entityHurt.subscribe(ev=>{if(ev.hurtEntity?.typeId!==T||ev.damage<=0)return;const r=read();if(r?.phase!=='alive'||!match(ev.hurtEntity,r))return;const t=combatants(d(),world.getAllPlayers().filter(eligible)).find(t=>t.e.id===ev.damageSource?.damagingEntity?.id&&currentCombatant(t,d()));if(!t)return;if(t.kind==='summon'){stats.companionHits++;stats.companionDamage+=ev.damage}else stats.playerDamage+=ev.damage;const p=t.owner;if(recoveryProgress(p)?.phase!=='heard')return;const list=r.contributions??[],v={who:who(p),kind:t.kind};if(!list.some(a=>a.who===v.who&&a.kind===v.kind)&&save({...r,contributions:[...list,v]}))stats.playerHits++})}catch{}
try{world.afterEvents.entityDie.subscribe(ev=>{if(ev.deadEntity?.typeId!==T)return;const r=read();if(r?.phase!=='alive'||!match(ev.deadEntity,r))return;const n=retired(r,Date.now());if(!n||!save(n))return;stats.defeats++;for(const p of world.getAllPlayers().filter(eligible)){const list=r.contributions??[];if(canTrainingCredit({hostileDefeated:true,playerContribution:list.some(v=>v.who===who(p)&&v.kind==='player'),companionContribution:list.some(v=>v.who===who(p)&&v.kind==='summon'),near:dist(p.location,home)<22,phase:recoveryProgress(p)?.phase})&&recoveryCommit(p,'trained')){stats.credits++;sendReadable(p,'斥候を追い払った！ ミラに知らせよう。')}}actor=null;reset()})}catch{}
export function outpostHostiles(dim){const r=read();return r?.phase==='alive'&&living(actor)&&match(actor,r)&&actor.dimension.id===dim.id&&inside(actor.location)?[{e:actor,wildId:tag(r),slot:{species:'outpost_scout'}}]:[]}
export function outpostScoutStatus(){return {ready:ready(),state:read(),loc:actor?.location??null,stats:{...stats}}}
