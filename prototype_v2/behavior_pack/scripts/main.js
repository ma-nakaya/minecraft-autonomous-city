import {world,system} from "@minecraft/server";
import {ModalFormData,ActionFormData} from "@minecraft/server-ui";
import {LAYOUT} from "./layout.js";
import {PROFILES,PROFILE_BY_ID} from "./profiles.js";
import {createState,loadState,record,updateNeeds,receiveMessage,makeSnapshot,beginDecision,setPhase,endAction,finishWork,finishEating,finishConversation,sleepInvariant,sleepFinish,wake,isNight,distance,clean} from "./engine.js";
import {horizontal,planWalk,typeAt,clearAt,clearLine,canSee,faceToward,nextMotion,stopMotion} from "./navigation.js";
import {tickCreatures,registerCreatureHit} from "./creature.js";
import {selectChatTarget} from "./chat_route.js";
import {brain} from "./brain_client.js";
import {canOffer,optionsFor,applyLetter} from "./letter.js";
import {layoutWithBridge,tickWorld,worldFactsFor,giveStarterToPresent} from "./gameplay.js";
const NS="lanternmap:",RESIDENT=NS+"resident",CREATURE=NS+"kokuashi",INIT=NS+"initialized_v2";
const TAG=NS+"npc.",DIM="overworld",SESSION=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);
const anchors=Object.fromEntries(LAYOUT.residents.map(v=>[v.id,v]));
const states=new Map(),quarantined=new Set(),pending=new Map(),trips=new Map(),due=new Map(),openForms=new Set();
let seq=0,brainBackoff=0,lastBrainError=0,initInProgress=false,brainReason="";
const focus=new Map(),playerThrottle=new Map(),nextThought=new Map();
const chatRange=6,focusTicks=20*30;
function focusPlayer(p,id){focus.set(playerKey(p),{id,until:system.currentTick+focusTicks})}
function notifyPlayer(p,id,message){try{p.sendMessage("§7["+PROFILE_BY_ID[id].name+"] "+message+"§r")}catch{}}
function replyFailed(s,req,reason,actors){
 if(!req?.replyToId)return;
 const player=actors.get(req.replyTarget);if(player)notifyPlayer(player,s.id,reason+"。もう一度話しかけられます。");
 s.inbox=s.inbox.filter(m=>!req.replyIds?.includes(m.id));record(s,"conversation_failed",reason,time(),{actor:req.replyTarget});store(s)
}
function playerMessage(s,v){return s.inbox.find(m=>m.from.startsWith("player:")&&v.actors.some(x=>x.id===m.from&&x.near))}
function routine(id,e,s,actors){
 if(s.action||pending.has(id)||system.currentTick<(due.get(id)||0))return;
 const v=viewFor(id,e,actors);let raw;
 if(isNight(v.tod))raw={action:"sleep",reason:"日課: 夜は寝床へ",target:null,text:""};
 else if(s.needs.hunger>.55&&s.stock.meal>0)raw={action:"eat",reason:"日課: 食事",target:null,text:""};
 else if(s.stock.supply>0&&s.needs.fatigue<.75&&v.tod<9500)raw={action:"work",reason:"日課: 職場で作業",target:null,text:""};
 else {const a=anchors[id],target=distance(e.location,a.meeting)>1.1?"meeting":distance(e.location,a.work)>1.1?"work":"home";
  raw={action:"move",reason:"日課: 散歩と生活動線",target,text:""}}
 const req={id:SESSION+"-routine-"+(++seq),revision:s.revision,expires:Date.now()+3000};const r=beginDecision(s,req,raw,v,time());
 if(r.ok){s.action.routine=true;store(s);due.set(id,system.currentTick+100)}
}

