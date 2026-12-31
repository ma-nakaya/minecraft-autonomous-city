// Physical adapter: chat is a request, never a proof. All ownership/evidence are server-side.
import {readSummonLedger,captureSummon,recordSummonActivity,setActiveSummon,offerSummon,acceptSummonOffer,cancelSummonOffer,isCapturedWild,getActiveSummon} from './summon_ledger.js';
import {loadedWild,ecoIdentity,ecologyClear,readEcology,retireCaptured} from './ecology.js';
import {trialTarget} from "./trial_rules.js";
import {storyMissionEligible} from './story_chapter.js';
import {typeAt,canSee,nextMotion,stopMotion,planWalk} from './navigation.js';
import {LAYOUT} from './layout.js';
import {SURVEYS,SURVEY_TYPE} from './investigation.js';
import {EAST_PLAN} from './east_plan.js';
import {DRAIN_PLAN} from './drain_plan.js';
let eastCaptureVeilback=()=>false,eastHostiles=()=>[],eastNodeState=()=>null;
export function configureEastSummons(adapter){({capture:eastCaptureVeilback,hostiles:eastHostiles,node:eastNodeState}=adapter)}
const types={mete:'lanternmap:mete',kokuashi:'lanternmap:bond_kokuashi',rekkyu:'lanternmap:rekkyu',veilback:'lanternmap:veilback',cinderling:'lanternmap:cinderling'};
const width={mete:.32,kokuashi:.78,rekkyu:.68,veilback:.36,cinderling:.42},height={mete:2,kokuashi:3,rekkyu:3,veilback:2,cinderling:1};
const AIR=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']);
const FLOOR=new Set(['lanternmap:ground','lanternmap:moss','lanternmap:stone','lanternmap:path','lanternmap:beam','lanternmap:plaster','lanternmap:metal','lanternmap:sluice_rail','lanternmap:sluice_plate_off','lanternmap:sluice_plate_on']);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const principal=p=>p.name.normalize('NFC').toLowerCase();
function hash(s,seed){let h=seed;for(const x of s){h=Math.imul(h^x.codePointAt(0),16777619)}return (h>>>0).toString(16)}
const personId=p=>hash(principal(p),2166136261)+hash(principal(p),1234567);
const bondTag=e=>{try{return e.getTags().find(t=>/^bond:s[1-9]\d*$/.test(t))?.slice(5)}catch{return null}};
function entities(d){return Object.values(types).flatMap(type=>d.getEntities({type})).filter(e=>!!bondTag(e))}
const owners=new Map(),guards=new Set(),attackDue=new Map(),xpChecked=new Set(),routes=new Map(),trialRoutes=new Map(),offerLinks=new Map(),participation=new Map();
const playerAttackAt=new Map(),puzzleHolds=new Map();
export const summonAttack=c=>Math.min(7,({mete:2,kokuashi:4,rekkyu:5,veilback:2,cinderling:3}[c.species]??2)+Math.floor((Math.max(1,c.level)-1)/8));
export function companionParticipated(p,id,wildId,now=Date.now()){const r=participation.get(wildId);return !!r&&r.owner===p.id&&r.id===id&&now-r.at<=30000}
function gamePlayer(p){try{return p.typeId==='minecraft:player'&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())}catch{return false}}
function validSummonPlayer(p){return gamePlayer(p)&&['minecraft:overworld','overworld'].includes(p.dimension.id)}
function near(a,b,range){try{return a.dimension.id===b.dimension.id&&gap(a.location,b.location)<=range&&canSee(a.dimension,a.location,b.location)}catch{return false}}
function say(p,t){try{p.sendMessage(t)}catch{}}
const failText={not_owned:'自分の召喚獣を指定してください。',trade_locked:'交換予約中です。',wild_captured:'この個体はすでに捕獲されています。',evidence_used:'すでに報酬を受け取っています。',active_trade:'交換する2体は先に召還してください。',trade_pending:'進行中の交換があります。',offer_closed:'交換の期限切れ・終了です。',not_recipient:'この交換を承諾できる相手ではありません。',storage_uncertain:'記録状態が不明なため再実行しません。図鑑を確認してください。'};
const tellFailure=(p,r)=>say(p,failText[r.reason]||'操作を確定できませんでした。図鑑を確認してください。');
const detail=c=>c.id+' '+c.name+' Lv'+c.level+' ('+c.xp+' XP)';
function hasWhistle(p){const inv=p.getComponent('minecraft:inventory')?.container;if(!inv)return false;for(let i=0;i<inv.size;i++)if(inv.getItem(i)?.typeId==='lanternmap:binding_whistle')return true;return false}
export function companionClear(d,species,p){
 const r=width[species],h=height[species];if(!r||!h)return false;const seen=new Set(),y=Math.floor(p.y+.06);
 for(const dx of [-r,r])for(const dz of [-r,r]){const x=Math.floor(p.x+dx),z=Math.floor(p.z+dz),k=x+','+z;if(seen.has(k))continue;seen.add(k);if(!FLOOR.has(typeAt(d,{x,y:y-1,z})))return false;for(let k=0;k<h;k++)if(!AIR.has(typeAt(d,{x,y:y+k,z})))return false}return true;
}
function spawnPoint(p,species){
 const a=p.location,d=p.dimension;
 for(const [dx,dz] of [[2.5,0],[-2.5,0],[0,2.5],[0,-2.5],[3,3],[-3,-3],[3,-3],[-3,3]]){
  const q={x:Math.floor(a.x+dx)+.5,y:Math.floor(a.y+.06),z:Math.floor(a.z+dz)+.5};
  if(companionClear(d,species,q)&&d.getEntities({location:q,maxDistance:1.8}).length===0)return q;
 }return null;
}
function remove(e){try{e.remove();return true}catch{return false}}
function recallLoaded(p,id){let ok=true;for(const e of entities(p.dimension).filter(e=>bondTag(e)===id))if(!remove(e))ok=false;return ok}

