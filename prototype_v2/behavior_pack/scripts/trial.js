import {trialHintText,revealTrialHint} from './trial_hint_rules.js';
import {towaSanctuary,combatPulse} from './towa_combat_rules.js';
import {GUARDIAN_ATTACKS,guardianPattern,reserveGuardianAttack,guardianAttackHits,guardianAttackMarkers,guardianWave} from './guardian_attack_rules.js';
import {windPower,oldGeneration,rewardFinal} from './trial_evidence_rules.js';
import {sendReadable} from './display_ja.js';
import {updateHealthTag} from "./entity_health_tag.js";
import {shrineCenter,shrineFront,shrineReentry,REENTRY_PADS,activeShrineFight,reconcileSeal,SEAL_TYPE,SEAL_CELLS} from "./shrine_battle_gate.js";
import {SHRINE_SPAWN,SHRINE_FLOOR,SHRINE_EXIT,SHRINE_ALTAR,ENTRY_PADS,RETURN_PADS,shrineInside,shrineArena,shrineMarker} from "./shrine_plan.js";
import {shrinePhysicalReady,shrineStatus,shrineInstallKick} from "./trial_shrine.js";
import {getActiveSummon} from "./summon_ledger.js";
import {LEGACY_MARKS,ROOT_PAD,LENS,VANE,LENS_TYPES,VANE_TYPES,TRAIL_KEY,TRAIL_OPS,TRAIL_SIZE,trailRecord,initialTrail,trailPreflight,trailMarker,localTrail,sameCell} from "./trial_trail.js";
import {holdSummonOnPlate,portalCompanion,companionClear} from "./summon_game.js";
import {publishBattle} from "./battle_display.js";
import {world,system} from "@minecraft/server";
import {MARKS,SPAWN,TRIAL_KEY,GUARDIAN,PERSONAL,personal,freshPersonal,savePersonal,puzzle,readTrial,saveTrial,register,strike,victory,principal,inside,playable,activeCompanion,loadedGuardian,guardianTag,isTrialGuardian,trialSource,distance,safeTrialGround,trialPlayerArea,TRIAL_PLAYER_REACH,TRIAL_SUMMON_REACH} from "./trial_rules.js";
import {recordSummonActivity,readSummonLedger} from "./summon_ledger.js";
import {typeAt,canSee,bodyClear,planWalkSteps,nextMotion,stopMotion,horizontal} from "./navigation.js";
import {visibleBlock} from "./investigation.js";
const N="lanternmap:",INIT=N+"initialized_v2",FIX=N+"trial.fixtures.v1",ready=()=>world.getDynamicProperty(INIT)===true,d=()=>world.getDimension("overworld"),air=t=>["minecraft:air","minecraft:cave_air"].includes(t);
const say=(p,s)=>{try{sendReadable(p,"【地図継ぎ】"+s)}catch{}};
const center=m=>({x:m.x+.5,y:m.y+.5,z:m.z+.5});
const near=(p,m,range=4)=>distance(p.location,center(m))<=range&&visibleBlock(p,m,.35,range);
const marker=b=>shrineMarker(b)??trailMarker(b);
export const trialBlock=b=>!!marker(b)||!!(b?.typeId===SEAL_TYPE&&SEAL_CELLS.some(c=>sameCell(c,b.location)));
const names={board:"継ぎ手の石碑",root:"根の碑",light:"光の碑",wind:"風の碑",gate:"試練の門"};
let health="idle",combatState=null,sealHealth="unknown";
const engaged=new Map(),entryAttempts=new Map(),finishedHere=new Set(),replayArmed=new Set();
function fixtureState(){
 const v=world.getDynamicProperty(FIX);if(v===undefined)return {v:1,cursor:0,pending:false};
 try{const s=JSON.parse(v);return s.v===1&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<=LEGACY_MARKS.length&&typeof s.pending==="boolean"&&!(s.cursor===LEGACY_MARKS.length&&s.pending)?s:null}catch{return null}
}
function saveFix(s){const raw=JSON.stringify(s);world.setDynamicProperty(FIX,raw);return world.getDynamicProperty(FIX)===raw}
function occupied(m){const q=center(m);return world.getAllPlayers().some(p=>p.dimension.id===d().id&&distance(p.location,q)<1.5)||d().getEntities({location:q,maxDistance:1.25}).length>0}
function setupLegacy(){
 const s=fixtureState();if(!s)return "corrupt";if(s.cursor===LEGACY_MARKS.length)return LEGACY_MARKS.every(m=>typeAt(d(),m)===m.type)?"ready":"unloaded_or_changed";
 // Preflight entire target before the first write. No replacing another person's blocks.
 for(let i=0;i<LEGACY_MARKS.length;i++){const m=LEGACY_MARKS[i],t=typeAt(d(),m),f=typeAt(d(),{...m,y:m.y-1});if(!t||!f)return "unloaded";if(f!==N+"ground"||(i<s.cursor?t!==m.type:i===s.cursor&&s.pending?!(air(t)||t===m.type):!air(t)))return "conflict"}
 const m=LEGACY_MARKS[s.cursor],t=typeAt(d(),m);if(t===m.type&&s.pending)return saveFix({v:1,cursor:s.cursor+1,pending:false})?"progress":"uncertain";
 if(occupied(m))return "occupied";
 if(!s.pending&&!saveFix({...s,pending:true}))return "uncertain";
 const b=d().getBlock(m);if(!b||!air(b.typeId))return "conflict";b.setType(m.type);
 if(typeAt(d(),m)!==m.type||!saveFix({v:1,cursor:s.cursor+1,pending:false}))return "uncertain";return "progress";
}