const posePending=new Map();
let clockStart=null,clockBase=0;
function time(){
 if(clockStart===null){const saved=world.getDynamicProperty(NS+"sim_clock");clockBase=Number.isSafeInteger(saved)?saved:world.getAbsoluteTime();clockStart=system.currentTick}
 return clockBase+Math.max(0,system.currentTick-clockStart)
}
const log=(s)=>console.log("[lanternmap] "+s);
function dim(){return world.getDimension(DIM)}
function playerKey(p){return "player:"+p.name}
function residentId(e){try{return e.getTags().find(t=>t.startsWith(TAG))?.slice(TAG.length)}catch{return null}}
function loadedResidents(){return dim().getEntities({type:RESIDENT})}
function actorMap(){const map=new Map();for(const e of loadedResidents()){const id=residentId(e);if(id&&PROFILE_BY_ID[id]){if(map.has(id)){quarantined.add(id);log("duplicate resident "+id+"; stopped");map.delete(id)}else if(!quarantined.has(id))map.set(id,e)}}
 for(const p of world.getAllPlayers()){if(p.dimension.id==="minecraft:overworld"||p.dimension.id==="overworld")map.set(playerKey(p),p)}return map}
function store(s){if(quarantined.has(s.id))return false;try{
 const raw=JSON.stringify(s);if(raw.length>27000)throw Error("resident state too large");world.setDynamicProperty(NS+"sim_clock",time());world.setDynamicProperty(NS+"brain."+s.id,raw);
 return true;
 }catch(e){quarantined.add(s.id);log(s.id+" persistence failed; stopped until inspected: "+e);return false}}
function state(id){if(quarantined.has(id))return null;if(states.has(id))return states.get(id);
 try{const raw=world.getDynamicProperty(NS+"brain."+id);if(raw===undefined)throw Error("missing state (no auto reset)");const s=loadState(raw,PROFILE_BY_ID[id],time());states.set(id,s);return s}
 catch(e){quarantined.add(id);log(id+" state unavailable: "+e);return null}}
function property(e,key,value){try{e.setProperty(key,value);return true}catch(e){log("property write failed "+key+": "+e);return false}}
function propertyMatches(e,key,value){try{return e.getProperty(key)===value}catch{return false}}
function say(e,line,target){if(target&&target.typeId==="minecraft:player"){target.sendMessage(e.nameTag+"： "+line);const id=residentId(e);if(id)focusPlayer(target,id);return}
 for(const p of world.getAllPlayers()){if(p.dimension.id===e.dimension.id&&distance(p.location,e.location)<=12)p.sendMessage(e.nameTag+"： "+line)}}
function viewFor(id,e,actors){const a=anchors[id],sites={home:a.home,work:a.work,meeting:a.meeting,...LAYOUT.sites};if(sites.lightView){delete sites.light;}const visible=[];
 for(const [tid,x] of actors){if(tid===id)continue;try{if(distance(e.location,x.location)>24||!canSee(dim(),e.location,x.location))continue;visible.push({id:tid,name:PROFILE_BY_ID[tid]?.name||x.name,type:PROFILE_BY_ID[tid]?"resident":"player",position:{x:Math.round(x.location.x*10)/10,y:Math.round(x.location.y*10)/10,z:Math.round(x.location.z*10)/10},near:distance(e.location,x.location)<=chatRange})}catch{}}
 return {time:time(),canOfferLetter:id==="nagi"&&canOffer(time()),wallTime:Date.now(),tod:world.getTimeOfDay(),location:{x:Math.round(e.location.x*10)/10,y:Math.round(e.location.y*10)/10,z:Math.round(e.location.z*10)/10},actors:visible,sites,homeSite:"home",workSite:"work"}
}
function fail(s,e,detail){stopMotion(e);trips.delete(s.id);const a=s.action;
 if(a?.kind==="reply"&&a.target?.startsWith("player:"))replyFailed(s,{replyToId:a.replyIds?.[0],replyTarget:a.target,replyIds:a.replyIds},"会話を届けられませんでした",actorMap());
 endAction(s,false,detail,time());store(s);due.set(s.id,system.currentTick+40);log(s.id+" action failed: "+detail)}