// A same-range, same-target server-validated fallback for a physical melee interaction.
// Uses no player level and never targets residents, players, owned summons or grazers.
export const combatChatCommand=raw=>typeof raw==='string'&&/^戦闘\s*[：:]\s*攻撃$/.test(raw.trim());
export function playerAttack(world,p,target=null,now=Date.now(),requireStaff=false){
 if(!validSummonPlayer(p))return {ok:false,reason:'mode'};
 try{
  const d=p.dimension,s=readEcology(world,now),eligible=loadedWild(d).filter(v=>v.slot.species==='rekkyu'&&near(p,v.e,3)&&ecologyClear(d,v.slot,v.e.location)&&s.slots[v.slot.id].gen===v.gen&&s.slots[v.slot.id].state==='alive'&&isCapturedWild(world,v.wildId)===false);
  eligible.push(...eastHostiles(d).filter(v=>near(p,v.e,3)));
  const selected=target?eligible.find(v=>v.e.id===target.id):eligible.sort((a,b)=>gap(a.e.location,p.location)-gap(b.e.location,p.location))[0];
  if(!selected)return {ok:false,reason:'not_in_range'};
  const key=principal(p);if((playerAttackAt.get(key)||0)>now)return {ok:false,reason:'cooldown'};
  const inv=p.getComponent('minecraft:inventory')?.container,slot=p.selectedSlotIndex,held=inv?.getItem(slot);
  const staff=held?.typeId==='lanternmap:guard_staff';if(requireStaff&&!staff)return {ok:false,reason:'staff_required'};
  let durability=null;if(staff){durability=held.getComponent('minecraft:durability');if(!durability||durability.damage>=durability.maxDurability)return {ok:false,reason:'staff_invalid'}}
  playerAttackAt.set(key,now+1200);
  const damage=staff?2:1;const applied=selected.e.applyDamage(damage,{cause:'entityAttack',damagingEntity:p});if(!applied)return {ok:false,reason:'damage_not_applied'};
  if(staff){try{if(durability.damage+1>=durability.maxDurability)inv.setItem(slot,undefined);else{durability.damage+=1;inv.setItem(slot,held)}}catch{say(p,'装備耐久の反映を確認できませんでした。')}}
  try{p.onScreenDisplay.setActionBar('敵対個体への攻撃 '+damage)}catch{}
  return {ok:true,damage};
 }catch{return {ok:false,reason:'attack_uncertain'}}
}
export function handleCombatChat(world,p,raw){
 if(!combatChatCommand(raw))return false;const r=playerAttack(world,p);
 if(!r.ok&&r.reason!=='cooldown')say(p,'見える位置で敵対する裂穹から3m以内に近づこう。');return true
}
export function parseSummonChat(raw){
 if(typeof raw!=='string')return null;const m=raw.trim().match(/^召喚獣(?:\s*[：:]\s*(.*))?$/);if(!m)return null;const t=(m[1]||'').trim();if(!t||t==='図鑑'||t==='ヘルプ')return {kind:'list'};
 if(['捕獲','報告','戻す','護衛','追従','霞背獣'].includes(t))return {kind:t};
 const x=t.match(/^(召喚|承諾|取消)\s+([st][1-9]\d*)$/);if(x)return {kind:x[1],id:x[2]};
 const fields=t.split('|').map(v=>v.trim());
 if(fields[0]==='交換'&&fields.length===4&&fields[1]&&/^s[1-9]\d*$/.test(fields[2])&&/^s[1-9]\d*$/.test(fields[3]))return {kind:'交換',player:fields[1],give:fields[2],want:fields[3]};
 return {kind:'invalid'};
}
export const summonChatCommand=raw=>parseSummonChat(raw)!==null;
export function summonNearbyHint(world,p){
 try{if(!validSummonPlayer(p)||Math.hypot(p.location.x+11,p.location.z-27.5)>9)return null;
 const state=readSummonLedger(world,p);if(state.ok&&!state.creatures.length)return "芽蹄の生息地 | 旅の手帳 > 召喚獣";
 return null}catch{return null}
}