function installedLegacy(){return fixtureState()?.cursor===LEGACY_MARKS.length&&LEGACY_MARKS.every(m=>typeAt(d(),m)===m.type)}
const readTrail=()=>trailRecord(world.getDynamicProperty(TRAIL_KEY));
function saveTrail(s){const raw=JSON.stringify(s);world.setDynamicProperty(TRAIL_KEY,raw);return world.getDynamicProperty(TRAIL_KEY)===raw}
const trailReady=()=>readTrail()?.cursor===TRAIL_SIZE;
const seenPower={level:null,tick:null,events:0,positive:0,zero:0,maxCallbackMs:0};
const lightOwners=new Map(),windOwners=new Map();
const rewardDone=new Set(),rewardRetry=new Map();let manifestHealth='idle';
export function trialRedstoneStatus(){return {...seenPower}}
export function trialInstallStep(){
 if(!ready())return "uninitialized";
 let s=readTrail();if(s===undefined)return "trail_corrupt";
 if(s?.cursor===TRAIL_SIZE)return "ready_v2";
 const l=readTrial(world);if(!l)return "trial_corrupt";if(l.encounter)return "encounter_active";
 if(fixtureState()?.cursor!==LEGACY_MARKS.length){const v=setupLegacy();return v==="ready"?"legacy_ready":v}
 for(const m of [LEGACY_MARKS[0],LEGACY_MARKS[4]]){
  const t=typeAt(d(),m),floor=typeAt(d(),{...m,y:m.y-1});
  if(!t||!floor)return "trail_unloaded";if(t!==m.type||floor!==N+"ground")return "trail_conflict";
 }
 s??=initialTrail();
 const status=trailPreflight(s,m=>typeAt(d(),m));if(status!=="safe")return "trail_"+status;
 // Avoid even the first write if any destination / old monument is occupied.
 if(TRAIL_OPS.some(o=>occupied(o.m)))return "trail_occupied";
 const o=TRAIL_OPS[s.cursor];const at=typeAt(d(),o.m);
 if(s.pending&&at===o.after)return saveTrail({v:2,cursor:s.cursor+1,pending:false})?"trail_progress":"trail_uncertain";
 if(!s.pending&&!saveTrail({...s,pending:true}))return "trail_uncertain";
 const b=d().getBlock(o.m);if(!b||!((o.before==="minecraft:air"&&air(b.typeId))||b.typeId===o.before))return "trail_conflict";
 b.setType(o.after);
 if(typeAt(d(),o.m)!==o.after||!saveTrail({v:2,cursor:s.cursor+1,pending:false}))return "trail_uncertain";
 return "trail_progress"
}
export function trialStatus(){const s=readTrial(world),t=readTrail();return {fixture:fixtureState(),trail:t===undefined?{corrupt:true}:t,health,manifestHealth,seal:sealHealth,encounter:s?.encounter?{gen:s.gen,phase:s.encounter.phase,members:s.encounter.members.length}:null,cleared:s?.cleared.length??null,guardian:!!loadedGuardian(d(),s),redstone:trialRedstoneStatus(),shrine:shrineStatus(),physical:trailReady()?TRAIL_OPS.map(o=>({id:o.m.id,pos:{x:o.m.x,y:o.m.y,z:o.m.z},type:typeAt(d(),o.m)})):null}}
function stepHint(s){return trialHintText(s)}
const hintTapAt=new Map();
function hintTap(p,s,open=false){
 if(s.steps.length===3){say(p,stepHint(s));return true}
 const who=principal(p),now=system.currentTick,seed=open&&!s.clue?{...s,clue:true}:s;
 if(hintTapAt.has(who)&&now-hintTapAt.get(who)<12&&seed===s){say(p,stepHint(s));return true}
 if(hintTapAt.size>=128&&!hintTapAt.has(who))hintTapAt.clear();
 hintTapAt.set(who,now);const next=revealTrialHint(seed);
 if(next!==s&&!savePersonal(p,next,world)){say(p,'ヒントの記録を確認できない。もう一度調べよう。');return true}
 say(p,stepHint(next)+(next.hintLevels?.[next.steps.length]<3?'（もう一度調べるとヒントが増える。）':''));return true
}
const selected=p=>p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId;
const freshProof=(m,p)=>{const t=m.get(principal(p));return Number.isFinite(t)&&t>=system.currentTick};
const markProof=(m,p)=>m.set(principal(p),system.currentTick+600);
const rootTarget={x:ROOT_PAD.x+.5,y:ROOT_PAD.y+1,z:ROOT_PAD.z+.5};
function rootReady(p){const a=activeCompanion(world,p,8,false);return !!a&&distance(a.entity.location,rootTarget)<.55&&typeAt(d(),ROOT_PAD)===ROOT_PAD.type&&canSee(d(),p.location,a.entity.location)}
function directRoot(p,s){
 if(rootReady(p))return true;
 if(holdSummonOnPlate(world,p,rootTarget)){say(p,"相棒に重し台へ移動してもらう。上に乗ったら根の碑を調べよう。");return false}
 hintTap(p,s);return false
}
function lightLens(p,b,s){
 if(selected(p)!==N+"field_lantern")return hintTap(p,s)
 if(b.typeId===LENS_TYPES[1]){b.setType(LENS_TYPES[0]);if(typeAt(d(),LENS)!==LENS_TYPES[0])return false;lightOwners.clear();say(p,"いったん灯を消した。もう一度タップして自分の灯具で点灯しよう。");return true}
 if(b.typeId!==LENS_TYPES[0])return false;b.setType(LENS_TYPES[1]);if(typeAt(d(),LENS)!==LENS_TYPES[1])return false;
 markProof(lightOwners,p);say(p,"灯火台が光った！ 隣の灯の碑に光が届いているうちに調べよう。");return true
}
function turnVane(p,b){const i=VANE_TYPES.indexOf(b.typeId);if(i<0)return false;const next=(i+1)%3;seenPower.level=null;seenPower.tick=null;windOwners.clear();b.setType(VANE_TYPES[next]);if(typeAt(d(),VANE)!==VANE_TYPES[next])return false;
 if(next===2){markProof(windOwners,p);say(p,"東！ 風が橋へ流れる。風の碑に伝わったか調べよう。")}
 else {windOwners.delete(principal(p));say(p,next===0?"北へ向いた。":"南へ向いた。")}return true
}
function poweredWind(){
 if(typeAt(d(),VANE)!==VANE_TYPES[2])return false;
 if(typeAt(d(),MARKS[3])!==MARKS[3].type)return false;
 let live;try{live=d().getBlock(MARKS[3])?.getRedstonePower()}catch{}
 return windPower(live,seenPower,system.currentTick)
}
try{system.beforeEvents.startup.subscribe(ev=>ev.blockComponentRegistry.registerCustomComponent(N+"trial_redstone",{onRedstoneUpdate:e=>{
 const start=Date.now();try{if(e.block.dimension.id===d().id&&sameCell(e.block.location,MARKS[3])&&e.block.typeId===MARKS[3].type){seenPower.level=e.powerLevel;seenPower.tick=system.currentTick;seenPower.events++;if(e.powerLevel>0)seenPower.positive++;else seenPower.zero++;}}finally{seenPower.maxCallbackMs=Math.max(seenPower.maxCallbackMs,Date.now()-start)}
}}));console.log("[lanternmap] trial redstone registered")}catch{console.warn("[lanternmap] trial redstone unavailable")}
function intro(p){
 const s=personal(p,world);if(s!==null)return s;
 const v=freshPersonal();if(!savePersonal(p,v,world))return undefined;
 // Do not interrupt the opening or derail the novice route; a trial hint is shown when its physical board is tapped.
 return v;
}
const rewardKey=r=>r.who+'|'+r.gen+'|'+r.cid;
function reward(p,r){if(r.who!==principal(p)||rewardDone.has(rewardKey(r)))return;const a=readSummonLedger(world,p);if(!a.ok||a.active!==r.cid||!a.creatures.some(c=>c.id===r.cid))return;const x=recordSummonActivity(world,p,{creatureId:r.cid,evidenceId:"trial:crossroads:"+r.cid,kind:"battle"});if(rewardFinal(x))rewardDone.add(rewardKey(r));if(x.ok)say(p,"相棒が勇気を示した。"+x.awarded+" XP"+(x.levelUp?"、レベルアップ！":"。"))}
function recoverTrialRewards(players){const l=players.length?readTrial(world):null;if(!l)return;for(const p of players){const r=l.cleared.find(x=>x.who===principal(p));if(!r)continue;const k=rewardKey(r);if(rewardDone.has(k)||(rewardRetry.get(k)??0)>system.currentTick)continue;rewardRetry.set(k,system.currentTick+200);reward(p,r)}}
function available(p){const s=readTrial(world);return s?.cleared.find(r=>r.who===principal(p))}
function arenaLoaded(arena=undefined){if(arena==="shrine")return shrinePhysicalReady(d());return [{x:7,y:70,z:19},{x:22,y:70,z:19},{x:7,y:70,z:23},{x:22,y:70,z:23}].every(c=>typeAt(d(),c)===N+"ground")}
// Appearance belongs only to a verified newly spawned guardian, never a loaded or recovered one.
const APPEAR_TICKS=54;let appearance=null;
function appearanceActive(g,l,now=system.currentTick){return !!appearance&&appearance.id===g.id&&appearance.gen===l?.gen&&now<appearance.until}
function beginAppearance(g,gen){try{g.setProperty(N+"emerging",true);appearance={id:g.id,gen,until:system.currentTick+APPEAR_TICKS};guardianMetrics.appearances++;for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]])d().spawnParticle(N+"opening_glint",{x:g.location.x+x,y:g.location.y+.5,z:g.location.z+z});return true}catch(e){console.warn("[lanternmap] guardian entrance unavailable "+String(e).slice(0,80));return false}}
function finishAppearance(g,l){try{if(appearanceActive(g,l))return false;const stale=g.getProperty(N+"emerging")===true;if(stale)g.setProperty(N+"emerging",false);if(appearance?.id===g.id){appearance=null;guardianMetrics.appearanceEnds++}return true}catch{return true}}
export function trialAppearanceStatus(){return appearance?{gen:appearance.gen,remaining:Math.max(0,appearance.until-system.currentTick)}:null}
function markManifest(s){if(s!==manifestHealth){manifestHealth=s;console.log('[lanternmap] trial manifest '+s)}}
const manifestNotices=new Map();
function manifestNotice(p,text){const who=principal(p),key=manifestHealth+'|'+text,old=manifestNotices.get(who),tick=system.currentTick;if(old?.key===key&&tick-old.tick<200)return;manifestNotices.set(who,{key,tick});say(p,text)}
function retireOlder(g){try{const id=g.id;g.remove();return !d().getEntities({type:GUARDIAN}).some(x=>x.id===id)}catch{return false}}
function manifest(e){
 if(e.encounter?.phase!=="pending"||!arenaLoaded(e.encounter.arena)){markManifest('not_ready');return false}
 const arena=e.encounter.arena,spawn=arena==="shrine"?SHRINE_SPAWN:SPAWN;
 const existing=d().getEntities({type:GUARDIAN}),q=loadedGuardian(d(),e);
 if(existing.length===1&&q){const ok=saveTrial(world,{...e,encounter:{...e.encounter,phase:"active"}});markManifest(ok?'adopted':'save_uncertain');return ok}
 if(existing.length){
  // A single strictly older generation in this verified arena cannot be the pending guardian.
  // Untagged/ambiguous/future entities are not touched.
  const g=existing[0];if(existing.length===1&&oldGeneration(g.getTags(),e.gen)!==null&&trialPlayerArea(g.location,arena)){markManifest(retireOlder(g)?'older_generation_retired':'retire_uncertain');return false}
  markManifest('guardian_identity_unverified');return false;
 }
 if(!safeTrialGround(d(),spawn,arena)||d().getEntities({location:spawn,maxDistance:1.3}).length){markManifest('spawn_occupied');return false}
 let g;try{g=d().spawnEntity(GUARDIAN,spawn);g.addTag(guardianTag(e.gen));if(!g.getTags().includes(guardianTag(e.gen)))throw Error('tag not verified')}catch(e2){
  // Only remove the exact entity returned by this spawn call; never guess an orphan.
  try{if(g?.isValid)g.remove()}catch{}markManifest('spawn_tag_failed');return false
 }
 updateHealthTag(g,"古門の守り手");
 if(!saveTrial(world,{...e,encounter:{...e.encounter,phase:"active"}})){markManifest('save_uncertain');return false}
 markManifest('active');beginAppearance(g,e.gen);console.log("[lanternmap] trial guardian manifest "+e.gen);return true;
}
// The gate is an actual portal into an enclosed, verified shrine. Only existing
// nearby owned companions are transported; no entity is duplicated or invented.
function transfer(p,pads,entering,allowSolo=false){
 const dim=d(),bond=activeCompanion(world,p,entering?12:28,false),ledger=getActiveSummon(world,p);
 if(entering&&!allowSolo&&(!ledger.ok||ledger.creature&&!bond)){say(p,"相棒は近くにいない。一度帰還させ、再召喚するか単身で入り召喚しよう。");return false}
 const old={...p.location},oldBond=bond?{...bond.entity.location}:null;
 let person=null,mate=null,solo=null;
 for(const q of pads){
  if((!entering&&!towaSanctuary(q))||!bodyClear(dim,q,.42)||dim.getEntities({location:q,maxDistance:1.35}).some(e=>e.id!==p.id&&e.id!==bond?.entity.id))continue;
  if(bond){mate=[{x:q.x+2,y:q.y,z:q.z},{x:q.x-2,y:q.y,z:q.z},{x:q.x,y:q.y,z:q.z+1.5},{x:q.x,y:q.y,z:q.z-1.5}].find(r=>(entering?shrineInside(r):r.y===71&&[-.78,0,.78].every(dx=>[-.78,0,.78].every(dz=>towaSanctuary({...r,x:r.x+dx,z:r.z+dz}))))&&companionClear(dim,bond.creature.species,r)&&dim.getEntities({location:r,maxDistance:1.25}).every(e=>e.id===p.id||e.id===bond.entity.id));if(!mate){if(!entering||allowSolo)solo??=q;continue}}
  person=q;break
 }
 if(!person&&solo)person=solo;
 if(!person){say(p,"安全な入退場地点が空いていない。少し待ってください。");return false}
 let moved=false;
 try{
  if(bond&&mate){moved=portalCompanion(world,p,bond,mate);if(!moved&&entering&&!allowSolo)return false}
  p.teleport(person,{keepVelocity:false,checkForBlocks:true});p.clearVelocity?.();
  if(distance(p.location,person)>.8)throw Error("portal readback");
 }catch{if(moved&&oldBond)portalCompanion(world,p,bond,oldBond);if(distance(p.location,old)>.8&&bodyClear(dim,old,.42))try{p.teleport(old,{keepVelocity:false,checkForBlocks:true})}catch{};return false}
 if(!entering&&ledger.ok&&ledger.creature&&!moved)say(p,"相棒は結び笛で帰還して再召喚できる。");
 try{p.spawnParticle(N+"opening_glint",{x:person.x,y:person.y+1,z:person.z})}catch{}
 return true
}
function enterShrine(p,s){
 if(s.steps.length!==3&&!available(p)){say(p,stepHint(s));return true}
 if(!shrinePhysicalReady()){shrineInstallKick();say(p,"祠の門の安全を確認中。少し待ってください。");return true}
 if(transfer(p,ENTRY_PADS,true)){replayArmed.add(principal(p));finishedHere.delete(principal(p));say(p,"古門の祠へ導かれた。相棒と奥の中央まで歩くと守り手が現れる。戦闘中は退路が封じられる。開始前は手前の帰還碑から戻れる。");return true}return true
}
function exitShrine(p){
 if(!shrineInside(p.location))return false;
 const record=readTrial(world),who=principal(p),g=loadedGuardian(d(),record);
 if(activeShrineFight(record?.encounter,g)&&record.encounter.members.some(m=>m.who===who)&&engaged.get(who)===record.gen){say(p,"戦闘中は帰還できない。守り手を倒すか、戦闘が終了するまで待とう。");return true}
 if(!transfer(p,RETURN_PADS,false))return true;
 engaged.delete(who);entryAttempts.delete(who);finishedHere.delete(who);replayArmed.delete(who);
 const l=readTrial(world);if(l?.encounter?.arena==="shrine"&&!world.getAllPlayers().some(q=>playable(q)&&shrineInside(q.location)&&l.encounter.members.some(m=>m.who===principal(q))))saveTrial(world,{...l,encounter:{...l.encounter,phase:"retiring"}});
 say(p,"街に戻った。門から再挑戦できる。");return true
}
function start(p,s,arena=undefined){
 if(!trialPlayerArea(p.location,arena)){say(p,"闘技場の中へ進もう。");return true}
 const a=activeCompanion(world,p,10,false);if(arena==="shrine"&&a&&!shrineArena(a.entity.location)){say(p,"相棒がまだ前室にいる。通路の近くで待ち、闘技場まで一緒に進もう。");return true}if(!a){say(p,"相棒が近くにいない。結び笛で召喚しよう。");return true}
 const w=readTrial(world);if(!w){say(p,"記録を確認できない。");return true}
 if(w.encounter&&w.encounter.arena!==arena){say(p,"先の戦闘が続いている。");return true}
 if(arena!=="shrine"&&available(p)){reward(p,available(p));say(p,"試練の証は獲得済み。");return true}
 const member=w.encounter?.members.find(x=>x.who===principal(p));
 if(member){if(w.encounter.phase==="pending"&&member.cid===a.creature.id){if(manifest(w))say(p,"守り手が目覚めた。");else manifestNotice(p,manifestHealth==="guardian_identity_unverified"?"守り手の記録を確認できない。安全のため戦闘を止めている。":"守り手の出現を確認中。中央で少し待とう。")}else say(p,member.cid===a.creature.id?"戦闘に戻った。":"登録した相棒と再会しよう。");return true}
 const spawn=arena==="shrine"?SHRINE_SPAWN:SPAWN;
 if(!w.encounter&&arenaLoaded(arena)){
  const all=d().getEntities({type:GUARDIAN});const g=all[0];
  if(all.length===1&&oldGeneration(g.getTags(),w.gen+1)!==null&&trialPlayerArea(g.location,arena)){const ok=retireOlder(g);markManifest(ok?'previous_generation_retired':'retire_uncertain');manifestNotice(p,ok?"前の戦闘の守り手を片づけた。少し待って再挑戦しよう。":"守り手を片づけられない。安全のため戦闘を止めている。");return true}
  if(all.length){markManifest('guardian_identity_unverified');manifestNotice(p,"守り手の記録を確認できない。安全のため戦闘を止めている。");return true}
 }
 if(!w.encounter&&(!arenaLoaded(arena)||!safeTrialGround(d(),spawn,arena)||d().getEntities({location:spawn,maxDistance:1.3}).length||d().getEntities({type:GUARDIAN}).length)){say(p,"出現地点の安全を確認できない。");return true}
 const next=register(w,principal(p),a.creature.id,Date.now(),arena);if(!next||!saveTrial(world,next)){say(p,"試練は準備中か定員に達している。");return true}
 if(!w.encounter){try{if(!manifest(next))throw Error("manifest pending")}catch{say(p,"守り手の出現を確認中。中央で少し待とう。");return true}}
 if(arena==="shrine"){engaged.set(principal(p),next.gen);replayArmed.delete(principal(p));say(p,"試練開始！ 退路が封じられる。自分と相棒の両方で攻撃し、守り手の予告から退避しよう。")}else say(p,"試練開始！ 自分と相棒の両方の攻撃を当て、守り手の予告から退避しよう。");return true
}
export function trialTap(p,b){
 const m=marker(b);if(!m||!playable(p)||!near(p,m))return false;
 try{
  if(m.id==="shrineExit")return exitShrine(p);
  const s=intro(p);if(!s){say(p,"記録を確認できない。");return true}
  const win=available(p);
  if(m.id==="shrineAltar"){if(!shrinePhysicalReady()||!shrineInside(p.location))return false;if(s.steps.length!==3&&!win){say(p,stepHint(s));return true}if(!shrineArena(p.location)){say(p,"相棒と中央へ進むと戦闘が始まる。");return true}return start(p,s,"shrine")}
  if(m.id==="gate"&&trailReady()&&(!readTrial(world)?.encounter||readTrial(world).encounter.arena==="shrine"))return enterShrine(p,s);
  if(win){reward(p,win);say(p,"試練の証：獲得済み。");return true}
  const active=readTrial(world)?.encounter;
  if(!trailReady()){
   if(m.id==="gate"&&active&&installedLegacy()&&s.steps.length===3)return start(p,s);
   say(p,"碑の移設を確認中。これまでの記録は保存されている。");return true
  }
  if(![...MARKS,ROOT_PAD,LENS,VANE].some(x=>x.id===m.id&&localTrail(b,x)))return false;
  if(m.id==="board")return hintTap(p,s,true)
  if(m.id==="gate"){if(s.steps.length!==3){say(p,stepHint(s));return true}return start(p,s)}
  if(!s.clue){say(p,"まず南の継承の石碑を調べよう。");return true}
  const required=m.id==="rootPad"?"root":m.id==="lens"?"light":m.id==="vane"?"wind":m.id;
  if(s.steps.length>=3||["root","light","wind"][s.steps.length]!==required){say(p,stepHint(s));return true}
  if(m.id==="lens")return lightLens(p,b,s);
  if(m.id==="vane")return turnVane(p,b);
  if(m.id==="rootPad"){directRoot(p,s);return true}
  if(m.id==="root"&&!directRoot(p,s))return true;
  if(m.id==="light"&&!(freshProof(lightOwners,p)&&typeAt(d(),LENS)===LENS_TYPES[1])){return hintTap(p,s)}
  if(m.id==="wind"&&!(freshProof(windOwners,p)&&poweredWind())){return hintTap(p,s)}
  const out=puzzle(s,m.id,m.id==="root"?rootReady(p):true);
  if(out.state===s||!savePersonal(p,out.state,world))return false;
  lightOwners.delete(principal(p));windOwners.delete(principal(p));try{p.spawnParticle(N+"opening_glint",{x:m.x+.5,y:m.y+1,z:m.z+.5})}catch{}
  say(p,names[m.id]+" "+out.state.steps.length+"/3。 "+stepHint(out.state));return true
 }catch{say(p,"試練の状態を確認できなかった。");return true}
}
export function trialSummary(p){
 const s=personal(p,world),l=readTrial(world),win=l?.cleared.find(x=>x.who===principal(p));if(win)return "試練の証は獲得済み。祠の門から再挑戦できる。";
 if(s===undefined||!l)return "試練の記録を確認できない。";
 const m=l.encounter?.members.find(x=>x.who===principal(p));
 return "地図継承の試練\n"+(m?"戦闘中：自分 "+m.player+" / 相棒 "+(m.summon+(m.defense??0)):!s?.clue?"継承の石碑へ（荷運び拠点の南）。":s.steps.length+"/3。"+stepHint(s))
}
export function trialCue(p){
 if(!playable(p))return null;const s=personal(p,world);if(!s)return null;
 const l=readTrial(world),member=l?.encounter?.members.find(x=>x.who===principal(p));if(member&&trialPlayerArea(p.location,l.encounter.arena))return "試練 "+member.player+" / "+(member.summon+(member.defense??0))+"｜戦闘中は帰還不可";
 if(shrineInside(p.location)&&!l?.encounter&&distance(p.location,center(SHRINE_EXIT))>=3)return "相棒と闘技場の中央へ進むと戦闘開始";
 for(const m of [SHRINE_EXIT,SHRINE_ALTAR,...MARKS,ROOT_PAD,LENS,VANE]){if(distance(p.location,center(m))<4&&near(p,m)&&(localTrail(d().getBlock(m),m)||shrineMarker(d().getBlock(m))?.id===m.id))return (names[m.id]??{shrineExit:"帰還碑",shrineAltar:"古門の祭壇",rootPad:"重し台",lens:"灯火台",vane:"風見"}[m.id])+": タップ"}
 return null
}
export function trialAttack(p,e){
 try{const l=readTrial(world),g=loadedGuardian(d(),l);if(!g||g.id!==e.id||distance(p.location,g.location)>TRIAL_PLAYER_REACH||!canSee(d(),p.location,g.location)||!trialSource(world,d(),l,p))return false;
 if(appearanceActive(g,l)){say(p,"守り手が目覚めている。少し待とう。");return true}
 const id=p.id,now=system.currentTick;if((tapAt.get(id)??0)>now)return true;tapAt.set(id,now+24);
 return g.applyDamage(2,{cause:"entityAttack",damagingEntity:p});
 }catch{return false}
}
// The existing mobile battle menu also addresses a trial guardian, without a hidden command.
export function trialCombatRequest(p){try{const l=readTrial(world),g=loadedGuardian(d(),l);if(!trialPlayerArea(p.location,l?.encounter?.arena)||!l?.encounter?.members.some(m=>m.who===principal(p)))return false;if(!g||!trialAttack(p,g))say(p,"相棒と一緒に、守り手が見える4m以内へ。");return true}catch{return true}}
const tapAt=new Map();
function beforeHurt(ev){
 if(ev.hurtEntity?.typeId!==GUARDIAN)return;
 const l=readTrial(world),g=ev.hurtEntity,a=trialSource(world,d(),l,ev.damageSource?.damagingEntity);if(appearanceActive(g,l)||!isTrialGuardian(g,l)||d().getEntities({type:GUARDIAN}).length>1||!a||distance(ev.damageSource.damagingEntity.location,g.location)>(a.kind==="player"?TRIAL_PLAYER_REACH+.3:TRIAL_SUMMON_REACH+.25)||!canSee(d(),ev.damageSource.damagingEntity.location,g.location)){ev.cancel=true;guardianMetrics.rejectedHits++;return}
}
function afterHurt(ev){
 // Actual guardian damage received by a registered, present summon is a defensive contribution.
 // Do not invent an attack count or credit an unrelated mob/owner/companion.
 try{const l=readTrial(world),g=ev.damageSource?.damagingEntity;
  if(ev.damage>0&&l?.encounter?.arena==="shrine"&&isTrialGuardian(g,l)&&loadedGuardian(d(),l)?.id===g.id){
   const a=trialSource(world,d(),l,ev.hurtEntity);
   if(a?.kind==="summon"){const n=strike(l,a.m.who,a.m.cid,"defense",Date.now());if(n&&saveTrial(world,n)&&!a.m.defense)say(a.p,"相棒が守り手の攻撃を受け止めた！")}
  }
 }catch{}

 if(ev.hurtEntity?.typeId!==GUARDIAN||!(ev.damage>0))return;
 try{const l=readTrial(world),g=ev.hurtEntity;if(!isTrialGuardian(g,l))return;const a=trialSource(world,d(),l,ev.damageSource?.damagingEntity);if(a){const next=strike(l,a.m.who,a.m.cid,a.kind,Date.now());if(next&&saveTrial(world,next)&&a.kind==="player"&&a.m.player===0)say(a.p,"鎧が緩んだ！ 相棒が攻撃に加わる。")}}catch{}
}
function death(ev){
 if(ev.deadEntity?.typeId==="minecraft:player"){try{engaged.delete(principal(ev.deadEntity));entryAttempts.delete(principal(ev.deadEntity));finishedHere.delete(principal(ev.deadEntity));replayArmed.delete(principal(ev.deadEntity))}catch{}return}
 if(ev.deadEntity?.typeId!==GUARDIAN)return;
 try{const l=readTrial(world),tags=ev.deadEntity.getTags();if(!l?.encounter||!tags.includes(guardianTag(l.gen)))return;const next=victory(l,l.gen);if(!next||!saveTrial(world,next))return;combatState=null;
 if(l.encounter.arena==="shrine"){for(const m of l.encounter.members){finishedHere.add(m.who);engaged.delete(m.who);replayArmed.delete(m.who)}for(const p of world.getAllPlayers().filter(q=>playable(q)&&shrineInside(q.location))){finishedHere.add(principal(p));replayArmed.delete(principal(p))}updateSeal(false,[])}
 for(const p of world.getAllPlayers().filter(playable)){const r=next.cleared.find(x=>x.who===principal(p)&&x.gen===l.gen);if(r){say(p,"試練を克服！ 地図継ぎの証を手帳に記録した。自分の地図を作る旅が始まる。");reward(p,r)}else if(l.encounter.members.some(x=>x.who===principal(p)&&x.replay))say(p,"再挑戦クリア！ 以前の証と報酬はそのまま。");else if(l.encounter.members.some(x=>x.who===principal(p)))say(p,"守り手は倒れた。次は自分も攻撃し、相棒と力を合わせよう。門から再挑戦できる。")}
 console.log("[lanternmap] trial defeated "+l.gen+" proofs "+next.cleared.filter(x=>x.gen===l.gen).length);
 }catch{console.warn("[lanternmap] trial death proof unconfirmed")}
}
function brake(e){try{const v=e.getVelocity();e.applyImpulse({x:-v.x,y:0,z:-v.z})}catch{}}
function face(e,p){const a=e.location;e.setRotation({x:0,y:Math.atan2(a.x-p.x,p.z-a.z)*180/Math.PI})}
let absentAt=0;
const guardianMetrics={hitsPlayer:0,hitsSummon:0,tells:0,routes:0,blocked:0,misses:0,rejectedHits:0,appearances:0,appearanceEnds:0,bites:0,waves:0,fury:0,waveHits:0,evaded:0};
export function trialCombatMetrics(){return {...guardianMetrics}}
export function trialGuardianAttackSnapshot(){const s=combatState;return s?.wind?.attack?{...s.wind.attack,origin:{...s.wind.attack.origin},direction:{...s.wind.attack.direction}}:null}
let trialCompanionsAt=-100,trialCompanionsGen=-1,trialCompanions=[];
function guardianMove(g,q,arena,fury){
 if(arena!=="shrine")return nextMotion(g,d(),q).ok;
 return combatPulse(g,q,{speed:fury ? .34 : .27,period:4,clear:p=>safeTrialGround(d(),p,arena),detour:true});
}
function guardianWalk(g,target,s,now,arena,fury=false){
 const at=g.location,b=target.location;
 const direct=horizontal(at,b);
 if(!s.route&&!s.job&&direct>0.2&&canSee(d(),at,b)){
  const n=Math.min(1.0,direct),q={x:at.x+(b.x-at.x)/direct*n,y:arena==="shrine"?SHRINE_FLOOR:71,z:at.z+(b.z-at.z)/direct*n};
  if([.25,.5,.75,1].every(t=>safeTrialGround(d(),{x:at.x+(q.x-at.x)*t,y:arena==="shrine"?SHRINE_FLOOR:71,z:at.z+(q.z-at.z)*t},arena))&&guardianMove(g,q,arena,fury)){guardianMetrics.routes++;return}
 }
 if(s.route&&(!s.goal||distance(s.goal,b)>1.6)){s.route=null;s.job=null}
 if(!s.route){
  if(!s.job||distance(s.job.goal,b)>1.3||distance(s.job.from,at)>.6)s.job={from:{...at},goal:{...b},gen:planWalkSteps(d(),at,b,{talk:true,maxNodes:240,nodesPerSlice:12,allow:q=>safeTrialGround(d(),q,arena)})};
  const r=s.job.gen.next();if(!r.done){brake(g);return}
  s.job=null;if(!r.value?.length){guardianMetrics.blocked++;brake(g);s.retry=now+20;s.retarget=true;return}
  s.route=r.value;s.goal={...b};guardianMetrics.routes++;
 }
 while(s.route.length&&horizontal(at,s.route[0])<.15&&Math.abs(at.y-s.route[0].y)<.3)s.route.shift();
 if(!s.route.length){s.route=null;brake(g);return}
 const q=s.route[0],dx=q.x-at.x,dz=q.z-at.z,h=Math.hypot(dx,dz);
 if(h<.05){s.route=null;brake(g);return}
 const next={x:at.x+dx/h*Math.min(h,.55),y:at.y,z:at.z+dz/h*Math.min(h,.55)};
 if(!safeTrialGround(d(),next,arena)||!guardianMove(g,q,arena,fury)){s.route=null;s.retry=now+15;brake(g);guardianMetrics.blocked++}
}
function guardianVisual(g,{alert=false,wave=false,impact=false}={}){try{for(const [key,value] of [["alert",alert],["shockwave",wave],["impact",impact]])if(g.getProperty(N+key)!==value)g.setProperty(N+key,value)}catch{}}
function guardianMarkerBurst(attack){try{for(const q of guardianAttackMarkers(attack))if(shrineArena(q)&&canSee(d(),attack.origin,q))d().spawnParticle(N+"guardian_danger",q)}catch{}}
function shrineGuardianCombat(g,l,s,choices,t,participants,now){
 const a=g.location,b=t.e.location,c=g.getComponent("minecraft:health"),hp=c?.currentValue??32,max=c?.effectiveMax??c?.defaultValue??32,fury=hp<=max/2;
 if(fury&&!s.fury){s.fury=true;guardianMetrics.fury++;for(const p of participants)say(p,"守り手の輪が激しく光り始めた！")}
 const warning=s.wind?.attack?(guardianWave(s.wind.attack.key)?"床を揺らす攻撃が来る！":"正面にかみつき攻撃！"):"";
 publishBattle("trial",participants.map(player=>({player,key:String(l.gen),entities:[g],warning})));
 if(s.wind?.attack){
  const attack=s.wind.attack,conf=GUARDIAN_ATTACKS[attack.key];brake(g);
  // Preserve the position and direction announced at the start; no target homing during the tell.
  face(g,{x:attack.origin.x+attack.direction.x,y:attack.origin.y,z:attack.origin.z+attack.direction.z});
  if(now<attack.due)return;
  const isWave=guardianWave(attack.key);let count=0;
  for(const q of choices){if(!trialSource(world,d(),l,q.e))continue;const loc=q.e.location;
   if(guardianAttackHits(attack,loc,a,canSee(d(),a,loc))){
    if(q.e.applyDamage(conf.damage,{cause:"entityAttack",damagingEntity:g})){count++;if(q.kind==="player")guardianMetrics.hitsPlayer++;else guardianMetrics.hitsSummon++;if(isWave)guardianMetrics.waveHits++}
   }else if(distance(a,loc)<conf.reach+3)guardianMetrics.evaded++;
  }
  if(!count)guardianMetrics.misses++;s.wind=null;s.cool=now+conf.recovery;s.impactUntil=now+8;s.retarget=true;guardianVisual(g,{wave:isWave,impact:true});
  try{d().spawnParticle(N+"opening_glint",{x:a.x,y:a.y+.5,z:a.z})}catch{}return;
 }
 if(s.impactUntil>now){brake(g);return}
 guardianVisual(g);
 const kind=guardianPattern(s.attackCount??0,hp,max),conf=GUARDIAN_ATTACKS[kind],radius=guardianWave(kind)?conf.reach-.5:conf.reach-.45;
 if(distance(a,b)<=radius&&canSee(d(),a,b)){
  brake(g);s.route=null;s.job=null;face(g,b);
  if(now<s.cool)return;
  const attack=reserveGuardianAttack(kind,a,b,now);if(!attack)return;
  s.attackCount=(s.attackCount??0)+1;s.wind={attack,id:t.e.id,owner:t.p.id,kind:t.kind,due:attack.due};guardianMetrics.tells++;
  if(guardianWave(kind))guardianMetrics.waves++;else guardianMetrics.bites++;
  guardianVisual(g,{alert:true,wave:guardianWave(kind)});guardianMarkerBurst(attack);return;
 }
 if(now<s.retry){brake(g);return}
 guardianWalk(g,t.e,s,now,"shrine",fury);
}
let retiringReported=null;
function combat(){
 const l=readTrial(world),enc=l?.encounter;publishBattle("trial",[]);if(!enc){absentAt=0;appearance=null;return}
 const arena=enc.arena,participants=world.getAllPlayers().filter(q=>playable(q)&&trialPlayerArea(q.location,arena)&&enc.members.some(m=>m.who===principal(q)));
 const here=participants.length>0;
 if(enc.phase==="retiring"){
  if(!arenaLoaded(arena))return;
  const all=d().getEntities({type:GUARDIAN}),g=loadedGuardian(d(),l);
  if(all.length>1||all.length===1&&!g){if(here&&retiringReported!==l.gen){retiringReported=l.gen;for(const p of participants)say(p,'守り手の状態を確認できない。一度退避してね。')}return}
  if(here&&g){
   if(saveTrial(world,{...l,encounter:{...enc,phase:"active"}})){absentAt=0;combatState=null;retiringReported=null;for(const p of participants)say(p,'試練に戻った。戦闘を再開する。');console.log("[lanternmap] trial retiring resumed")}
   return;
  }
  if(g)g.remove();
  if(d().getEntities({type:GUARDIAN}).length===0&&saveTrial(world,{...l,encounter:null})){absentAt=0;combatState=null;retiringReported=null;for(const m of enc.members){engaged.delete(m.who);entryAttempts.delete(m.who)}for(const p of participants)say(p,'試練を仕切り直した。また部屋の中央へ進もう。');console.log("[lanternmap] trial abandoned safely")}
  return;
 }
 if(!here){if(!absentAt)absentAt=Date.now();if(Date.now()-absentAt>=(arena==="shrine"?20000:120000)&&arenaLoaded(arena)){const all=d().getEntities({type:GUARDIAN});if(all.length===0||all.length===1&&loadedGuardian(d(),l))saveTrial(world,{...l,encounter:{...enc,phase:"retiring"}})}}else absentAt=0;
 const g=loadedGuardian(d(),l);if(!g)return;updateHealthTag(g,"古門の守り手");
 if(enc.phase==="pending"){saveTrial(world,{...l,encounter:{...enc,phase:"active"}});return}
 if(appearanceActive(g,l)){brake(g);publishBattle("trial",participants.map(player=>({player,key:String(l.gen),entities:[g],warning:"守り手が目覚めている…"})));return}
 finishAppearance(g,l);
 if(!here){brake(g);guardianVisual(g);combatState=null;return}
 const now=system.currentTick,a=g.location;if(arena==="shrine"&&!trialPlayerArea(a,arena)){brake(g);return}
 if(!combatState||combatState.gen!==l.gen)combatState={gen:l.gen,wind:null,cool:now+15,target:null,route:null,job:null,retry:0};
 const s=combatState;
 if(now-trialCompanionsAt>=20||trialCompanionsGen!==l.gen){trialCompanionsAt=now;trialCompanionsGen=l.gen;trialCompanions=participants.flatMap(p=>{const x=activeCompanion(world,p,20,false),m=enc.members.find(m=>m.who===principal(p));return x&&m?.cid===x.creature.id?[{e:x.entity,p,kind:"summon"}]:[]})}
 const choices=[...participants.map(p=>({e:p,p,kind:"player"})),...trialCompanions.filter(x=>{try{return x.e.isValid&&x.e.getComponent("minecraft:health").currentValue>0&&trialPlayerArea(x.e.location,arena)&&participants.some(p=>p.id===x.p.id)}catch{return false}})];
 // Retain the target until it actually leaves the encounter; periodically allow a nearer opponent a turn after an attack.
 let t=choices.find(x=>x.e.id===s.target);
 if(!t||(!s.wind&&now>=s.cool&&s.retarget===true)){t=choices.sort((x,y)=>distance(x.e.location,a)-distance(y.e.location,a))[0];s.retarget=false}
 if(!t){brake(g);guardianVisual(g);return}
 if(s.target!==t.e.id){s.target=t.e.id;s.route=null;s.job=null;if(arena!=="shrine")s.wind=null}
 if(arena==="shrine"){shrineGuardianCombat(g,l,s,choices,t,participants,now);return}
 const b=t.e.location,dist=distance(a,b);
 publishBattle("trial",participants.map(player=>({player,key:String(l.gen),entities:[g],warning:s.wind?.owner===player.id?(s.wind.kind==="summon"?"相棒に攻撃予告！":"後ろへ退避！"):""})));
 face(g,b);
 if(s.wind){
  if(now<s.wind.due){brake(g);return}
  const q=choices.find(x=>x.e.id===s.wind.id);
  if(q&&distance(a,q.e.location)<=3.15&&canSee(d(),a,q.e.location)&&trialSource(world,d(),l,q.e)){
   if(q.e.applyDamage(3,{cause:"entityAttack",damagingEntity:g})){if(q.kind==="player")guardianMetrics.hitsPlayer++;else guardianMetrics.hitsSummon++}
  }else guardianMetrics.misses++;
  s.wind=null;s.cool=now+48;s.retarget=true;return
 }
 if(dist<=2.85&&canSee(d(),a,b)){
  brake(g);s.route=null;s.job=null;
  if(now>=s.cool){s.wind={id:t.e.id,owner:t.p.id,kind:t.kind,due:now+20};guardianMetrics.tells++;try{g.setProperty(N+"alert",true);d().spawnParticle(N+"opening_glint",{x:a.x,y:a.y+1.5,z:a.z})}catch{}}return
 }
 try{g.setProperty(N+"alert",false)}catch{}
 if(now<s.retry){brake(g);return}
 guardianWalk(g,t.e,s,now,arena)
}