function complete(s,e,detail,fields={}){stopMotion(e);trips.delete(s.id);endAction(s,true,detail,time(),fields);store(s);due.set(s.id,system.currentTick+40)}
function markDue(id){due.set(id,system.currentTick)}
function isServerEvent(ev){return String(ev.sourceType||"").toLowerCase()==="server"&&!ev.sourceEntity}
function blockSolid(p){const t=typeAt(dim(),p);return typeof t==="string"&&t.startsWith(NS)}
function mapReady(){
 const d=dim();if(!LAYOUT.residents.every(a=>clearAt(d,a.spawn)&&typeAt(d,a.bedBlock)===NS+"bed"&&typeAt(d,a.bedFootBlock)===NS+"bed_foot"))return false;
 if(!LAYOUT.waypoints||!Object.values(LAYOUT.waypoints).every(p=>clearAt(d,p)))return false;
 const light=LAYOUT.sites.light;return Boolean(light&&typeAt(d,light)===NS+"lamp"&&clearAt(d,LAYOUT.arrival));
}
function initialize(){
 if(initInProgress){log("initialization already running");return}
 if(world.getDynamicProperty(INIT)){log("already initialized; no regeneration");return}
 if(!mapReady()){log("map not verified/loaded; follow MAP.md, no resident spawned");return}
 initInProgress=true;const d=dim(),tagged=loadedResidents(),verification=[];
 try{
  for(const p of PROFILES){const id=p.id;let matches=tagged.filter(e=>residentId(e)===id);
   if(matches.length>1)throw Error("duplicate "+id);
   let e=matches[0];const exists=world.getDynamicProperty(NS+"brain."+id);
   if(!e&&exists!==undefined)throw Error(id+" existing state but entity not loaded; refusing duplicate");
   if(!e){e=d.spawnEntity(RESIDENT,anchors[id].spawn);e.addTag(TAG+id)}
   e.nameTag=p.name;
   if(!property(e,NS+"variant",p.variant)||!property(e,NS+"lying",false))throw Error(id+" property change failed");
   verification.push({p,e,exists})
  }
  // Bedrock entity property writes become observable on a subsequent tick.
  system.runTimeout(()=>{
   try{
    for(const {p,e,exists} of verification){
     if(!propertyMatches(e,NS+"variant",p.variant)||!propertyMatches(e,NS+"lying",false))throw Error(p.id+" model properties not confirmed");
     if(exists===undefined){const s=createState(p,time());states.set(p.id,s);if(!store(s))throw Error("state save failed "+p.id)}
    }
    const creature=d.getEntities({type:CREATURE});if(!creature.length)d.spawnEntity(CREATURE,LAYOUT.creatureSpawn);
    world.setDynamicProperty(INIT,true);giveStarterToPresent();log("prototype initialized; existing world was not touched by script map generation");
   }catch(err){log("initialization incomplete: "+err)}finally{initInProgress=false}
  },3);
 }catch(err){initInProgress=false;log("initialization incomplete: "+err)}
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{
 if(ev.id===NS+"init"){if(isServerEvent(ev))system.run(initialize);else log("init refused: dedicated console only")}
 if(ev.id===NS+"status"&&isServerEvent(ev)){for(const p of PROFILES){const s=state(p.id), e=actorMap().get(p.id); log(JSON.stringify({id:p.id,pos:e?.location,lying:e?.getProperty(NS+"lying"),quarantined:quarantined.has(p.id),action:s?.action,revision:s?.revision,needs:s?.needs,pending:pending.has(p.id)}))}}
});
function queueDecision(id,e,s,actors){
 if(quarantined.has(id)||pending.has(id)||[ "sleeping","sleeping_pending","waking_pending"].includes(s.action?.phase))return;
 const v=viewFor(id,e,actors),direct=playerMessage(s,v);
 const online=v.actors.some(a=>a.type==="player"); // no paid calls with no nearby player
 const mayThink=online&&Date.now()>=brainBackoff&&system.currentTick>=(nextThought.get(id)||0);
 if(direct&&Date.now()<brainBackoff){replyFailed(s,{replyToId:direct.id,replyTarget:direct.from,replyIds:s.inbox.filter(m=>m.from===direct.from).map(m=>m.id)},brainReason||"会話AIが一時停止中",actors);return}
 if(!direct&&(!mayThink||system.currentTick<(due.get(id)||0))){routine(id,e,s,actors);return}
 if(s.action&&!direct){if(s.action.phase!=="waiting")return}
 if(s.action?.kind==="reply"&&s.action.target?.startsWith("player:"))return;
 if(direct&&s.action){if(s.action.phase==="acting"&&!s.action.routine)return;stopMotion(e);trips.delete(id);endAction(s,false,"旅人の会話を優先",time());store(s)}
 const req={id:SESSION+"-"+id+"-"+(++seq),revision:s.revision,expires:Date.now()+26000,submitted:false,polling:false,polled:0};
 const snap=makeSnapshot(PROFILE_BY_ID[id],s,v);
 if(direct){req.replyToId=direct.id;req.replyTarget=direct.from;req.replyIds=s.inbox.filter(m=>m.from===direct.from).map(m=>m.id);snap.world.replyTarget=direct.from;snap.resident.messages=s.inbox.filter(m=>req.replyIds.includes(m.id));snap.resident.memory=snap.resident.memory.filter(m=>!(m.from?.startsWith("player:")&&m.from!==direct.from)&&!(m.to?.startsWith("player:")&&m.to!==direct.from));}
 pending.set(id,req);due.set(id,system.currentTick+100);nextThought.set(id,system.currentTick+20*90);
 brain.submit(req.id,snap).then(r=>{
   if(pending.get(id)!==req)return;
   if(["accepted","working","ready"].includes(r?.status)){req.submitted=true;return}
   throw Error("会話AIが要求を受理できない")
 }).catch(err=>system.run(()=>{if(pending.get(id)!==req)return;pending.delete(id);brainUnavailable(err);replyFailed(s,req,brainReason,actorMap())}))
}
function brainUnavailable(err,seconds=30){brainBackoff=Math.max(brainBackoff,Date.now()+seconds*1000);brainReason="会話AIに接続できません";if(Date.now()-lastBrainError>30000){lastBrainError=Date.now();log("AI unavailable: "+clean(String(err),100))}}
function pollDecisions(actors){
 for(const [id,req] of pending){const now=Date.now(),s=state(id);if(now>req.expires){pending.delete(id);due.set(id,system.currentTick+100);if(s)replyFailed(s,req,"会話AIの応答がタイムアウトしました",actors);continue}
  if(!req.submitted||req.polling||now-req.polled<350)continue;req.polling=true;req.polled=now;
  brain.poll(req.id).then(r=>{req.polling=false;if(pending.get(id)!==req)return;
   if(r.status==="working"||r.status==="accepted")return;pending.delete(id);
   system.run(()=>{const live=actorMap(),e=live.get(id),s=state(id);if(!e||!s)return;
    if(r.status!=="ready"){due.set(id,system.currentTick+100);const quota=r.code==="credit_balance_exhausted"||r.code==="insufficient_quota";const budget=r.code==="budget_exhausted";if(r.code==="background_budget_exhausted"){nextThought.set(id,system.currentTick+20*300);return}const reason=quota?"会話AIのAPI残高不足":budget?"会話AIの利用上限に到達":"会話AIが応答できません";
     if(quota||budget){brainUnavailable(reason,600);brainReason=reason}
     log(id+" AI failed: "+clean(r.code||r.error,100));replyFailed(s,req,reason,live);return}
    const result=beginDecision(s,req,r.decision,viewFor(id,e,live),time());
    if(!result.ok){due.set(id,system.currentTick+40);log(id+" rejected AI plan: "+result.error);replyFailed(s,req,"会話相手が離れたか、AIの判断が無効でした",live);return}
    trips.delete(id);if(!store(s))return;log(id+" "+result.action.kind);
   })
  }).catch(err=>{req.polling=false;brainUnavailable(err)})
 }
}
function bedCheck(e,id){const a=anchors[id];return {bedPresent:typeAt(dim(),a.bedBlock)===NS+"bed"&&typeAt(dim(),a.bedFootBlock)===NS+"bed_foot",onBed:horizontal(e.location,a.bed)<.4&&Math.abs(e.location.y-a.bed.y)<.72}}
function attemptWake(e,s,why){
 stopMotion(e);
 if(!property(e,NS+"lying",false)){quarantined.add(s.id);log(s.id+" could not clear lying property; stopped");return false}
 posePending.set(s.id,{kind:"wake",at:system.currentTick+3,why});
 if(s.action?.kind==="sleep"){setPhase(s,"waking_pending",time());store(s)}
 return false;
}
function reconcile(e,s){
 const actual=posePending.get(s.id);
 const a=anchors[s.id],d=dim();
 if(actual){
  if(system.currentTick<actual.at)return false;
  posePending.delete(s.id);
  if(actual.kind==="enter"){
   const {bedPresent,onBed}=bedCheck(e,s.id);
   if(bedPresent&&onBed&&isNight(world.getTimeOfDay())&&propertyMatches(e,NS+"lying",true)){
    if(!sleepFinish(s,time(),true)||!store(s))property(e,NS+"lying",false);
    return false;
   }
   return attemptWake(e,s,"寝床・姿勢の遅延検証に失敗");
  }
  if(!propertyMatches(e,NS+"lying",false)){quarantined.add(s.id);log(s.id+" wake pose not verified; stopped");return false}
  if(distance(e.location,a.bed)<.85&&clearAt(d,a.home)&&distance(e.location,a.home)<3){try{e.teleport(a.home)}catch(err){log(s.id+" wake position correction failed: "+err)}}
  wake(s,time(),actual.why);store(s);trips.delete(s.id);markDue(s.id);return false;
 }
 if(["sleeping_pending","waking_pending"].includes(s.action?.phase))return attemptWake(e,s,"再読込後の未確定姿勢を解除");
 let lying;try{lying=e.getProperty(NS+"lying")===true}catch(err){quarantined.add(s.id);log(s.id+" cannot read pose: "+err);return false}
 const {bedPresent,onBed}=bedCheck(e,s.id),sleeping=s.action?.phase==="sleeping";
 const check=sleepInvariant({recordedSleeping:sleeping,night:isNight(world.getTimeOfDay()),bedPresent,onBed,lying});
 if(check==="restore_pose"){if(!property(e,NS+"lying",true))return attemptWake(e,s,"寝姿勢の復元に失敗");return false}
 if(check==="clear_pose"||check==="wake")return attemptWake(e,s,"時刻・寝床・身体状態を照合して起床");
 return check==="awake";
}
function trySleep(e,s){
 const a=anchors[s.id],d=dim();if(!isNight(world.getTimeOfDay())||typeAt(d,a.bedBlock)!==NS+"bed"||typeAt(d,a.bedFootBlock)!==NS+"bed_foot"||distance(e.location,a.home)>.90||distance(a.home,a.bed)>2.8){fail(s,e,"夜・寝床・到達の条件を満たしていない");return}
 try{e.teleport(a.bed,{rotation:{x:0,y:a.bedYaw??0}})}catch(err){fail(s,e,"ベッド移動失敗 "+err);return}
 stopMotion(e);trips.delete(s.id);
 if(!property(e,NS+"lying",true)){fail(s,e,"就寝姿勢変更失敗");return}
 setPhase(s,"sleeping_pending",time());if(!store(s)){property(e,NS+"lying",false);return}
 posePending.set(s.id,{kind:"enter",at:system.currentTick+3});
}
function destination(s,actors){const a=s.action,anchor=anchors[s.id];switch(a.kind){
 case "work":return anchor.work;case "eat":case "sleep":return anchor.home;
 case "move":case "inspect":return a.target==="home"?anchor.home:a.target==="work"?anchor.work:a.target==="meeting"?anchor.meeting:LAYOUT.sites[a.target];
 case "approach_talk":case "reply":case "offer_letter":return actors.get(a.target)?.location;default:return null}}