export function handleSummonChat(world,p,raw){
 const cmd=parseSummonChat(raw);if(!cmd)return false;if(!validSummonPlayer(p)){say(p,'冒険・サバイバルモードの地上世界で利用できます。');return true}
 try{
  const state=readSummonLedger(world,p);if(!state.ok){tellFailure(p,state);return true}
  if(cmd.kind==='list'||cmd.kind==='invalid'){
   say(p,'【召喚獣図鑑】'+(state.creatures.length?'':'まだ仲間がいない。トワの南の草地にいる芽蹄が最初の仲間。結び笛（建材2個を縦）を作ろう。'));
   for(const c of state.creatures.slice(0,30))say(p,detail(c)+(state.active===c.id?' [召喚中]':''));
   for(const o of state.offers)say(p,'交換 '+o.id+' '+o.direction+' '+detail(o.give)+' ⇄ '+detail(o.want));
   say(p,'召喚獣:捕獲 / 報告 / 召喚 s1 / 戻す / 護衛 / 追従');
   say(p,'交換：召喚獣:交換 | 相手の名前 | 自分ID | 相手ID　承諾：召喚獣:承諾 t1');return true
  }
  if(cmd.kind==='霞背獣'){if(!eastCaptureVeilback(p))say(p,'霞野で契約できます。');return true}
  if(cmd.kind==='捕獲'){
   if(!hasWhistle(p)){say(p,'結び笛が必要。建材2個を縦に並べてクラフトしてください。');return true}
   const eco=readEcology(world),wild=loadedWild(p.dimension).filter(v=>v.slot.species==='mete'&&near(p,v.e,3)&&ecologyClear(p.dimension,v.slot,v.e.location)&&eco.slots[v.slot.id].state==='alive'&&eco.slots[v.slot.id].gen===v.gen);
   wild.sort((a,b)=>gap(a.e.location,p.location)-gap(b.e.location,p.location));
   const t=wild[0];if(!t){say(p,'安全な草地にいる芽蹄へ見える位置から3m以内に近づこう。');return true}
   if(loadedWild(p.dimension).some(v=>v.slot.species==='rekkyu'&&gap(v.e.location,t.e.location)<4)){say(p,'捕食者が近くにいる。芽蹄が落ち着くまで待とう。');return true}
   const r=captureSummon(world,p,{species:'mete',kind:'craft',wildId:t.wildId,evidenceId:'bind:'+t.wildId});
   if(r.ok){retireCaptured(world,t.e);say(p,detail(r.creature)+' が仲間になった！');}else{if(isCapturedWild(world,t.wildId)===true)retireCaptured(world,t.e);tellFailure(p,r)}
   return true;
  }
  if(cmd.kind==='報告'){
   const m=p.dimension.getEntities({type:'lanternmap:resident',tags:['lanternmap:npc.mitsu']}).find(e=>near(p,e,4));
   if(!m||!storyMissionEligible(world,p)){say(p,'序章の帰還報告を終え、工房のミツへ話しかけよう。');return true}
   const wid='mission:chapter1:'+personId(p), r=captureSummon(world,p,{species:'kokuashi',kind:'mission',wildId:wid,evidenceId:'contract:'+wid});
   if(r.ok)say(p,'ミツとの契約で '+detail(r.creature)+' が仲間になった！');else tellFailure(p,r);return true;
  }
  if(cmd.kind==='戻す'){
   const r=setActiveSummon(world,p,null);if(!r.ok){tellFailure(p,r);return true}
   if(state.active){recallLoaded(p,state.active);guards.delete(state.active);routes.delete(state.active);puzzleHolds.delete(state.active)}
   say(p,'召喚獣を召還した。');return true;
  }
  if(cmd.kind==='召喚'){
   const c=state.creatures.find(v=>v.id===cmd.id);if(!c){say(p,'自分の図鑑の個体IDを指定してね。');return true}
   const q=spawnPoint(p,c.species);if(!q){say(p,'ここは狭い。広く安全な場所で召喚してください。');return true}
   const r=setActiveSummon(world,p,c.id);if(!r.ok){tellFailure(p,r);return true}
   if(state.active&&state.active!==c.id){recallLoaded(p,state.active);guards.delete(state.active);puzzleHolds.delete(state.active)}
   if(!recallLoaded(p,c.id)){say(p,'以前の実体を確認できないため、再召喚を停止しました。');return true}
   let e;try{e=p.dimension.spawnEntity(types[c.species],q);e.addTag('bond:'+c.id);e.nameTag=c.name+' Lv'+c.level;try{e.setProperty('lanternmap:bonded',true)}catch{};owners.set(c.id,p);say(p,detail(c)+' を召喚した！')}
   catch{if(e)remove(e);say(p,'召喚実体を確定できなかった。広い場所で一旦召還してください。')}
   return true;
  }
  if(cmd.kind==='護衛'||cmd.kind==='追従'){
   if(!state.active){say(p,'先に召喚してください。');return true}
   if(cmd.kind==='護衛')guards.add(state.active);else {guards.delete(state.active);puzzleHolds.delete(state.active)}
   say(p,cmd.kind==='護衛'?'近くの敵対野生個体から護衛する。':'追従に戻す。');return true
  }
  if(cmd.kind==='交換'){
   const target=world.getAllPlayers().find(q=>q.name===cmd.player&&validSummonPlayer(q)&&near(p,q,6));
   if(!target||target.id===p.id){say(p,'交換相手と同じ場所にいよう。');return true}
   if(entities(p.dimension).some(e=>[cmd.give,cmd.want].includes(bondTag(e)))){say(p,'交換する2体を召還してから提案してください。');return true}
   const r=offerSummon(world,p,target,cmd.give,cmd.want);if(!r.ok){tellFailure(p,r);return true}
   offerLinks.set(r.offer.id,{from:p,to:target,until:r.offer.expiresAt});
   say(p,'提案 '+r.offer.id+' を送った。60秒以内に相手が承諾すると交換される。');
   say(target,p.name+' から交換提案 '+r.offer.id+'：受取 '+detail(r.offer.give)+' / 渡す '+detail(r.offer.want)+'。旅の手帳 > 召喚獣 > 交換から承諾または取消できます。');
   return true;
  }
  if(cmd.kind==='承諾'){
   const offer=state.offers.find(v=>v.id===cmd.id);if(!offer){say(p,'期限切れか存在しない提案です。');return true;}
   if(entities(p.dimension).some(e=>[offer.giveId,offer.wantId].includes(bondTag(e)))){say(p,'両方の召喚獣を召還してください。');return true}
   const r=acceptSummonOffer(world,p,cmd.id);if(!r.ok){tellFailure(p,r);return true}
   say(p,'交換成立！ '+detail(r.received)+' を受け取った。');
   const link=offerLinks.get(cmd.id);if(link){say(link.from,'交換成立！ '+detail(r.given)+' を受け取った。');offerLinks.delete(cmd.id)}return true;
  }
  if(cmd.kind==='取消'){const r=cancelSummonOffer(world,p,cmd.id);if(r.ok){say(p,'交換を取り消した。');offerLinks.delete(cmd.id)}else tellFailure(p,r);return true}
  return true;
 }catch{say(p,'状態の照合に失敗したため操作を中止しました。');return true}
}
export function companionOwnerFor(e){
 const id=bondTag(e),p=id?owners.get(id):null;
 // Revalidate proximity before assigning a kill to a player (canonical owner map from last tick).
 try{return p&&validSummonPlayer(p)&&near(p,e,12)?p:null}catch{return null}
}
export function holdSummonOnPlate(world,p,target){
 if(!validSummonPlayer(p)||gap(p.location,target)>4.5)return false;
 try{const r=getActiveSummon(world,p);if(!r.ok||!r.creature)return false;const c=r.creature,d=p.dimension;
  if(!['lanternmap:sluice_plate_off','lanternmap:sluice_plate_on'].includes(typeAt(d,{...target,y:target.y-1}))||!companionClear(d,c.species,target))return false;
  const es=entities(d).filter(e=>bondTag(e)===c.id&&e.typeId===types[c.species]);if(es.length!==1||gap(es[0].location,target)>8||gap(es[0].location,p.location)>10)return false;
  const path=planWalk(d,es[0].location,target,{maxNodes:180});if(gap(es[0].location,target)>.38&&!path?.length)return false;
  puzzleHolds.set(c.id,{owner:p.id,target:{...target},path:path??[],until:Date.now()+45000});routes.delete(c.id);return true
 }catch{return false}
}
function holdTick(d,e,p,c,now){
 const h=puzzleHolds.get(c.id);if(!h)return false;
 if(h.owner!==p.id||h.until<now||gap(p.location,h.target)>12||!companionClear(d,c.species,h.target)){puzzleHolds.delete(c.id);return false}
 if(gap(e.location,h.target)<.38){stopMotion(e);return true}
 while(h.path.length&&gap(e.location,h.path[0])<.3)h.path.shift();
 if(!h.path.length)h.path=planWalk(d,e.location,h.target,{maxNodes:180})??[];
 if(!h.path.length){puzzleHolds.delete(c.id);return false}
 if(!nextMotion(e,d,h.path[0]).ok){puzzleHolds.delete(c.id);stopMotion(e)}return true
}
function follow(d,e,p,c,now){
 const a=e.location,b=p.location,dist=gap(a,b);
 if(dist<2.5||dist>24){stopMotion(e);routes.delete(c.id);return}
 let route=routes.get(c.id);
 if(!route||gap(route.dest,b)>3||route.until<now){
  const goals=[[2,0],[-2,0],[0,2],[0,-2]].map(([x,z])=>({x:Math.floor(b.x+x)+.5,y:Math.floor(b.y+.06),z:Math.floor(b.z+z)+.5})).filter(q=>companionClear(d,c.species,q));
  const dest=goals.sort((x,y)=>gap(a,x)-gap(a,y))[0];
  if(!dest){stopMotion(e);return}
  const path=planWalk(d,a,dest,{maxNodes:180});
  if(!path?.length){stopMotion(e);routes.set(c.id,{dest:{...b},path:[],until:now+2000});return}
  route={dest:{...b},path:path,until:now+5000};routes.set(c.id,route)
 }
 while(route.path.length&&gap(e.location,route.path[0])<.35)route.path.shift();
 if(!route.path.length){stopMotion(e);return}
 const target=route.path[0],dxy=Math.hypot(target.x-a.x,target.z-a.z);
 if(dxy<.05){stopMotion(e);return}
 const q={x:a.x+(target.x-a.x)/dxy*Math.min(.5,dxy),y:a.y,z:a.z+(target.z-a.z)/dxy*Math.min(.5,dxy)};
 if(!companionClear(d,c.species,q)){stopMotion(e);routes.delete(c.id);return}
 nextMotion(e,d,target);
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
// Maintain a destination-adjacent route instead of repeatedly walking into a rune.
function chaseTrial(d,e,enemy,c,now){
 const a=e.location,q=enemy.location;
 let route=trialRoutes.get(c.id);
 if(!route||gap(q,route.goal)>2||route.until<now||!route.path.length){
  const goals=[[1.5,0],[-1.5,0],[0,1.5],[0,-1.5],[1.3,1.3],[-1.3,1.3],[1.3,-1.3],[-1.3,-1.3]].map(([x,z])=>({x:Math.floor(q.x+x)+.5,y:Math.floor(q.y+.06),z:Math.floor(q.z+z)+.5})).filter(v=>companionClear(d,c.species,v)&&gap(v,q)<=2.15&&canSee(d,v,q)).sort((x,y)=>gap(a,x)-gap(a,y));
  for(const dest of goals.slice(0,3)){const path=planWalk(d,a,dest,{maxNodes:120});if(!path?.length)continue;route={goal:{...q},path,until:now+4000};trialRoutes.set(c.id,route);break}
 }
 if(!route?.path?.length){stopMotion(e);return}
 while(route.path.length&&gap(e.location,route.path[0])<.28)route.path.shift();
 if(!route.path.length){trialRoutes.delete(c.id);stopMotion(e);return}
 if(!nextMotion(e,d,route.path[0]).ok){trialRoutes.delete(c.id);stopMotion(e)}
}
const exploreSites=['overlook','oldSettlement','ridgeTrail','oldCargoLine','lightView'];
export function tickSummons(world,d,players,now=Date.now()){
 const all=entities(d);owners.clear();
 const active=new Map();
 for(const p of players){if(!validSummonPlayer(p))continue;const r=getActiveSummon(world,p,now);if(!r.ok){for(const e of all)stopMotion(e);return}if(r.creature)active.set(r.creature.id,{p,c:r.creature})}
 const seen=new Set();for(const e of all){
  const id=bondTag(e),info=active.get(id);
  // Only one loaded manifestation can act. An absent owner does not change the ledger.
  if(!info||seen.has(id)){remove(e);continue}
  seen.add(id);const {p,c}=info;
  if(!validSummonPlayer(p)||e.typeId!==types[c.species]){remove(e);continue}
  if(gap(e.location,p.location)>24){stopMotion(e);continue}
  owners.set(id,p);
  try{const name=c.name+' Lv'+c.level;if(e.nameTag!==name)e.nameTag=name}catch{}
  if(holdTick(d,e,p,c,now))continue;
  const trial=trialTarget(world,d,p,c);
  if(guards.has(id)||trial){
   const wild=guards.has(id)?[...loadedWild(d).filter(v=>v.slot.species==='rekkyu'),...eastHostiles(d)].find(v=>near(e,v.e,5)&&near(p,v.e,10)):null;
   const enemy=trial&&near(p,trial,12)&&gap(e.location,trial.location)<10?trial:wild?.e;
   if(enemy){
    if(gap(e.location,enemy.location)<=2.1&&canSee(d,e.location,enemy.location)){
     stopMotion(e);if((attackDue.get(id)||0)<now){attackDue.set(id,now+1800);try{if(enemy.applyDamage(summonAttack(c),{cause:'entityAttack',damagingEntity:e})&&wild?.e.id===enemy.id)participation.set(wild.wildId,{owner:p.id,id:c.id,at:now})}catch{}};continue;
    }
    if(trial&&enemy.id===trial.id){chaseTrial(d,e,enemy,c,now);continue}
    const q=enemy.location,a=e.location,n=Math.hypot(q.x-a.x,q.z-a.z);
    if(n>.01){const step={x:a.x+(q.x-a.x)/n*.45,y:a.y,z:a.z+(q.z-a.z)/n*.45};if(companionClear(d,c.species,step)){nextMotion(e,d,q);continue}

    }
   }
  }
  if(!trial)trialRoutes.delete(c.id);
  follow(d,e,p,c,now);companionSense(d,e,p,c,now);
  for(const site of exploreSites){
   const pos=LAYOUT.sites[site];if(!pos||gap(p.location,pos)>4||gap(e.location,pos)>6||!companionClear(d,c.species,e.location))continue;
   const ev='explore:'+id+':'+site;
   if(xpChecked.has(ev))continue;const r=recordSummonActivity(world,p,{creatureId:id,evidenceId:ev,kind:'explore'},now);xpChecked.add(ev);
   if(r.ok)say(p,c.name+' が探索で '+r.awarded+' XP を得た'+(r.levelUp?'！レベルアップ':'。'));
  }
 }
 for(const [id,h] of puzzleHolds)if(h.until<=now||!active.has(id))puzzleHolds.delete(id);
 for(const [id,until] of explorationCues)if(until<=now)explorationCues.delete(id);
 for(const [id,l] of offerLinks)if(l.until<now)offerLinks.delete(id);
 for(const [id,l] of participation)if(now-l.at>30000)participation.delete(id);
}