// Reconcile a real gate only with authorized live members inside. A foreign
// block, occupied opening, or unloaded chunk is never overwritten.
function updateSeal(close,actors){
 const result=reconcileSeal(d(),close,actors);if(sealHealth!==result){sealHealth=result;console.log("[lanternmap] shrine seal "+result)}
}
function shrineEntryTick(){
 const players=world.getAllPlayers().filter(playable),online=new Set(players.map(principal));
 for(const key of engaged.keys())if(!online.has(key))engaged.delete(key);
 for(const set of [finishedHere,replayArmed])for(const key of set)if(!players.some(p=>principal(p)===key&&shrineInside(p.location)))set.delete(key);
 for(const key of entryAttempts.keys())if(!players.some(p=>principal(p)===key&&shrineCenter(p.location)))entryAttempts.delete(key);
 const inShrine=players.filter(p=>shrineInside(p.location));
 let l=readTrial(world),g=loadedGuardian(d(),l);
 // A pending spawn may be retried only from its existing registered member.
 if(inShrine.length&&shrinePhysicalReady()){
  for(const p of inShrine){
   if(!shrineCenter(p.location))continue;
   const who=principal(p),member=l?.encounter?.members.find(m=>m.who===who);
   if(!l||finishedHere.has(who)||member&&l.encounter.phase==="active"||!l.encounter&&available(p)&&!replayArmed.has(who))continue;
   if((entryAttempts.get(who)??0)>system.currentTick)continue;
   entryAttempts.set(who,system.currentTick+40);
   const s=personal(p,world);if(!s||s.steps.length!==3&&!available(p)){say(p,"三つの碑を調べてから闘技場へ進もう。");continue}
   start(p,s,"shrine");l=readTrial(world);
  }
  g=loadedGuardian(d(),l);
 }
 const enc=l?.encounter,active=activeShrineFight(enc,g);
 if(active){
  const here=inShrine.filter(p=>shrineArena(p.location)&&enc.members.some(m=>m.who===principal(p)));
  for(const p of here)engaged.set(principal(p),l.gen);
  // Prevent retreat even during a temporarily occupied (not yet solid) gate.
  // A dead/disconnected player is not forced in; a returning member can
  // approach the opening and voluntarily re-enter with the existing summon.
  for(const p of inShrine){
   const who=principal(p);if(!shrineFront(p.location)||!enc.members.some(m=>m.who===who))continue;
   if(engaged.get(who)===l.gen){if(transfer(p,REENTRY_PADS,true,true))say(p,"戦闘中のため闘技場へ戻された。");continue}
   if(here.length&&shrineReentry(p.location)){if(transfer(p,REENTRY_PADS,true))say(p,"登録済みの戦闘に戻った。")}
  }
  const participants=players.filter(p=>shrineArena(p.location)&&enc.members.some(m=>m.who===principal(p)));
  const outsider=players.some(p=>shrineArena(p.location)&&!enc.members.some(m=>m.who===principal(p)));
  const actors=[...players,...d().getEntities({location:{x:15.5,y:59,z:18.5},maxDistance:7})];
  updateSeal(participants.length>0&&!outsider,actors);
 }else if(inShrine.length||sealHealth==="sealed"||sealHealth==="occupied"||sealHealth==="conflict"||sealHealth==="uncertain"){
  updateSeal(false,[]);
  if(!enc||enc.phase==="retiring")engaged.clear();
 }
}
system.runInterval(()=>{if(!ready())return;try{const players=world.getAllPlayers().filter(playable);for(const p of players)intro(p);recoverTrialRewards(players);for(const [who,v] of manifestNotices)if(system.currentTick-v.tick>1200)manifestNotices.delete(who);for(const map of [lightOwners,windOwners])for(const [key,at] of map)if(at<system.currentTick)map.delete(key);if(players.some(p=>distance(p.location,center(MARKS[0]))<34)){const result=trialInstallStep();if(result!==health){health=result;console.log("[lanternmap] trial fixtures "+result)}if(trailReady()&&!readTrial(world)?.encounter&&!shrinePhysicalReady())shrineInstallKick()}}catch{}},60);
system.runInterval(()=>{if(ready())try{combat()}catch{}},4);
system.runInterval(()=>{if(ready())try{shrineEntryTick()}catch(e){console.warn("[lanternmap] shrine entry check "+String(e).slice(0,80))}},10);
for(const [event,handler] of [[world.beforeEvents.entityHurt,beforeHurt],[world.afterEvents.entityHurt,afterHurt],[world.afterEvents.entityDie,death]]){try{event.subscribe(handler);console.log("[lanternmap] trial registered "+handler.name)}catch{console.warn("[lanternmap] trial unavailable "+handler.name)}}
