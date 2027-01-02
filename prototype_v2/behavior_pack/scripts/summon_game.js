import {starterMeteCaptureAllowed} from './summon_catalog.js';
import {inOutpost,outpostCrossing,regionalCombatTarget,regionalCombatPosition,finalCombatPosition} from './outpost_navigation.js';
import {GROUND_GUARD_OUTPOST as O,GROUND_GUARD_OUTPOST_SHA as OSHA} from './ground_guard_outpost_plan.js';
import {journal as tileJournal} from './coast_rules.js';
const outpostReady=w=>tileJournal(w.getDynamicProperty('lanternmap:ground_tile.'+O.id+'.v1'),OSHA,O.volumes.length)?.phase==='complete';
import {towaCombatPosition,towaCombatTarget,towaFollowArea,TOWA_COMPANION,combatPulse} from './towa_combat_rules.js';
import {CLAW_VEIN as clawPlan} from './claw_vein_plan.js';
const clawVeinStance=clawPlan.stance,clawVeinFace=clawPlan.face;
let clawApi=null;export function configureClawVein(api){clawApi=api}
import {canClaw,clawWorkDecision,CLAW_WORK_MS} from './claw_vein_rules.js';
import {SUMMON_ENTITY_TYPES as types,SUMMON_RADIUS as width,SUMMON_HEADROOM as height,SUMMON_ATTACK,DEFEAT_CONTRACTS} from './summon_catalog.js';
import {isStaff,staffDamage} from './staff_rules.js';
import {presentArrival,presentRecall} from './summon_presentation.js';
import {stairSweep,companionEgressTarget,stairMotionSpeed} from './companion_stairs.js';
import {arrivedHoldWaypoint,nativeHoldPlate,holdPlateType,holdsExactPlate} from './companion_hold_rules.js';
import {continuousFollowTrail,followTooFar,followLookAhead,followCatchSpeed,rememberWalkedOwner} from './companion_follow_rules.js';
import {resolveCompanionDeath} from './companion_death_identity.js';
import {TIDAL_SPECIES,tidalClear,tidalSpawn,tidalFollowGoal,tidalNext,tidalDistance,tidalLine} from './tidal_companion_rules.js';
import {ENTITY as ABYSS_ENTITY} from './ocean_rules.js';
import {BASIC_WHISTLE,whistleProfile,isWhistle,allowsSummon,inventoryWhistle,selectedWhistle,applyWhistleBonus} from './whistle_rules.js';
import {sendReadable,readableActionBar} from './display_ja.js';
import {hungerSnapshot,summonCost,writeHunger,FOOD_GUIDE} from './hunger_rules.js';
import {harvestPartnerDecision,harvestPartnerKey,HARVEST_PARTNER_MS,HARVEST_PARTNER_COOLDOWN_MS,HARVEST_PARTNER_MIN_HUNGER,canForage,locateReadyWood,FORAGE_COOLDOWN_MS,readyWood,woodApproach,leadPhase,canGlow,glowDecision,GLOW_DURATION,GLOW_COOLDOWN_MS,glowKey,GLOW_COST} from './summon_ability_rules.js';
import {NODES,HIGHLAND_NODES,OUTPOST_NODES} from './forage_rules.js';
import {highlandReady} from './ecology.js';
import {activeCompanion} from './trial_rules.js';
import {ALCHEMY_USE_KEY} from './alchemy_plan.js';
import {updateHealthTag} from "./entity_health_tag.js";
import {tradeAtCounter} from './trade_venue.js';
import {configureCombatTargets} from "./combat_targets.js";
// Physical adapter: chat is a request, never a proof. All ownership/evidence are server-side.
import {readSummonLedger,captureSummon,claimDefeatContract,recordSummonActivity,setActiveSummon,recordSummonDeath,offerSummon,acceptSummonOffer,isSummonOfferSender,cancelSummonOffer,isCapturedWild,getActiveSummon} from './summon_ledger.js';
import {manifestGeneration,matchesManifest,reserveManifest,whistleIntent} from './summon_manifestation.js';
import {loadedWild,ecoIdentity,ecologyClear,readEcology,retireCaptured} from './ecology.js';
import {trialTarget,readTrial,saveTrial,replaceTrialCompanion,trialPlayerArea,principal as trialPrincipal} from "./trial_rules.js";
import {shrineCrossing} from "./shrine_plan.js";
import {storyMissionEligible} from './story_chapter.js';
import {typeAt,canSee,nextMotion,stopMotion,planWalk,planWalkSteps,faceToward} from './navigation.js';
import {LAYOUT} from './layout.js';
import {SURVEYS,SURVEY_TYPE} from './investigation.js';
import {EAST_PLAN} from './east_plan.js';
import {DRAIN_PLAN} from './drain_plan.js';
let eastCaptureVeilback=()=>false,eastHostiles=()=>[],eastNodeState=()=>null;
export function configureEastSummons(adapter){({capture:eastCaptureVeilback,hostiles:eastHostiles,node:eastNodeState}=adapter)}
const AIR=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']);
const FLOOR=new Set(["lanternmap:clay_ground",'lanternmap:ground','lanternmap:moss','lanternmap:stone','lanternmap:path','lanternmap:beam','lanternmap:plaster','lanternmap:metal','lanternmap:sluice_rail','lanternmap:sluice_plate_off','lanternmap:sluice_plate_on','lanternmap:trial_root_plate','lanternmap:trial_shrine_tile','lanternmap:trial_shrine_inlay','lanternmap:north_plate_off','lanternmap:north_plate_on','minecraft:stone_bricks']);
export const PLAYER_ATTACK_REACH=4.2,ACQUIRE=8,RETAIN=12,OWNER_LEASH=18;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const principal=p=>p.name.normalize('NFC').toLowerCase();
function hash(s,seed){let h=seed;for(const x of s){h=Math.imul(h^x.codePointAt(0),16777619)}return (h>>>0).toString(16)}
const personId=p=>hash(principal(p),2166136261)+hash(principal(p),1234567);
const bondTag=e=>{try{return e.getTags().find(t=>/^bond:s[1-9]\d*$/.test(t))?.slice(5)}catch{return null}};
function entities(d){return Object.values(types).flatMap(type=>d.getEntities({type})).filter(e=>!!bondTag(e))}
const owners=new Map(),guards=new Set(),attackDue=new Map(),xpChecked=new Set(),routes=new Map(),trialRoutes=new Map(),offerLinks=new Map(),participation=new Map();
const stairMotions=new Map();
let clawJob=null,clawLast="idle";export function clawAbilityDiagnostic(){return clawLast}
const civicWork=new Map(),playerAttackAt=new Map(),puzzleHolds=new Map(),forageLeads=new Map(),combatTargets=new Map(),routeJobs=new Map(),manifestations=new Map(),lastSummon=new Map(),senseDue=new Map();
// The observed canonical identity survives a motion/scan removal until a real death event arrives.
const deathIdentities=new Map();
function observeManifest(id,v,now=Date.now()){manifestations.set(id,v);deathIdentities.set(v.entityId,{...v,id,expires:now+60000});}
let hostiles=[],routeBudget=0,combatWorld=null;
export const summonAttack=c=>Math.min(7,(SUMMON_ATTACK[c.species]??2)+Math.floor((Math.max(1,c.level)-1)/8));
export function companionParticipated(p,id,wildId,now=Date.now()){const r=participation.get(wildId+"|"+p.id);return !!r&&r.owner===p.id&&r.id===id&&now-r.at<=30000}
const lastKey=p=>'lanternmap:summon.last.v1.'+encodeURIComponent(principal(p));
function rememberSummon(world,p,id){lastSummon.set(principal(p),id);try{world.setDynamicProperty(lastKey(p),id)}catch{}}
function lastSelected(world,p){try{return lastSummon.get(principal(p))??world.getDynamicProperty(lastKey(p))}catch{return lastSummon.get(principal(p))}}
function gamePlayer(p){try{return p.typeId==='minecraft:player'&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}}
function validSummonPlayer(p){return gamePlayer(p)&&['minecraft:overworld','overworld'].includes(p.dimension.id)}
function near(a,b,range){try{return a.dimension.id===b.dimension.id&&gap(a.location,b.location)<=range&&canSee(a.dimension,a.location,b.location)}catch{return false}}
function say(p,t){try{sendReadable(p,t)}catch{}}
const failText={not_owned:'自分の召喚獣を指定してください。',trade_locked:'交換予約中です。',wild_captured:'この個体はすでに捕獲されています。',evidence_used:'すでに報酬を受け取っています。',active_trade:'交換する2体は先に召還してください。',trade_pending:'進行中の交換があります。',offer_closed:'交換の期限切れ・終了です。',not_recipient:'この交換を承諾できる相手ではありません。',storage_uncertain:'記録状態が不明なため再実行しません。図鑑を確認してください。'};
const tellFailure=(p,r)=>say(p,r.reason==='recovering'?'戦闘不能からの回復中：あと'+Math.max(1,Math.ceil(r.remainingMs/1000))+'秒。別の仲間を選べます。':failText[r.reason]||'操作を確定できませんでした。図鑑を確認してください。');
const detail=c=>c.id+' '+c.name+' Lv'+c.level+' ('+c.xp+' XP)'+(c.recoverUntil>Date.now()?' [回復中 '+Math.ceil((c.recoverUntil-Date.now())/1000)+'秒]':'');
const hasWhistle=p=>inventoryWhistle(p);
export function companionClear(d,species,p){
 if(species===TIDAL_SPECIES)return tidalClear(q=>typeAt(d,q),p);
 const r=width[species],h=height[species];if(!r||!h)return false;const seen=new Set(),y=Math.floor(p.y+.06);
 for(const dx of [-r,r])for(const dz of [-r,r]){const x=Math.floor(p.x+dx),z=Math.floor(p.z+dz),k=x+','+z;if(seen.has(k))continue;seen.add(k);if(!FLOOR.has(typeAt(d,{x,y:y-1,z})))return false;for(let k=0;k<h;k++)if(!AIR.has(typeAt(d,{x,y:y+k,z}))&&!(k===0&&(typeAt(d,{x,y:y+k,z})==='minecraft:redstone_wire'||nativeHoldPlate(typeAt(d,{x,y:y+k,z})))))return false}return true;
}
function companionStep(d,species,from,to){return companionClear(d,species,to)&&stairSweep(q=>typeAt(d,q),from,to,width[species],height[species],FLOOR,AIR)}
function spawnPoint(p,species){
 const a=p.location,d=p.dimension;
 if(species===TIDAL_SPECIES)return tidalSpawn(q=>typeAt(d,q),a,q=>d.getEntities({location:q,maxDistance:1.2}).length>0);
 for(const [dx,dz] of [[2.5,0],[-2.5,0],[0,2.5],[0,-2.5],[3,3],[-3,-3],[3,-3],[-3,3]]){
  const q={x:Math.floor(a.x+dx)+.5,y:Math.floor(a.y+.06),z:Math.floor(a.z+dz)+.5};
  if(companionClear(d,species,q)&&d.getEntities({location:q,maxDistance:1.8}).length===0)return q;
 }return null;
}
function remove(e){try{e.remove();return true}catch{return false}}
function recallLoaded(p,id,world=null){let ok=true,visual=null;const d=p.dimension,loaded=entities(d).filter(e=>bondTag(e)===id);if(world)try{const exact=loaded.filter(e=>matchesManifest(world,e,id)&&alive(e));if(exact.length===1)visual={...exact[0].location}}catch{}for(const e of loaded)if(!remove(e))ok=false;if(ok&&visual)try{if(!entities(d).some(e=>bondTag(e)===id))presentRecall(p,d,visual)}catch{}return ok}