function deliver(e,s,target,actors){
 const a=s.action;if(!a||!target||distance(e.location,target.location)>3.5||!canSee(dim(),e.location,target.location)){fail(s,e,"会話相手が不在または話せる位置ではない");return}
 // Record pre-send stage; a restart at this stage must stop rather than replay uncertain delivery.
 faceToward(e,target.location);setPhase(s,"acting",time());if(!store(s))return;
 try{
  if(a.kind==="offer_letter"){
   const result=applyLetter({operation:"offer",player:a.target,npc:s.id,revision:optionsFor(a.target,s.id,time()).revision},time());
   if(!result.ok){fail(s,e,result.error);return}
   say(e,a.text+"（話しかけると手紙の依頼を確認できます）",target);
  }else if(a.target.startsWith("player:"))say(e,a.text,target);
  else {const other=state(a.target);if(!other)throw Error("相手の状態が未確認");
   const seen=receiveMessage(other,{id:a.id,from:s.id,fromName:PROFILE_BY_ID[s.id].name,text:a.text},time());
   if(seen&&!store(other))throw Error("相手の記憶の保存に失敗");
   markDue(a.target);say(e,a.text,null)
  }
  if(finishConversation(s,a.target,time(),true)){trips.delete(s.id);store(s);due.set(s.id,system.currentTick+80)}
 }catch(err){fail(s,e,"会話の配達が確認できなかった: "+err)}
}
function act(e,s,actors){
 const a=s.action;if(!a||["sleeping","sleeping_pending","waking_pending"].includes(a.phase))return;const id=s.id;
 if(a.phase==="waiting"){if(time()-a.phaseAt>=100)complete(s,e,"待機を終えた");return}
 if(time()-a.startedAt>4200){fail(s,e,"移動または作業が時間内に完了しなかった");return}
 if(a.phase==="acting"){
   // This phase is persisted before externally observable speech; if it survived an interruption, do not replay.
   if(["reply","approach_talk","offer_letter"].includes(a.kind)){fail(s,e,"会話の配達結果が未確認のため再送しない");return}
   if(a.kind==="work"&&time()-a.phaseAt>=100){const valid=distance(e.location,anchors[id].work)<1.8&&clearAt(dim(),anchors[id].work);if(finishWork(s,PROFILE_BY_ID[id],time(),valid)){store(s);markDue(id)}else fail(s,e,"材料または現場の確認失敗");return}
   if(a.kind==="eat"&&time()-a.phaseAt>=40){if(finishEating(s,time(),distance(e.location,anchors[id].home)<1.8)){store(s);markDue(id)}else fail(s,e,"食事の確認失敗");return}
   return;
 }
 const dest=destination(s,actors);if(!dest){fail(s,e,"目的地が現在利用できない");return}
 const talk=["approach_talk","reply","offer_letter"].includes(a.kind),d=distance(e.location,dest),threshold=talk?3.2:0.65;
 if(d<=threshold&&(!talk||canSee(dim(),e.location,dest))){
  stopMotion(e);trips.delete(id);
  if(talk){deliver(e,s,actors.get(a.target),actors);return}
  if(a.kind==="sleep"){trySleep(e,s);return}
  if(a.kind==="work"||a.kind==="eat"){setPhase(s,"acting",time());store(s);return}
  if(a.kind==="inspect"){if(!s.knownSites.includes(a.target))s.knownSites.push(a.target);complete(s,e,"現地 "+a.target+" に到達し、周囲を確認した",{site:a.target});return}
  complete(s,e,"目的地 "+a.target+" に到着",{site:a.target});return
 }
 let trip=trips.get(id);
 if(!trip||distance(trip.dest,dest)>2||trip.action!==a.id){
  const route=planWalk(dim(),e.location,dest,{talk});
  if(!route?.length){fail(s,e,"安全な経路が見つからない");return}
  trip={action:a.id,route,dest:{...dest},last:Date.now(),at:{...e.location},blocked:0};trips.set(id,trip)
 }
 while(trip.route.length&&horizontal(e.location,trip.route[0])<.23&&Math.abs(e.location.y-trip.route[0].y)<.30)trip.route.shift();
 if(!trip.route.length){trips.delete(id);return}
 if(Date.now()-trip.last>2000){if(distance(e.location,trip.at)<.12)trip.blocked++;else trip.blocked=0;trip.last=Date.now();trip.at={...e.location};if(trip.blocked>=3){trips.delete(id);if((a.replans??0)>=2)fail(s,e,"経路を再探索しても立ち往生した");else {a.replans=(a.replans??0)+1;store(s)};return}}
 const move=nextMotion(e,dim(),trip.route[0]);if(!move.ok){stopMotion(e);trip.blocked++;if(trip.blocked>=8){trips.delete(id);if((a.replans??0)>=2)fail(s,e,move.reason);else {a.replans=(a.replans??0)+1;store(s)}}}
}
function acceptPlayerSpeech(player,id,msg){
 const actors=actorMap(),e=actors.get(id),s=state(id),key=playerKey(player);
 if(!e||!s||player.dimension.id!==e.dimension.id||distance(player.location,e.location)>chatRange||!canSee(dim(),e.location,player.location)){notifyPlayer(player,id,"相手の近くで話しかけてください");return}
 if(propertyMatches(e,NS+"lying",true)||s.action?.phase==="sleeping"){notifyPlayer(player,id,"眠っています");return}
 if(system.currentTick<(playerThrottle.get(key)||0)){notifyPlayer(player,id,"少し間を空けてください");return}
 if(Date.now()<brainBackoff){notifyPlayer(player,id,brainReason||"会話AIが一時停止中");return}
 playerThrottle.set(key,system.currentTick+20);focusPlayer(player,id);
 if(!receiveMessage(s,{id:SESSION+"-msg-"+(++seq),from:key,fromName:player.name,text:clean(msg,240)},time())||!store(s))return;
 // A direct player request supersedes an uncommitted autonomous plan; a pending player reply remains targeted.
 if(pending.has(id)&&!pending.get(id).replyToId)pending.delete(id);
 markDue(id);player.sendMessage("§7あなた → "+e.nameTag+"： "+clean(msg,240)+"§r");
 try{player.onScreenDisplay.setActionBar(e.nameTag+" が考えています…")}catch{}
 if(!pending.has(id)&&s.action?.kind!=="reply")faceToward(e,player.location);queueDecision(id,e,s,actors)
}
try{
 world.beforeEvents.chatSend.subscribe(ev=>{
  const p=ev.sender;if(!world.getDynamicProperty(INIT)||!p||!ev.message||ev.message.startsWith("/"))return;
  const actors=actorMap(),key=playerKey(p),near=[];
  for(const [id,e] of actors){if(!PROFILE_BY_ID[id]||e.dimension.id!==p.dimension.id||distance(e.location,p.location)>chatRange||!canSee(dim(),p.location,e.location))continue;near.push({id,name:PROFILE_BY_ID[id].name,distance:distance(e.location,p.location)})}
  const f=focus.get(key),people=[...actors].some(([id,e])=>id.startsWith("player:")&&id!==key&&e.dimension.id===p.dimension.id&&distance(e.location,p.location)<=8);
  const route=selectChatTarget(ev.message,near,f&&f.until>=system.currentTick?f.id:null,people);
  if(!route){const explicit=PROFILES.find(x=>[x.name+":",x.name+"：","@"+x.name+" ","＠"+x.name+" "].some(prefix=>ev.message.trim().startsWith(prefix)));if(explicit){ev.cancel=true;system.run(()=>notifyPlayer(p,explicit.id,"相手の近くで話しかけてください"))};return}
  ev.cancel=true;system.run(()=>acceptPlayerSpeech(p,route.id,route.text))
 });log("native chat route registered")
}catch(err){log("native chat route unavailable: "+err)}
system.runInterval(()=>{
 if(!world.getDynamicProperty(INIT))return;const actors=actorMap();
 for(const [key,p] of actors){if(!key.startsWith("player:"))continue;const f=focus.get(key);if(f&&f.until>=system.currentTick&&actors.has(f.id))continue;
  const nearby=[...actors].filter(([id,e])=>PROFILE_BY_ID[id]&&p.dimension.id===e.dimension.id&&distance(p.location,e.location)<=chatRange&&canSee(dim(),p.location,e.location)).sort((a,b)=>distance(p.location,a[1].location)-distance(p.location,b[1].location));
  if(nearby.length){try{p.onScreenDisplay.setActionBar("近くの住民："+nearby.slice(0,3).map(([id])=>PROFILE_BY_ID[id].name).join("・")+"　チャットで名前：話す内容")}catch{}}
 }for(const key of focus.keys())if(!actors.has(key)||focus.get(key).until<system.currentTick){focus.delete(key);playerThrottle.delete(key)}
},40);
function onPlayerInput(player,entity,id){const key=playerKey(player);if(openForms.has(key))return;const s=state(id);if(!s)return;openForms.add(key);
  const letter=optionsFor(key,id,time());
 async function choose(){
  if(letter.options.length){
   const labels={accept:"手紙の依頼を引き受ける",decline:"今は引き受けない",return:"預かった手紙を返す",deliver:"ナギからの手紙を届ける"};
   const menu=new ActionFormData().title(PROFILE_BY_ID[id].name).body("話すか、手紙の受け渡しを選んでください。").button("自由に会話する");for(const opt of letter.options)menu.button(labels[opt]);
   const res=await menu.show(player);if(res.canceled)return;
   if(res.selection>0){
    const operation=letter.options[res.selection-1];if(!operation)return;
    system.run(()=>{
     const e=actorMap().get(id),now=state(id);if(!e||!now||player.dimension.id!==e.dimension.id||distance(player.location,e.location)>4){player.sendMessage("相手が離れました。");return}
     const r=applyLetter({operation,player:key,npc:id,revision:letter.revision},time());if(!r.ok){player.sendMessage(r.error);return}
     record(now,"letter",labels[operation],time(),{sourceId:r.event.id,actor:key});store(now);markDue(id);player.sendMessage(labels[operation]+"：記録に残しました。");
    });return
   }
  }
  const form=new ModalFormData().title(PROFILE_BY_ID[id].name+" と話す").textField("何を伝えますか？","会話、相談、質問など",{defaultValue:""});
  const res=await form.show(player);if(res.canceled)return;const msg=clean(res.formValues?.[0],240);if(!msg)return;system.run(()=>{
  const e=actorMap().get(id),now=state(id);if(!e||!now||player.dimension.id!==e.dimension.id||distance(player.location,e.location)>4){player.sendMessage("相手が離れました。");return}
  acceptPlayerSpeech(player,id,msg)
 })} choose().catch(err=>log("conversation form failed: "+err)).finally(()=>openForms.delete(key))
}
try{world.afterEvents.playerInteractWithEntity.subscribe(ev=>{const id=residentId(ev.target);if(id)system.run(()=>onPlayerInput(ev.player,ev.target,id))})}catch(err){log("interact unavailable: "+err)}
try{world.afterEvents.entityHurt.subscribe(ev=>registerCreatureHit(ev.hurtEntity,system.currentTick))}catch(err){log("creature hurt event unavailable: "+err)}
system.runInterval(()=>{
 if(!world.getDynamicProperty(INIT))return;
 const actors=actorMap();tickCreatures(dim(),world.getAllPlayers(),system.currentTick);
 for(const [id,e] of actors){if(!PROFILE_BY_ID[id])continue;const s=state(id);if(!s)continue;try{const awake=reconcile(e,s);if(awake&&!quarantined.has(id))act(e,s,actors)}catch(err){fail(s,e,"runtime: "+err)}}
},4);
system.runInterval(()=>{
 if(!world.getDynamicProperty(INIT))return;
 const actors=actorMap();pollDecisions(actors);tickWorld();
 for(const [id,e] of actors){if(!PROFILE_BY_ID[id])continue;const s=state(id);if(!s)continue;
 try{for(const fact of worldFactsFor(e)){if(!s.history.some(h=>h.factId===fact.id))record(s,"observed",fact.text,time(),{factId:fact.id})}updateNeeds(s,time(),{working:s.action?.kind==="work"&&s.action.phase==="acting",sleeping:s.action?.phase==="sleeping",social:[...actors].some(([x,o])=>x!==id&&distance(e.location,o.location)<=4)});
 const filtered=s.inbox.filter(m=>!m.from.startsWith("player:")||actors.has(m.from)&&time()-m.tick<20*90);if(filtered.length!==s.inbox.length){s.inbox=filtered;record(s,"conversation_expired","会話の有効期限切れ",time())}
 if(store(s))queueDecision(id,e,s,actors)}catch(err){log(id+" state tick "+err)}}
},40);