// A same-range, same-target server-validated fallback for a physical melee interaction.
// Uses no player level and never targets residents, players, owned summons or grazers.
export const combatChatCommand=raw=>typeof raw==='string'&&/^戦闘\s*[：:]\s*攻撃$/.test(raw.trim());
let attackLogAt=0;
export function playerAttack(world,p,target=null,now=Date.now(),requireStaff=false){
 if(!validSummonPlayer(p))return {ok:false,reason:'mode'};
 try{
  const d=p.dimension,eligible=[];
  // A validated regional encounter is independent of the old sky ecology.
  // Never let an unavailable old record prevent an attack on a real boss.
  try{eligible.push(...eastHostiles(d).filter(v=>near(p,v.e,PLAYER_ATTACK_REACH)))}catch{}
  if(!target||!eligible.some(v=>v.e.id===target.id))try{
   const s=readEcology(world,now);
   if(s?.slots)eligible.push(...loadedWild(d).filter(v=>v.slot.species==='rekkyu'&&near(p,v.e,PLAYER_ATTACK_REACH)&&ecologyClear(d,v.slot,v.e.location)&&s.slots[v.slot.id]?.gen===v.gen&&s.slots[v.slot.id]?.state==='alive'&&isCapturedWild(world,v.wildId)===false));
  }catch{}
  const selected=target?eligible.find(v=>v.e.id===target.id):eligible.sort((a,b)=>gap(a.e.location,p.location)-gap(b.e.location,p.location))[0];
  if(!selected)return {ok:false,reason:'not_in_range'};
  const key=principal(p);if((playerAttackAt.get(key)||0)>now)return {ok:false,reason:'cooldown'};
  const inv=p.getComponent('minecraft:inventory')?.container,slot=p.selectedSlotIndex,held=inv?.getItem(slot);
  const staff=isStaff(held?.typeId);if(requireStaff&&!staff)return {ok:false,reason:'staff_required'};
  let durability=null;if(staff){durability=held.getComponent('minecraft:durability');if(!durability||durability.damage>=durability.maxDurability)return {ok:false,reason:'staff_invalid'}}
  playerAttackAt.set(key,now+1200);
  const damage=staffDamage(held?.typeId);const applied=selected.e.applyDamage(damage,{cause:'entityAttack',damagingEntity:p});if(!applied)return {ok:false,reason:'damage_not_applied'};
  const own=getActiveSummon(world,p,now);if(own.ok&&own.creature){guards.add(own.creature.id);followOnly.delete(own.creature.id);combatTargets.set(own.creature.id,{id:selected.e.id,last:{...selected.e.location},until:now+12000})}
  if(staff){try{if(durability.damage+1>=durability.maxDurability)inv.setItem(slot,undefined);else{durability.damage+=1;inv.setItem(slot,held)}}catch{say(p,'装備耐久の反映を確認できませんでした。')}}
  try{readableActionBar(p,'敵対個体への攻撃 '+damage)}catch{}
  return {ok:true,damage};
 }catch(e){if(now>=attackLogAt){attackLogAt=now+15000;console.warn('[lanternmap] player attack unavailable '+String(e).slice(0,130))}return {ok:false,reason:'attack_uncertain'}}
}
export function handleCombatChat(world,p,raw){
 if(!combatChatCommand(raw))return false;const r=playerAttack(world,p);
 if(!r.ok&&r.reason!=='cooldown')say(p,'見える位置で敵対する裂穹から3m以内に近づこう。');return true
}
export function parseSummonChat(raw){
 if(typeof raw!=='string')return null;const m=raw.trim().match(/^召喚獣(?:\s*[：:]\s*(.*))?$/);if(!m)return null;let t=(m[1]||'').trim();t=({'カスミ':'霞背獣','落ち枝さがし':'採食探索','帰る':'戻る','まもる':'護衛','ついてくる':'追従'}[t]??t);if(!t||t==='図鑑'||t==='ヘルプ')return {kind:'list'};
 if(['捕獲','報告','戻す','護衛','追従','霞背獣','採食探索','暗がりの灯'].includes(t))return {kind:t};
   const contract=t.match(/^契約\s+([a-z_]+)$/);if(contract&&Object.hasOwn(DEFEAT_CONTRACTS,contract[1]))return {kind:'契約',species:contract[1]};
 const x=t.match(/^(召喚|承諾|取消)\s+([st][1-9]\d*)$/);if(x)return {kind:x[1],id:x[2]};
 const fields=t.split('|').map(v=>v.trim());
 if(fields[0]==='交換'&&fields.length===4&&fields[1]&&/^s[1-9]\d*$/.test(fields[2])&&/^s[1-9]\d*$/.test(fields[3]))return {kind:'交換',player:fields[1],give:fields[2],want:fields[3]};
 return {kind:'invalid'};
}
export const summonChatCommand=raw=>parseSummonChat(raw)!==null;
// A direct target is never substituted with a different nearby wild creature.
function captureMete(world,p,target=null){
   if(!hasWhistle(p)){say(p,'召喚の笛が必要。建材2個を縦に並べてクラフトしてください。');return true}
   const ledger=readSummonLedger(world,p);if(!ledger.ok){tellFailure(p,ledger);return true}if(!starterMeteCaptureAllowed(ledger)){say(p,'メテはもう仲間にいるよ。広い場所で笛を空振りして呼ぼう。');return true}
   const eco=readEcology(world),wild=loadedWild(p.dimension).filter(v=>v.slot.species==='mete'&&near(p,v.e,3)&&ecologyClear(p.dimension,v.slot,v.e.location)&&eco.slots[v.slot.id].state==='alive'&&eco.slots[v.slot.id].gen===v.gen);
   wild.sort((a,b)=>gap(a.e.location,p.location)-gap(b.e.location,p.location));
   const t=target?wild.find(v=>v.e.id===target.id):wild[0];if(!t){say(p,'安全な草地にいる芽蹄へ見える位置から3m以内に近づこう。');return true}
   if(loadedWild(p.dimension).some(v=>v.slot.species==='rekkyu'&&gap(v.e.location,t.e.location)<4)){say(p,'捕食者が近くにいる。芽蹄が落ち着くまで待とう。');return true}
   const r=captureSummon(world,p,{species:'mete',kind:'craft',wildId:t.wildId,evidenceId:'bind:'+t.wildId});
   if(r.ok){retireCaptured(world,t.e);say(p,detail(r.creature)+' が仲間になった！');}else{if(isCapturedWild(world,t.wildId)===true)retireCaptured(world,t.e);tellFailure(p,r)}
   return true;
}
// First-time Use fallback only: actual nearby visible wild individual, not a free grant.
export function firstWhistleCapture(world,p){
 try{if(!validSummonPlayer(p)||!selectedWhistle(p))return false;const state=readSummonLedger(world,p);if(!state.ok||state.creatures.length)return false;
 const eco=readEcology(world),candidate=loadedWild(p.dimension).filter(v=>v.slot.species==='mete'&&near(p,v.e,3)&&ecologyClear(p.dimension,v.slot,v.e.location)&&eco.slots[v.slot.id].state==='alive'&&eco.slots[v.slot.id].gen===v.gen).sort((a,b)=>gap(a.e.location,p.location)-gap(b.e.location,p.location))[0];
 return candidate?captureMete(world,p,candidate.e):false
 }catch{return false}
}
const heldType=p=>{try{return p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId}catch{return null}};
const catchable=e=>{try{return !!e&&['lanternmap:mete','lanternmap:veilback'].includes(e.typeId)&&!bondTag(e)&&e.isValid}catch{return false}};
export function captureLookTarget(p){try{const hit=p.getEntitiesFromViewDirection({maxDistance:4})?.[0]?.entity;return catchable(hit)?hit:null}catch{return null}}
export function directCaptureTarget(world,p,e){if(!validSummonPlayer(p)||!catchable(e))return false;try{
 if(e.typeId==='lanternmap:mete'){if(!isWhistle(heldType(p))){say(p,'メテ：召喚の笛を手に持って直接タップ。建材2個を縦に並べて作れる。');return true}return captureMete(world,p,e)}
 if(e.typeId==='lanternmap:veilback'&&(isWhistle(heldType(p))||heldType(p)==='lanternmap:scent_lantern'))return eastCaptureVeilback(p,e);
 return false
 }catch{say(p,'対象の状態が確かめられなかった。');return true}}
export function summonNearbyHint(world,p){
 try{if(!validSummonPlayer(p))return null;
 const e=captureLookTarget(p);if(e?.typeId==='lanternmap:mete')return isWhistle(heldType(p))?'芽蹄：笛を持って個体をタップ・捕獲':'メテ：召喚の笛が必要（建材2個）';
 if(e?.typeId==='lanternmap:veilback')return '霞背獣：調査と香灯で契約';
 if(isWhistle(heldType(p)))return '結び笛：振る＝召喚/帰還｜使う＝仲間を選ぶ';
 if(Math.hypot(p.location.x+11,p.location.z-27.5)>9)return null;
 const state=readSummonLedger(world,p);if(state.ok&&!state.creatures.length)return "芽蹄の生息地：結び笛を持って個体をタップ";
 return null}catch{return null}
}

export function requestForageSense(world,p,now=Date.now()){
 try{if(!validSummonPlayer(p)||!isWhistle(heldType(p))){say(p,'結び笛を手に持って指示してください。');return 'invalid'}
 const k='lanternmap:summon.forage.v1',old=p.getDynamicProperty(k);if(old!==undefined&&(!Number.isSafeInteger(old)||old<0)){say(p,'採食探索の記録を確認できません。');return 'unknown'}
 if(old>now){say(p,'落ち枝さがしはあと'+Math.ceil((old-now)/1000)+'秒で使えます。');return 'cooldown'}
 const active=activeCompanion(world,p,7,true);if(!active||!canForage(active.creature)){say(p,'Lv3以上のメテを近くに呼ぶと、落ち枝さがしを使えます。');return 'locked'}
 if(puzzleHolds.has(active.creature.id)||civicWork.has(active.creature.id)){say(p,'相棒は仕掛けを押さえている。先に追従に戻そう。');return 'busy'}
 p.setDynamicProperty(k,now+FORAGE_COOLDOWN_MS);if(p.getDynamicProperty(k)!==now+FORAGE_COOLDOWN_MS)return 'unknown';
 const d=p.dimension,e=active.entity,read=id=>{const v=world.getDynamicProperty('lanternmap:forage.v1.'+id);if(v===undefined)return null;try{return JSON.parse(v)}catch{return undefined}};
 const result=locateReadyWood([...NODES,...(highlandReady(world)?HIGHLAND_NODES:[]),...(outpostReady(world)?OUTPOST_NODES:[])],e.location,read,pos=>typeAt(d,pos));
 if(result.status!=='found'){say(p,result.status==='unknown'?'メテは周囲の気配を確かめられなかった。':'メテは近くに採れる落ち枝の気配を感じなかった。');return result.status}
 const c=active.creature,node=[...NODES,...(highlandReady(world)?HIGHLAND_NODES:[]),...(outpostReady(world)?OUTPOST_NODES:[])].find(n=>n.id===result.id);
 const target=node&&woodApproach(node,e.location,q=>companionClear(d,c.species,q));
 if(!node||!target){say(p,'メテは'+result.direction+'、約'+result.meters+'mに落ち枝の気配を感じたが、安全な足場への案内はできなかった。');return 'found'}
 forageLeads.set(c.id,{entityId:e.id,owner:p.id,node,target,until:now+25000,shown:false});routes.delete(c.id);routeJobs.delete(c.id);
 say(p,'メテが落ち枝の気配を見つけた。ついて行こう（'+result.direction+'、約'+result.meters+'m）。');
 try{faceToward(e,target)}catch{}
 return 'found';
 }catch{return 'unknown'}
}
export function requestCinderGlow(world,p,now=Date.now()){
 try{
  if(!validSummonPlayer(p)||!allowsSummon(whistleProfile(heldType(p)),'cinderling')){say(p,'召喚の笛を手に持って指示してください。');return 'invalid'}
  const key=glowKey(p.name);if(!key)return 'unknown';const a=activeCompanion(world,p,7,true),old=world.getDynamicProperty(key),h=hungerSnapshot(p),effect=p.getEffect('night_vision'),potionUntil=p.getDynamicProperty(ALCHEMY_USE_KEY),decision=glowDecision({creature:a?.creature,blocked:a&&puzzleHolds.has(a.creature.id),existingEffect:!!effect||Number.isFinite(potionUntil)&&potionUntil>now,cooldown:old,now,hunger:h?.value});
  if(decision!=='ready'){
   const text={locked:'Lv3以上のトウビムシを近くに呼んでください。',busy:'相棒は仕掛けを押さえています。',cooldown:'暗がりの灯はあと'+Math.ceil((old-now)/1000)+'秒で使えます。',effect:'すでに暗視効果、または薬の有効期間が残っています。',hungry:'おなかがすいていて力を借りられません。',unknown:'能力の記録が確認できません。'};
   say(p,text[decision]);return decision
  }
  const target=summonCost(h,GLOW_COST),due=now+GLOW_COOLDOWN_MS;
  // Reserve before the cost/effect; do not permit repetition when readback is uncertain.
  if(target===null)return 'hungry';
  world.setDynamicProperty(key,due);if(world.getDynamicProperty(key)!==due)return 'unknown';
  if(!writeHunger(h,target)){say(p,'空腹の消費が確認できません。');return 'unknown'}
  try{p.addEffect('night_vision',GLOW_DURATION,{showParticles:true})}catch{}
  const actual=p.getEffect('night_vision');
  if(!actual||actual.duration<GLOW_DURATION-2){if(!actual){const after=hungerSnapshot(p);if(after?.value===target)writeHunger(after,h.value)}say(p,'明かりの効果を確認できませんでした。');return 'unknown'}
  try{const q=a.entity.location;p.dimension.spawnParticle('lanternmap:opening_glint',{x:q.x,y:q.y+.6,z:q.z})}catch{}
  say(p,'トウビムシが力を貸してくれた。30秒間暗い場所が見える。（空腹 -2）');return 'lit'
 }catch{return 'unknown'}
}
export function handleSummonChat(world,p,raw){
 const cmd=parseSummonChat(raw);if(!cmd)return false;if(!validSummonPlayer(p)){say(p,'冒険・サバイバルモードの地上世界で利用できます。');return true}
 try{
  const state=readSummonLedger(world,p);if(!state.ok){tellFailure(p,state);return true}
      if(cmd.kind==='採食探索'){requestForageSense(world,p);return true}
  if(cmd.kind==='暗がりの灯'){requestCinderGlow(world,p);return true}
    if(cmd.kind==='契約'){if(!tradeAtCounter(p)||!hasWhistle(p)){say(p,'結び笛を持って灯里の共同商店の受付へ。');return true}const r=claimDefeatContract(world,p,cmd.species);if(r.ok)say(p,detail(r.creature)+' と契約した！');else say(p,r.reason==='already_owned'?'この種族は既に仲間にいます。交換で別個体を迎えられます。':'討伐証が揃っていないか、契約を確認できません。');return true}
if(cmd.kind==='list'||cmd.kind==='invalid'){
   say(p,'【召喚獣図鑑】'+(state.creatures.length?'':'まだ仲間がいない。トワの南の草地にいる芽蹄が最初の仲間。結び笛（建材2個を縦）を作ろう。'));
   for(const c of state.creatures.slice(0,30))say(p,detail(c)+(state.active===c.id?' [召喚中]':''));
   for(const o of state.offers)say(p,'交換 '+o.id+' '+o.direction+' '+detail(o.give)+' ⇄ '+detail(o.want));
   say(p,'召喚獣:捕獲 / 報告 / 召喚 s1 / 戻す / 護衛 / 追従');
   say(p,'交換：召喚獣:交換 | 相手の名前 | 自分ID | 相手ID　承諾：召喚獣:承諾 t1');return true
  }
  if(cmd.kind==='霞背獣'){if(!eastCaptureVeilback(p))say(p,'霞野で契約できます。');return true}
  if(cmd.kind==='捕獲')return captureMete(world,p);
  if(cmd.kind==='報告'){
   const m=p.dimension.getEntities({type:'lanternmap:resident',tags:['lanternmap:npc.mitsu']}).find(e=>near(p,e,4));
   if(!m||!storyMissionEligible(world,p)){say(p,'序章の帰還報告を終え、工房のミツへ話しかけよう。');return true}
   const wid='mission:chapter1:'+personId(p), r=captureSummon(world,p,{species:'kokuashi',kind:'mission',wildId:wid,evidenceId:'contract:'+wid});
   if(r.ok)say(p,'ミツとの契約で '+detail(r.creature)+' が仲間になった！');else tellFailure(p,r);return true;
  }
  if(cmd.kind==='戻す'){
   const r=setActiveSummon(world,p,null);if(!r.ok){tellFailure(p,r);return true}
   if(state.active){rememberSummon(world,p,state.active);followTrails.delete(state.active);const removed=recallLoaded(p,state.active,world);guards.delete(state.active);routes.delete(state.active);stairMotions.delete(state.active);puzzleHolds.delete(state.active);cancelCivic(state.active,manifestations.get(state.active)?.e,p,null);forageLeads.delete(state.active);cancelClaw(state.active,manifestations.get(state.active)?.e,p,null);combatTargets.delete(state.active);manifestations.delete(state.active);routeJobs.delete(state.active);if(!removed){say(p,'帰還を予約したが実体の消失は未確認。');return true}}
   say(p,'召喚獣を召還した。');return true;
  }
  if(cmd.kind==='召喚'){
   const c=state.creatures.find(v=>v.id===cmd.id);if(!c){say(p,'自分の図鑑の個体IDを指定してね。');return true}
   if(c.recoverUntil>Date.now()){tellFailure(p,{reason:'recovering',remainingMs:c.recoverUntil-Date.now()});return true}
   if(state.active===c.id&&entities(p.dimension).some(e=>bondTag(e)===c.id&&e.typeId===types[c.species]&&matchesManifest(world,e,c.id)&&alive(e))){say(p,c.name+' はすでに召喚中。');return true}
    const profile=selectedWhistle(p)??(inventoryWhistle(p,true)?whistleProfile(BASIC_WHISTLE):null);if(!profile){say(p,'召喚の笛を手に持ってください。');return true}if(!allowsSummon(profile,c.species)){say(p,profile.name+'ではこの仲間を召喚できません。');return true}
    const charge=true,h=hungerSnapshot(p),cost=summonCost(h,profile.cost);if(cost===null){say(p,'おなかがすいていて仲間を呼べません。'+FOOD_GUIDE);return true}
   const q=spawnPoint(p,c.species);if(!q){say(p,c.species===TIDAL_SPECIES?'ナミネは水の中で呼ぼう。広く深い水に入って結び笛を振ってね。':'ここは狭い。広く安全な場所で召喚してください。');return true}
   const r=setActiveSummon(world,p,c.id);if(!r.ok){tellFailure(p,r);return true}
   followTrails.delete(c.id);const verified=readSummonLedger(world,p);if(!verified.ok||verified.active!==c.id||!reserveManifest(world,c.id,verified.revision)){say(p,'召喚実体の世代を確定できないため停止しました。');return true}
   if(state.active&&state.active!==c.id){followTrails.delete(state.active);recallLoaded(p,state.active,world);guards.delete(state.active);puzzleHolds.delete(state.active);cancelCivic(state.active,manifestations.get(state.active)?.e,p,null);forageLeads.delete(state.active);combatTargets.delete(state.active)}
   if(!recallLoaded(p,c.id)){say(p,'以前の実体を確認できないため、再召喚を停止しました。');return true}
   let e;try{e=p.dimension.spawnEntity(types[c.species],q);e.addTag('bond:'+c.id);e.addTag('bondgen:'+verified.revision);if(!matchesManifest(world,e,c.id))throw Error('manifestation identity uncertain');if(charge&&!writeHunger(h,cost)){remove(e);setActiveSummon(world,p,null);say(p,'空腹の消費を確認できなかったので召喚を中止しました。');return true}updateHealthTag(e,c.name+' Lv'+c.level);try{e.setProperty('lanternmap:bonded',true)}catch{};owners.set(c.id,p);observeManifest(c.id,{e,p,c,ownerName:p.name,entityId:e.id,gen:verified.revision});guards.add(c.id);followOnly.delete(c.id);rememberSummon(world,p,c.id);presentArrival(p,e);const trial=readTrial(world);if(trial?.encounter?.phase==='active'&&trialPlayerArea(p.location,trial.encounter.arena)){const next=replaceTrialCompanion(trial,trialPrincipal(p),c.id,Date.now());if(next){if(saveTrial(world,next))say(p,'試練の相棒を切り替えた。新しい相棒でも攻撃を当てよう。');else say(p,'試練の相棒登録は更新できていません。')}}say(p,detail(c)+' を召喚した！（空腹 -'+profile.cost+'）');const effect=applyWhistleBonus(p,e,profile);if(effect==='resistance')say(p,'守りの笛：仲間の防御が8秒上がった。');else if(effect==='heal')say(p,'癒やしの笛：HPを回復した。');else if(effect==='cooldown')say(p,'笛の追加効果は回復中です。');else if(effect==='unknown')say(p,'笛の追加効果は確認できませんでした。')}
   catch{if(e)remove(e);say(p,'召喚実体を確定できなかった。広い場所で一旦召還してください。')}
   return true;
  }
  if(cmd.kind==='護衛'||cmd.kind==='追従'){
   if(!state.active){say(p,'先に召喚してください。');return true}
   if(cmd.kind==='護衛'){guards.add(state.active);followOnly.delete(state.active)}else {guards.delete(state.active);followOnly.add(state.active);cancelClaw(state.active,manifestations.get(state.active)?.e,p,null);puzzleHolds.delete(state.active);cancelCivic(state.active,manifestations.get(state.active)?.e,p,null);forageLeads.delete(state.active);combatTargets.delete(state.active)}
   say(p,cmd.kind==='護衛'?'近くの敵対野生個体から護衛する。':'追従に戻す。');return true
  }
  if(cmd.kind==='交換'){
   if(!tradeAtCounter(p)){say(p,'西の共同商店へ行って契約交換を申し込もう。');return true}
   const target=world.getAllPlayers().find(q=>q.name===cmd.player&&validSummonPlayer(q)&&tradeAtCounter(q)&&near(p,q,6));
   if(!target||target.id===p.id){say(p,'交換相手と同じ場所にいよう。');return true}
   if(entities(p.dimension).some(e=>[cmd.give,cmd.want].includes(bondTag(e)))){say(p,'交換する2体を召還してから提案してください。');return true}
   const r=offerSummon(world,p,target,cmd.give,cmd.want);if(!r.ok){tellFailure(p,r);return true}
   offerLinks.set(r.offer.id,{from:p,to:target,until:r.offer.expiresAt});
   say(p,'提案 '+r.offer.id+' を送った。60秒以内に相手が承諾すると交換される。');
   say(target,p.name+' から交換提案 '+r.offer.id+'：受取 '+detail(r.offer.give)+' / 渡す '+detail(r.offer.want)+'。北の共同商店のリコか受付をタップし、「召喚獣の契約交換」から承諾または取消できます。');
   return true;
  }
  if(cmd.kind==='承諾'){
   if(!tradeAtCounter(p)){say(p,'共同商店の交換受付で承諾しよう。');return true}
   const offer=state.offers.find(v=>v.id===cmd.id);if(!offer){say(p,'期限切れか存在しない提案です。');return true;}
   const sender=world.getAllPlayers().find(q=>isSummonOfferSender(world,p,q,cmd.id)&&tradeAtCounter(q)&&near(p,q,6));if(!sender){say(p,'交換相手も受付にいる必要がある。');return true}
   if(entities(p.dimension).some(e=>[offer.giveId,offer.wantId].includes(bondTag(e)))){say(p,'両方の召喚獣を召還してください。');return true}
   const r=acceptSummonOffer(world,p,cmd.id);if(!r.ok){tellFailure(p,r);return true}
   say(p,'交換成立！ '+detail(r.received)+' を受け取った。');
   say(sender,'交換成立！ '+detail(r.given)+' を受け取った。');offerLinks.delete(cmd.id);return true;
  }
  if(cmd.kind==='取消'){const r=cancelSummonOffer(world,p,cmd.id);if(r.ok){say(p,'交換を取り消した。');offerLinks.delete(cmd.id)}else tellFailure(p,r);return true}
  return true;
 }catch{say(p,'状態の照合に失敗したため操作を中止しました。');return true}
}
export function useSummonWhistle(world,p,mode="toggle"){
 const profile=selectedWhistle(p);if(!validSummonPlayer(p)||!profile)return false;
 const state=readSummonLedger(world,p);if(!state.ok){tellFailure(p,state);return false}
 if(state.active&&manifestGeneration(world,state.active)===undefined){say(p,'召喚実体の記録が破損しているため操作を停止しました。');return true}
 const eligible=state.creatures.filter(v=>allowsSummon(profile,v.species));const c=state.creatures.find(v=>v.id===state.active)??eligible.find(v=>v.id===lastSelected(world,p))??eligible[0];if(!state.active&&state.creatures.length&&!c){say(p,profile.name+'で呼べる仲間はいません。');return true}
 const loaded=state.active&&c?entities(p.dimension).filter(e=>bondTag(e)===state.active&&e.typeId===types[c.species]&&matchesManifest(world,e,state.active)&&alive(e)):[];
 const distance=loaded.length===1?gap(loaded[0].location,p.location):NaN;
 const intent=whistleIntent({active:state.active,loaded:loaded.length,distance,mode,hasCreatures:!!c});
 if(intent==='capture')return handleSummonChat(world,p,"召喚獣:捕獲");
 if(intent==='summon')return handleSummonChat(world,p,"召喚獣:召喚 "+c.id);
 if(intent==='recall')return handleSummonChat(world,p,"召喚獣:戻す");
 say(p,'召喚実体の照合を待っている。');return true
}

export function portalCompanion(world,p,bond,target){
 try{
  if(!validSummonPlayer(p)||!bond?.entity||!bond.creature||!companionClear(p.dimension,bond.creature.species,target))return false;
  const r=getActiveSummon(world,p),id=bond.creature.id,e=bond.entity;
  if(!r.ok||r.creature?.id!==id||e.typeId!==types[r.creature.species]||bondTag(e)!==id||!matchesManifest(world,e,id)||entities(p.dimension).filter(q=>bondTag(q)===id&&matchesManifest(world,q,id)).length!==1)return false;
  e.teleport(target,{keepVelocity:false,checkForBlocks:true});e.clearVelocity?.();followTrails.delete(id);routes.delete(id);routeJobs.delete(id);stairMotions.delete(id);trialRoutes.delete(id);combatTargets.delete(id);puzzleHolds.delete(id);cancelCivic(id,manifestations.get(id)?.e,p,null);forageLeads.delete(id);
  return gap(e.location,target)<.75
 }catch{return false}
}
export function companionDeath(world,e){
 // The dead entity may no longer expose tags. Match its cached, previously verified
 // runtime identity to the persisted generation; an old corpse cannot clear a new summon.
 let eid;try{eid=e.id}catch{return false}
 const tagged=bondTag(e),cached=deathIdentities.get(eid),candidate=tagged??cached?.id,live=candidate?manifestations.get(candidate):null,resolved=resolveCompanionDeath(eid,tagged,live,cached,Date.now()),id=resolved?.id,actual=resolved?.actual,p=actual?.p;
 if(!actual||actual.entityId!==eid||!actual.ownerName||manifestGeneration(world,id)===undefined||manifestGeneration(world,id)!==actual.gen)return false;
 const owner={name:actual.ownerName};const r=getActiveSummon(world,owner);if(!r.ok||r.creature?.id!==id)return false;
 const death=recordSummonDeath(world,owner,id);if(!death.ok)return false;
 rememberSummon(world,owner,id);followTrails.delete(id);guards.delete(id);routes.delete(id);trialRoutes.delete(id);routeJobs.delete(id);stairMotions.delete(id);combatTargets.delete(id);manifestations.delete(id);owners.delete(id);
 deathIdentities.delete(eid);console.log('[lanternmap] companion death verified '+r.creature.species);say(p,r.creature.name+" は戦闘不能。30秒後に再召喚できる。結び笛で別の仲間を選べる。");return true
}
function confirmCombatCompanion(t){
 try{const actual=manifestations.get(t.cid),owner=actual?.p;
  if(!combatWorld||!actual||actual.e.id!==t.e.id||owner.id!==t.owner.id||!validSummonPlayer(owner)||gap(owner.location,t.e.location)>OWNER_LEASH)return false;
  const r=getActiveSummon(combatWorld,owner);
  return r.ok&&r.creature?.id===t.cid&&t.e.typeId===types[r.creature.species]&&bondTag(t.e)===t.cid&&matchesManifest(combatWorld,t.e,t.cid)
 }catch{return false}
}
configureCombatTargets({list:()=>[...manifestations.values()],confirm:confirmCombatCompanion,onLethal:t=>{if(combatWorld)companionDeath(combatWorld,t.e)}});
export function companionOwnerFor(e){
 const id=bondTag(e),actual=id?manifestations.get(id):null;
 try{return actual&&confirmCombatCompanion({cid:id,e,owner:actual.p})&&actual.p.dimension.id===e.dimension.id?actual.p:null}catch{return null}
}
function harvestPose(e,value){try{if(e.getProperty('lanternmap:harvesting')!==value)e.setProperty('lanternmap:harvesting',value)}catch{}}
function cancelCivic(id,e,p,text){const h=civicWork.get(id);if(!h)return;civicWork.delete(id);routes.delete(id);routeJobs.delete(id);if(e)harvestPose(e,false);if(text&&p)say(p,text)}
export function cancelHarvestPartner(id){const m=manifestations.get(id);cancelCivic(id,m?.e,m?.p,null)}
export function harvestPartnerRequest(world,p,target){
 try{if(!validSummonPlayer(p)||!allowsSummon(selectedWhistle(p),'mete')||gap(p.location,target)>5||!companionClear(p.dimension,'mete',target))return {status:'invalid'};
  const a=activeCompanion(world,p,8,true),key=harvestPartnerKey(p.name);if(!a||!key)return {status:'locked'};const c=a.creature,e=a.entity,now=Date.now(),old=world.getDynamicProperty(key),h=hungerSnapshot(p);
  const status=harvestPartnerDecision({creature:c,hunger:h?.value,busy:puzzleHolds.has(c.id)||forageLeads.has(c.id)||civicWork.has(c.id)||combatTargets.has(c.id),now,cooldown:old});
  if(status!=='ready')return {status};if(gap(e.location,target)>9)return {status:'invalid'};
  const due=now+HARVEST_PARTNER_COOLDOWN_MS;world.setDynamicProperty(key,due);if(world.getDynamicProperty(key)!==due)return {status:'unknown'};
  civicWork.set(c.id,{owner:p.id,entityId:e.id,target:{...target},until:now+HARVEST_PARTNER_MS,arrived:false});routes.delete(c.id);routeJobs.delete(c.id);return {status:'ready',id:c.id};
 }catch{return {status:'unknown'}}
}
export function harvestPartnerState(world,p,id,target){try{const h=civicWork.get(id);if(!h||!validSummonPlayer(p)||h.owner!==p.id||h.until<=Date.now()||gap(p.location,target)>7||gap(h.target,target)>.1||(hungerSnapshot(p)?.value??0)<HARVEST_PARTNER_MIN_HUNGER)return 'cancel';const a=activeCompanion(world,p,10,false);if(!a||a.creature.id!==id||a.entity.id!==h.entityId||a.creature.species!=='mete'||a.creature.level<3||!companionClear(p.dimension,'mete',target))return 'cancel';return h.arrived&&gap(a.entity.location,target)<.55?'arrived':'walking'}catch{return 'cancel'}}
function clawPose(e,v){try{if(e?.getProperty('lanternmap:warning')!==v)e?.setProperty('lanternmap:warning',v)}catch{}}
function cancelClaw(id,e,p,note){if(clawJob?.id!==id)return;clawJob=null;routes.delete(id);routeJobs.delete(id);clawPose(e,false);if(note&&p)say(p,note)}
export function requestClawVein(world,p,b){
 if(!clawApi?.rock(b)||!clawApi?.visible(p,b)){clawLast='not visible';return false}
 try{
 const a=activeCompanion(world,p,8,true);
 if(!validSummonPlayer(p)||!allowsSummon(selectedWhistle(p),'mine_claw')||!canClaw(a?.creature)){clawLast=!a?'no matching visible companion':!canClaw(a.creature)?'level locked':'whistle or mode';say(p,'Lv3以上のカゲヅメを呼び、笛を手に持って岩をタップしよう。');return true}
 const c=a.creature,e=a.entity;
 if(clawJob||!clawApi?.closed(p.dimension)||puzzleHolds.has(c.id)||combatTargets.has(c.id)||civicWork.has(c.id)||forageLeads.has(c.id)){clawLast=clawJob?'busy job':!clawApi?.closed(p.dimension)?'rock not closed':'combat or other work';say(p,'今は岩を調べられません。戦闘を終えるか、笛の指示で追従に戻そう。');return true}
 if((hungerSnapshot(p)?.value??0)<4||gap(e.location,clawVeinStance)>8||!companionClear(p.dimension,c.species,clawVeinStance)){clawLast='hunger distance or stance';say(p,'相棒を近くに呼び、空腹や足場を確認しよう。');return true}
 clawLast='requested';clawJob={id:c.id,owner:p.id,entityId:e.id,until:Date.now()+CLAW_WORK_MS,at:null};routes.delete(c.id);routeJobs.delete(c.id);say(p,'カゲヅメがひびの入った岩を調べに向かった。');return true
 }catch(e){clawLast='request unavailable '+String(e).slice(0,80);return true}
}
export function clawAbilityStatus(){return clawJob?{id:clawJob.id,at:clawJob.at,until:clawJob.until}:null}
function clawTick(world,d,e,p,c,now){
 const h=clawJob;if(h?.id!==c.id)return false;
 const valid=h.entityId===e.id&&h.owner===p.id&&canClaw(c)&&matchesManifest(world,e,c.id)&&gap(p.location,clawVeinStance)<7&&(hungerSnapshot(p)?.value??0)>=4&&clawApi?.closed(d)&&companionClear(d,c.species,clawVeinStance);
 const at=gap(e.location,clawVeinStance)<.42,tick=clawApi?.tick();if(!at||!Number.isSafeInteger(tick))h.at=null;else if(h.at===null||h.lastTick===undefined||tick-h.lastTick>8)h.at=tick;h.lastTick=tick;
 const step=clawWorkDecision({valid,at,until:h.until,now,continuous:h.at===null?0:tick-h.at});
 clawLast=step;if(step==='cancel'){cancelClaw(c.id,e,p,'カゲヅメは調査を中断した。');return false}
 if(step==='walk'){clawPose(e,false);routedMove(d,e,c,clawVeinStance,now,false,.35);return true}
 stopMotion(e);faceToward(e,{x:clawVeinFace.x+.5,y:clawVeinFace.y,z:clawVeinFace.z+.5});clawPose(e,true);
 if(step==='strike'){if(clawApi?.strike(d)){try{d.spawnParticle('minecraft:basic_smoke_particle',{x:clawVeinFace.x+.5,y:clawVeinFace.y+.7,z:clawVeinFace.z+.5});p.playSound('dig.stone')}catch{};say(p,'岩にひびが広がった。崩れるまで待とう。')}cancelClaw(c.id,e,p,null)}
 return true
}
function civicTick(world,d,e,p,c,now){const h=civicWork.get(c.id);if(!h)return false;const state=harvestPartnerState(world,p,c.id,h.target);if(state==='cancel'){cancelCivic(c.id,e,p,'メテは収穫の手伝いを中断した。');return false}
 if(gap(e.location,h.target)<.45){h.arrived=true;stopMotion(e);faceToward(e,{x:303.5,y:-54,z:-38.5});harvestPose(e,true);return true}
 h.arrived=false;harvestPose(e,false);routedMove(d,e,c,h.target,now,false,.35);return true
}
export function harvestPartnerStatus(){return [...civicWork].map(([id,h])=>({id,target:h.target,arrived:h.arrived,until:h.until}))}
// A remote physical control may explicitly allow a slightly longer approach only after its caller validates exact location and visibility.
export function holdSummonOnPlate(world,p,target,{maxOwnerDistance=4.5}={}){
 if(!validSummonPlayer(p)||!Number.isFinite(maxOwnerDistance)||maxOwnerDistance<4.5||maxOwnerDistance>10||gap(p.location,target)>maxOwnerDistance)return false;
 try{const r=getActiveSummon(world,p);if(!r.ok||!r.creature)return false;const c=r.creature,d=p.dimension;
  if(!holdPlateType(typeAt(d,target),typeAt(d,{...target,y:target.y-1}))||!companionClear(d,c.species,target))return false;
  const es=entities(d).filter(e=>bondTag(e)===c.id&&e.typeId===types[c.species]);if(es.length!==1||gap(es[0].location,target)>8||gap(es[0].location,p.location)>10)return false;
  const path=planWalk(d,es[0].location,target,{maxNodes:180});if(gap(es[0].location,target)>.38&&!path?.length)return false;
  cancelCivic(c.id,es[0],p,'収穫の手伝いを中断した。');forageLeads.delete(c.id);puzzleHolds.set(c.id,{owner:p.id,target:{...target},path:path??[],until:Date.now()+45000});routes.delete(c.id);return true
 }catch{return false}
}
export function summonHoldingPlate(world,p,target){try{const a=activeCompanion(world,p,12,false);return !!a&&holdPlateType(typeAt(p.dimension,target),typeAt(p.dimension,{...target,y:target.y-1}))&&holdsExactPlate(puzzleHolds.get(a.creature.id),p.id,target,a.entity.location,Date.now())}catch{return false}}
function cancelForage(id,p,text){if(!forageLeads.has(id))return;forageLeads.delete(id);routes.delete(id);routeJobs.delete(id);if(text)say(p,text)}
function forageTick(world,d,e,p,c,now){const h=forageLeads.get(c.id);if(!h)return false;
 const read=id=>{const v=world.getDynamicProperty('lanternmap:forage.v1.'+id);try{return v===undefined?null:JSON.parse(v)}catch{return null}};
 const ok=h.entityId===e.id&&h.owner===p.id&&canForage(c)&&matchesManifest(world,e,c.id)&&readyWood(h.node,read,q=>typeAt(d,q))&&companionClear(d,c.species,h.target);
 const phase=leadPhase({valid:ok,remaining:h.until-now,ownerDistance:gap(p.location,e.location),atTarget:gap(e.location,h.target)<.55,ownerNear:gap(p.location,h.target)<4,shown:h.shown});
 if(phase==='cancel'){cancelForage(c.id,p,h.shown?null:'メテは案内をやめた。落ち枝さがしをもう一度使えるまで待とう。');stopMotion(e);return false}
 if(phase==='wait'){stopMotion(e);return true}
 if(phase==='arrive'){h.shown=true;h.until=Math.min(h.until,now+4000);stopMotion(e);faceToward(e,{x:h.node.pos.x+.5,y:h.node.pos.y,z:h.node.pos.z+.5});say(p,'メテが実際に落ち枝を見つけた。光った枝をタップして採取しよう。');try{p.spawnParticle('lanternmap:opening_glint',{x:h.node.pos.x+.5,y:h.node.pos.y+.5,z:h.node.pos.z+.5})}catch{};return true}
 if(phase==='hold'){stopMotion(e);return true}
 routedMove(d,e,c,h.target,now,false,.35);return true;
}
export function forageLeadStatus(){return [...forageLeads].map(([id,h])=>({id,node:h.node.id,target:h.target,shown:h.shown,until:h.until}))}
function holdTick(d,e,p,c,now){
 const h=puzzleHolds.get(c.id);if(!h)return false;
 if(h.owner!==p.id||h.until<now||gap(p.location,h.target)>12||!companionClear(d,c.species,h.target)){puzzleHolds.delete(c.id);return false}
 if(gap(e.location,h.target)<.38){stopMotion(e);return true}
 while(h.path.length&&arrivedHoldWaypoint(e.location,h.path[0]))h.path.shift();
 if(!h.path.length)h.path=planWalk(d,e.location,h.target,{maxNodes:180})??[];
 if(!h.path.length){puzzleHolds.delete(c.id);return false}
 if(!nextMotion(e,d,h.path[0]).ok){puzzleHolds.delete(c.id);stopMotion(e)}return true
}
// Finish a verified one-block transition before replanning from a mixed-height
// footprint or airborne position. The real block sweep is re-read each tick.
function stairMotion(d,e,c){
 const id=c.id,m=stairMotions.get(id);if(!m)return false;
 const a=e.location,q=m.to,from=m.from,dist=Math.hypot(q.x-a.x,q.z-a.z),lo=Math.min(from.y,q.y),hi=Math.max(from.y,q.y);
 if(dist<.13&&Math.abs(a.y-q.y)<.12&&companionClear(d,c.species,a)){stairMotions.delete(id);stopMotion(e);return true}
 if(Date.now()>m.until||a.y<lo-.25||a.y>hi+1.45||a.x<Math.min(from.x,q.x)-.25||a.x>Math.max(from.x,q.x)+.25||a.z<Math.min(from.z,q.z)-.25||a.z>Math.max(from.z,q.z)+.25||!companionStep(d,c.species,from,q)){stairMotions.delete(id);stopMotion(e);routes.delete(id);routeJobs.delete(id);return true}
 try{const v=e.getVelocity(),speed=stairMotionSpeed(dist,m.fastDown===true&&q.y<from.y);
  const jump=q.y>from.y&&a.y<=from.y+.1&&v.y<.04;
  e.applyImpulse({x:dist>.06?(q.x-a.x)/dist*speed-v.x:-v.x,y:jump?Math.max(0,.53-v.y):0,z:dist>.06?(q.z-a.z)/dist*speed-v.z:-v.z});faceToward(e,q);return true
 }catch{stairMotions.delete(id);return false}
}
function routedMove(d,e,c,target,now,talk=false,reach=2.6,combatSpeed=0,followCatchUp=false){
 const id=c.id,at=e.location;if(stairMotion(d,e,c))return;let route=routes.get(id);
 if(!companionClear(d,c.species,at)){
  routes.delete(id);routeJobs.delete(id);
  const q=companionEgressTarget(p=>typeAt(d,p),at,width[c.species],height[c.species],FLOOR,AIR);
  if(q){try{const v=e.getVelocity(),n=Math.hypot(q.x-at.x,q.z-at.z),speed=Math.min(.075,n*.22);e.applyImpulse({x:(q.x-at.x)/n*speed-v.x,y:0,z:(q.z-at.z)/n*speed-v.z});faceToward(e,q);return}catch{}}
  stopMotion(e);return
 }
 const walk=q=>{
  if(!(combatSpeed>0&&Math.abs(q.y-e.location.y)<.30))return nextMotion(e,d,q).ok;
  // A sweep samples overlapping footprints. Deduplicate only within this
  // call; never reuse safety evidence across world ticks.
  const blocks=new Map(),cached={getBlock(p){const k=p.x+','+p.y+','+p.z;if(!blocks.has(k)){let value;try{value=d.getBlock(p)?.typeId}catch{}blocks.set(k,value?{typeId:value}:null)}return blocks.get(k)}};
  return combatPulse(e,q,{speed:combatSpeed,period:4,clear:p=>(followCatchUp||towaCombatPosition(p)||regionalCombatPosition(p))&&companionClear(cached,c.species,p)});
 };
 const direct=Math.hypot(target.x-at.x,target.z-at.z);
 if((!route||route.until<now||!route.path.length)&&!routeJobs.has(id)&&direct>.3&&Math.abs(target.y-at.y)<.3){
  const n=Math.min(1,direct),q={x:at.x+(target.x-at.x)/direct*n,y:at.y,z:at.z+(target.z-at.z)/direct*n};
  if([.25,.5,.75,1].every(t=>companionClear(d,c.species,{x:at.x+(q.x-at.x)*t,y:at.y,z:at.z+(q.z-at.z)*t}))&&walk(combatSpeed>0?{...target,y:at.y}:q)){routes.delete(id);return}
 }

 if(!route||route.talk!==talk||gap(route.goal,target)>2||route.until<now){
  let job=routeJobs.get(id);
  if(!job||job.talk!==talk||gap(job.goal,target)>1.5||gap(job.from,at)>.65){
   const from={...at};job={from,goal:{...target},talk,gen:planWalkSteps(d,from,target,{talk,talkReach:reach,maxNodes:180,nodesPerSlice:12,allow:q=>companionClear(d,c.species,q),allowStep:(a,b)=>companionStep(d,c.species,a,b)})};routeJobs.set(id,job)
  }
  if(routeBudget<=0){stopMotion(e);return}
  routeBudget--;const r=job.gen.next();if(!r.done){stopMotion(e);return}
  routeJobs.delete(id);if(!r.value?.length){stopMotion(e);routes.set(id,{goal:{...target},talk,path:[],until:now+1000});return}
  route={goal:{...target},talk,path:r.value,until:now+4000};routes.set(id,route)
 }
 while(route.path.length&&gap(at,route.path[0])<(reach<=.35?.09:(!companionClear(d,c.species,at)||route.path.length>1&&Math.abs(route.path[1].y-route.path[0].y)>.5)?.12:.32))route.path.shift();
 if(!route.path.length){routes.delete(id);stopMotion(e);return}
 const q=route.path[0],n=Math.hypot(q.x-at.x,q.z-at.z);if(n<.05){stopMotion(e);return}
 if(companionStep(d,c.species,at,q)){stairMotions.set(id,{from:{...at,y:Math.floor(at.y+.06)},to:{...q},until:now+3500,fastDown:followCatchUp&&combatSpeed>=.35&&q.y<at.y-.5});stairMotion(d,e,c);return}
 const step={x:at.x+(q.x-at.x)/n*Math.min(.5,n),y:at.y,z:at.z+(q.z-at.z)/n*Math.min(.5,n)};
 if(!(companionClear(d,c.species,step)||companionStep(d,c.species,at,q))||!walk(q)){stopMotion(e);routes.delete(id);routeJobs.delete(id)}
}
const followTrails=new Map();
function follow(d,e,p,c,now){
 const a=e.location,b=p.location,dist=gap(a,b);
 const steps=followTrails.get(c.id)??[],blocks=new Map(),cached={getBlock(q){const k=q.x+','+q.y+','+q.z;if(!blocks.has(k)){let t;try{t=d.getBlock(q)?.typeId}catch{}blocks.set(k,t?{typeId:t}:null)}return blocks.get(k)}},clear=q=>companionClear(cached,c.species,q),visible=(x,y)=>canSee(d,x,y);
 const local=towaFollowArea(a)&&towaFollowArea(b),outpost=inOutpost(a)&&inOutpost(b);
 const trail=continuousFollowTrail(steps,b,a,clear,visible,{local,outpost});if(trail.points.length)followTrails.set(c.id,trail.points);else followTrails.delete(c.id);
  // The wide shrine partition is a real wall. Cross its central doorway before
  // applying the ordinary 2.5m follow stop (which may otherwise stop across a wall).
  const crossing=shrineCrossing(a,b)??outpostCrossing(a,b);if(crossing){routedMove(d,e,c,crossing,now,false,inOutpost(a)&&inOutpost(b)?.10:2.6);return}
  if(followTooFar(dist,{local,outpost,trailTarget:trail.target})){stopMotion(e);routes.delete(c.id);routeJobs.delete(c.id);return false}
  if(dist<2.5&&Math.abs(a.y-b.y)<.75&&canSee(d,a,b)){stopMotion(e);routes.delete(c.id);routeJobs.delete(c.id);return true}
 if(trail.target){
  const target=followLookAhead(trail,a,clear,visible);
  // Use a physically verified adjacent stair directly; no need to rebuild a
  // path across an already walked joint or skip it because the owner is visible.
  if(!stairMotions.has(c.id)&&companionStep(d,c.species,a,target)){
   stairMotions.set(c.id,{from:{...a,y:Math.floor(a.y+.06)},to:{...target},until:now+3500,fastDown:!local&&dist>8&&target.y<a.y-.5});routes.delete(c.id);routeJobs.delete(c.id);stairMotion(d,e,c);return
  }
  routedMove(d,e,c,target,now,false,.35,followCatchSpeed(dist),true);return
 }
 const catchUp=followCatchSpeed(dist);
 routedMove(d,e,c,b,now,true,2.6,catchUp,true)
}
const explorationCues=new Map();
function companionSense(d,e,p,c,now){
 // Optional ability, not a quest unlock. A companion may detect an actual nearby
 // marker in line of sight; no shared player progress or artificial teleport.
 if(!["mete","kokuashi","veilback","cinderling"].includes(c.species)||gap(e.location,p.location)>7)return;
 const key=p.id+":"+c.id;
 if((explorationCues.get(key)??0)>now)return;
 const candidates=c.species==="mete"?SURVEYS.map(x=>({p:x.pos,type:SURVEY_TYPE})):c.species==='kokuashi'?DRAIN_PLAN.sites.map(x=>({p:x.p,type:x.type})):c.species==='veilback'?EAST_PLAN.plants.filter(x=>x.species==='veilflower'&&eastNodeState(x)?.phase==='ready').map(x=>({p:{x:x.x,y:x.y,z:x.z},type:x.block})):EAST_PLAN.markers.map(x=>({p:{x:x.x,y:x.y,z:x.z},type:x.block}));
 const found=candidates.find(x=>gap(e.location,x.p)<=6&&typeAt(d,x.p)===x.type&&canSee(d,e.location,x.p));
 if(!found)return;
 explorationCues.set(key,now+60000);
 say(p,c.name+(c.species==='veilback'?' が採取できる薄霞花を見つけた。':c.species==='cinderling'?' が旧設備の手掛かりを見つけた。':c.species==='mete'?' が近くの調査碑に気づいた。':' が近くの水路設備の振動を感じ取った。')+' X'+Math.floor(found.p.x)+' Z'+Math.floor(found.p.z));
 try{const a=e.location,b=found.p;e.setRotation({x:0,y:Math.atan2(a.x-b.x,b.z-a.z)*180/Math.PI})}catch{}
}
const exploreSites=['overlook','oldSettlement','ridgeTrail','oldCargoLine','lightView'];
const followOnly=new Set();
export function tickSummons(world,d,players,now=Date.now()){
 combatWorld=world;for(const [eid,v] of deathIdentities)if(v.expires<now)deathIdentities.delete(eid);const all=entities(d);owners.clear();manifestations.clear();const active=new Map();
 for(const p of players){if(!validSummonPlayer(p))continue;const r=getActiveSummon(world,p,now);if(!r.ok){for(const e of all)stopMotion(e);return}if(r.creature)active.set(r.creature.id,{p,c:r.creature})}
 const seen=new Set();
 for(const e of all){
  const id=bondTag(e),info=active.get(id);
  if(!info){remove(e);continue}
  if(manifestGeneration(world,id)===undefined){stopMotion(e);continue}
  const {p,c}=info;
  if(seen.has(id)||!matchesManifest(world,e,id)||!validSummonPlayer(p)||e.typeId!==types[c.species]){remove(e);continue}
  seen.add(id);
  owners.set(id,p);if(!followOnly.has(id))guards.add(id);observeManifest(id,{e,p,c,ownerName:p.name,entityId:e.id,gen:manifestGeneration(world,id)},now);updateHealthTag(e,c.name+' Lv'+c.level)
  // Grounded discovery is checked separately from frequent motion.
  if(gap(e.location,p.location)<7){
   companionSense(d,e,p,c,now);
   for(const site of exploreSites){const pos=LAYOUT.sites[site];if(!pos||gap(p.location,pos)>4||gap(e.location,pos)>6||!companionClear(d,c.species,e.location))continue;
    const ev='explore:'+id+':'+site;if(xpChecked.has(ev))continue;const r=recordSummonActivity(world,p,{creatureId:id,evidenceId:ev,kind:'explore'},now);xpChecked.add(ev);if(r.ok)say(p,c.name+' 探索で '+r.awarded+' XP を得た。')
   }
  }
 }
 hostiles=[];if(active.size){try{const eco=readEcology(world,now);hostiles=loadedWild(d).filter(v=>v.slot.species==='rekkyu'&&eco.slots[v.slot.id]?.state==='alive'&&eco.slots[v.slot.id]?.gen===v.gen&&isCapturedWild(world,v.wildId)===false)}catch{};hostiles.push(...eastHostiles(d))}
 for(const id of followOnly)if(!active.has(id))followOnly.delete(id);for(const id of guards)if(!active.has(id))guards.delete(id);
 for(const m of [routes,routeJobs,stairMotions,combatTargets,attackDue,senseDue,followTrails])for(const id of m.keys())if(!active.has(id))m.delete(id);
 for(const [id,h] of puzzleHolds)if(h.until<=now||!active.has(id))puzzleHolds.delete(id);
 for(const [id,h] of forageLeads)if(!active.has(id)||h.until+5000<now)forageLeads.delete(id);
 if(clawJob&&(!active.has(clawJob.id)||clawJob.until<=now)){const m=manifestations.get(clawJob.id);cancelClaw(clawJob.id,m?.e,m?.p,null)}
 for(const [id,h] of civicWork)if(!active.has(id)||h.until<=now){const m=manifestations.get(id);cancelCivic(id,m?.e,m?.p,null)}
 for(const [id,until] of explorationCues)if(until<=now)explorationCues.delete(id);
 for(const [id,l] of offerLinks)if(l.until<now)offerLinks.delete(id);
 for(const [id,l] of participation)if(now-l.at>30000)participation.delete(id);
}
function alive(e){try{return e?.isValid&&e.getComponent('minecraft:health')?.currentValue>0}catch{return false}}
const tidalBrake=e=>{try{const v=e.getVelocity();e.applyImpulse({x:-v.x,y:-v.y,z:-v.z})}catch{}};
function tidalMotion(d,e,p,c,now){
 const read=q=>typeAt(d,q),a=e.location,home=tidalFollowGoal(read,p.location,a);
 if(!home||!tidalClear(read,a)){tidalBrake(e);return}
 let target=home;
 // A water companion can help against the natural sea master, but cannot
 // attack through terrain, cross dry cells or leave its owner's leash.
 if(guards.has(c.id)&&tidalDistance(a,p.location)<14){
  const enemy=d.getEntities({type:ABYSS_ENTITY,location:a,maxDistance:12}).filter(e=>alive(e)&&tidalDistance(e.location,p.location)<14&&tidalClear(read,e.location)).sort((x,y)=>tidalDistance(a,x.location)-tidalDistance(a,y.location))[0];
  if(enemy){const d0=tidalDistance(a,enemy.location);
   if(d0<=4.8&&tidalLine(read,a,enemy.location)){tidalBrake(e);faceToward(e,enemy.location);if((attackDue.get(c.id)||0)<now){attackDue.set(c.id,now+1800);try{enemy.applyDamage(summonAttack(c),{cause:'entityAttack',damagingEntity:e})}catch{}}return}
   if(tidalLine(read,a,enemy.location))target=enemy.location;
  }
 }
 if(tidalDistance(a,target)<1.9){tidalBrake(e);return}
 const q=tidalNext(read,a,target);if(!q){tidalBrake(e);return}
 const len=tidalDistance(a,q),v=e.getVelocity(),speed=.38;
 try{e.applyImpulse({x:(q.x-a.x)/len*speed-v.x,y:(q.y-a.y)/len*speed-v.y,z:(q.z-a.z)/len*speed-v.z});faceToward(e,q)}catch{tidalBrake(e)}
}
export function tickSummonMotion(world,d,now=Date.now()){
 routeBudget=1;
 for(const [id,{e,p,c}] of manifestations){
  try{
   if(!alive(e)||!validSummonPlayer(p)||p.dimension.id!==e.dimension.id){followTrails.delete(id);manifestations.delete(id);continue}
   if(c.species===TIDAL_SPECIES){if(gap(e.location,p.location)>28)tidalBrake(e);else tidalMotion(d,e,p,c,now);continue}
     const dist=gap(e.location,p.location),crumbs=rememberWalkedOwner(followTrails.get(id)??[],p.location,q=>companionClear(d,c.species,q),{local:towaFollowArea(e.location)&&towaFollowArea(p.location)});if(crumbs.length)followTrails.set(id,crumbs);else followTrails.delete(id);if(dist>OWNER_LEASH)combatTargets.delete(id);if(dist>(inOutpost(e.location)&&inOutpost(p.location)?64:towaFollowArea(e.location)&&towaFollowArea(p.location)?48:28)){if(follow(d,e,p,c,now)===false){const until=senseDue.get(id)??0;if(now>=until){say(p,c.name+' が遠く離れています。結び笛で帰還して再召喚できます。');senseDue.set(id,now+15000)}}continue}
   if(stairMotion(d,e,c))continue;
   if(holdTick(d,e,p,c,now)){cancelClaw(id,e,p,null);continue}
   const trial=trialTarget(world,d,p,c);
   let wild=null,enemy=null,remembered=null;
   if(alive(trial)&&gap(trial.location,p.location)<=OWNER_LEASH&&gap(trial.location,e.location)<=16)enemy=trial;
   if(!enemy&&guards.has(id)&&dist<=OWNER_LEASH){
    const lock=combatTargets.get(id);
    wild=lock&&lock.until>=now?hostiles.find(v=>v.e.id===lock.id&&alive(v.e)&&gap(e.location,v.e.location)<=RETAIN&&gap(p.location,v.e.location)<=OWNER_LEASH):null;
    if(wild){if(canSee(d,e.location,wild.e.location)||canSee(d,p.location,wild.e.location))combatTargets.set(id,{id:wild.e.id,last:{...wild.e.location},until:now+6000});else remembered=lock.last??null}
    if(!wild){combatTargets.delete(id);wild=hostiles.filter(v=>alive(v.e)&&gap(e.location,v.e.location)<=ACQUIRE&&gap(p.location,v.e.location)<=14&&(canSee(d,e.location,v.e.location)||canSee(d,p.location,v.e.location))).sort((a,b)=>gap(e.location,a.e.location)-gap(e.location,b.e.location))[0];if(wild)combatTargets.set(id,{id:wild.e.id,last:{...wild.e.location},until:now+6000})}
    enemy=wild?.e;
   }
   if(enemy){
    cancelCivic(id,e,p,'敵が近いので、収穫を中断した。');
    cancelForage(id,p,'敵が近いので、メテは案内を中断した。');
    const reach=trial&&enemy.id===trial.id?2.4:2.1;
    cancelClaw(id,e,p,'戦闘のため岩の調査を中断した。');
    if(gap(e.location,enemy.location)<=reach&&canSee(d,e.location,enemy.location)){
     stopMotion(e);routes.delete(id);routeJobs.delete(id);
     if((attackDue.get(id)||0)<now){attackDue.set(id,now+1800);try{if(enemy.applyDamage(summonAttack(c),{cause:'entityAttack',damagingEntity:e})&&wild?.e.id===enemy.id)participation.set(wild.wildId+"|"+p.id,{owner:p.id,id:c.id,at:now})}catch{}}
     continue;
    }
    const boost=towaCombatTarget(enemy.typeId,enemy.location)&&towaCombatPosition(e.location)&&towaCombatPosition(p.location)?TOWA_COMPANION.fight:regionalCombatTarget(enemy.typeId,enemy.location)&&regionalCombatPosition(e.location)&&regionalCombatPosition(p.location)?.30:0;
    routedMove(d,e,c,remembered??enemy.location,now,true,reach-.1,boost);continue
   }
   if(clawTick(world,d,e,p,c,now))continue;
   if(civicTick(world,d,e,p,c,now))continue;
   if(forageTick(world,d,e,p,c,now))continue;
   follow(d,e,p,c,now)
  }catch{stopMotion(e);routes.delete(id);routeJobs.delete(id)}
 }
}

export function summonFollowDiagnostic(id,d){
 try{const m=manifestations.get(id),e=m?.e,p=m?.p,c=m?.c,at=e?.location,job=routeJobs.get(id),route=routes.get(id),trail=followTrails.get(id);
 if(!at||!p||!c)return {manifested:!!m};
 const center={x:Math.floor(at.x)+.5,y:Math.floor(at.y+.06),z:Math.floor(at.z)+.5},around=[];
 for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const q={x:center.x+dx,y:center.y,z:center.z+dz};around.push({q,clear:companionClear(d,c.species,q),floor:typeAt(d,{...q,y:q.y-1}),foot:typeAt(d,q),head:typeAt(d,{...q,y:q.y+1})})}
 return {at,owner:p.location,clear:companionClear(d,c.species,at),route:route?{goal:route.goal,path:route.path,until:route.until}:null,job:job?{goal:job.goal,from:job.from}:null,trail:trail??[],stair:stairMotions.get(id)??null,hold:puzzleHolds.has(id),target:combatTargets.get(id)??null,around}
 }catch{return null}}
