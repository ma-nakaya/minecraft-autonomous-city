import {world,system} from "@minecraft/server";
import {ModalFormData,ActionFormData} from "@minecraft/server-ui";
import {LAYOUT} from "./layout.js";
import {PROFILES,PROFILE_BY_ID} from "./profiles.js";
import {createState,loadState,record,updateNeeds,receiveMessage,makeSnapshot,beginDecision,setPhase,endAction,finishWork,finishEating,finishConversation,sleepInvariant,sleepFinish,wake,isNight,distance,clean} from "./engine.js";
import {horizontal,planRoute,typeAt,clearAt,clearLine,nextMotion,stopMotion} from "./navigation.js";
import {brain} from "./brain_client.js";
import {canOffer,optionsFor,applyLetter} from "./letter.js";
import {layoutWithBridge,tickWorld,worldFactsFor,giveStarterToPresent} from "./gameplay.js";
const NS="lanternmap:",RESIDENT=NS+"resident",CREATURE=NS+"kokuashi",INIT=NS+"initialized_v2";
const TAG=NS+"npc.",DIM="overworld",SESSION=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);
const anchors=Object.fromEntries(LAYOUT.residents.map(v=>[v.id,v]));
const states=new Map(),quarantined=new Set(),pending=new Map(),trips=new Map(),due=new Map(),openForms=new Set();
let seq=0,brainBackoff=0,lastBrainError=0,initInProgress=false;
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
function say(e,line,target){if(target&&target.typeId==="minecraft:player"){target.sendMessage(e.nameTag+"： "+line);return}
 for(const p of world.getAllPlayers()){if(p.dimension.id===e.dimension.id&&distance(p.location,e.location)<=12)p.sendMessage(e.nameTag+"： "+line)}}
function viewFor(id,e,actors){const a=anchors[id],sites={home:a.home,work:a.work,meeting:a.meeting,...LAYOUT.sites};const visible=[];
 for(const [tid,x] of actors){if(tid===id)continue;try{if(distance(e.location,x.location)>24||!clearLine(dim(),e.location,x.location))continue;visible.push({id:tid,name:PROFILE_BY_ID[tid]?.name||x.name,type:PROFILE_BY_ID[tid]?"resident":"player",position:{x:Math.round(x.location.x*10)/10,y:Math.round(x.location.y*10)/10,z:Math.round(x.location.z*10)/10},near:distance(e.location,x.location)<=3})}catch{}}
 return {time:time(),canOfferLetter:id==="nagi"&&canOffer(time()),wallTime:Date.now(),tod:world.getTimeOfDay(),location:{x:Math.round(e.location.x*10)/10,y:Math.round(e.location.y*10)/10,z:Math.round(e.location.z*10)/10},actors:visible,sites,homeSite:"home",workSite:"work"}
}
function fail(s,e,detail){stopMotion(e);trips.delete(s.id);endAction(s,false,detail,time());store(s);due.set(s.id,system.currentTick+40);log(s.id+" action failed: "+detail)}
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
 if(ev.id===NS+"status"&&isServerEvent(ev)){for(const p of PROFILES){const s=state(p.id), e=actorMap().get(p.id); log(JSON.stringify({id:p.id,pos:e?.location,lying:e?.getProperty(NS+"lying"),quarantined:quarantined.has(p.id),action:s?.action,revision:s?.revision,needs:s?.needs,history:s?.history.slice(-3),pending:pending.has(p.id)}))}}
});
function queueDecision(id,e,s,actors){
 if(quarantined.has(id)||pending.has(id)||Date.now()<brainBackoff||system.currentTick<(due.get(id)||0))return;
 // Think while a traveler can observe the resident, or while the resident has an actual message.
 const v=viewFor(id,e,actors);
 // Loaded NPCs may think even when no traveler observes them; inactive/unloaded entities are not simulated.
 if(s.action&&s.action.phase!=="waiting"&&!s.inbox.length)return;
 if(["sleeping","sleeping_pending","waking_pending"].includes(s.action?.phase))return;
 const req={id:SESSION+"-"+id+"-"+(++seq),revision:s.revision,expires:Date.now()+120000,submitted:false,polling:false,polled:0};
 pending.set(id,req);due.set(id,system.currentTick+100);
 brain.submit(req.id,makeSnapshot(PROFILE_BY_ID[id],s,v)).then(r=>{
   if(pending.get(id)!==req)return;
   if(r?.status==="accepted"||r?.status==="working"||r?.status==="ready"){req.submitted=true;return}
   throw Error("brain did not accept")
 }).catch(err=>{if(pending.get(id)===req)pending.delete(id);brainUnavailable(err)})
}
function brainUnavailable(err){brainBackoff=Date.now()+10000;if(Date.now()-lastBrainError>30000){lastBrainError=Date.now();log("AI unavailable; valid current action kept, no imagined results: "+err)}}
function pollDecisions(actors){
 for(const [id,req] of pending){const now=Date.now();if(now>req.expires){pending.delete(id);due.set(id,system.currentTick+200);log(id+" AI timeout");continue}
  if(!req.submitted||req.polling||now-req.polled<1000)continue;req.polling=true;req.polled=now;
  brain.poll(req.id).then(r=>{req.polling=false;if(pending.get(id)!==req)return;
   if(r.status==="working"||r.status==="accepted")return;pending.delete(id);
   if(r.status!=="ready"){due.set(id,system.currentTick+200);log(id+" AI failed: "+clean(r.error,120));return}
   system.run(()=>{const live=actorMap(),e=live.get(id),s=state(id);if(!e||!s)return;
    const result=beginDecision(s,req,r.decision,viewFor(id,e,live),time());
    if(!result.ok){due.set(id,system.currentTick+40);log(id+" rejected AI plan: "+result.error);return}
    trips.delete(id);if(!store(s))return;log(id+" "+result.action.kind+" because "+result.action.reason);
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
 const a=s.action;if(!a||!target||distance(e.location,target.location)>3||!clearLine(dim(),e.location,target.location)){fail(s,e,"会話相手が不在または話せる位置ではない");return}
 // Record pre-send stage; a restart at this stage must stop rather than replay uncertain delivery.
 setPhase(s,"acting",time());if(!store(s))return;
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
 const talk=["approach_talk","reply","offer_letter"].includes(a.kind),d=distance(e.location,dest),threshold=talk?2.8:0.85;
 if(d<=threshold&&(!talk||clearLine(dim(),e.location,dest))){
  stopMotion(e);trips.delete(id);
  if(talk){deliver(e,s,actors.get(a.target),actors);return}
  if(a.kind==="sleep"){trySleep(e,s);return}
  if(a.kind==="work"||a.kind==="eat"){setPhase(s,"acting",time());store(s);return}
  if(a.kind==="inspect"){if(!s.knownSites.includes(a.target))s.knownSites.push(a.target);complete(s,e,"現地 "+a.target+" に到達し、周囲を確認した",{site:a.target});return}
  complete(s,e,"目的地 "+a.target+" に到着",{site:a.target});return
 }
 let trip=trips.get(id);
 if(!trip||distance(trip.dest,dest)>2||trip.action!==a.id){
  const route=clearLine(dim(),e.location,dest)?[{...dest}]:planRoute(layoutWithBridge(dim()),e.location,dest);
  if(!route?.length){fail(s,e,"安全な経路が見つからない");return}
  trip={action:a.id,route,dest:{...dest},last:Date.now(),at:{...e.location},blocked:0};trips.set(id,trip)
 }
 while(trip.route.length&&horizontal(e.location,trip.route[0])<.70&&Math.abs(e.location.y-trip.route[0].y)<1)trip.route.shift();
 if(!trip.route.length){trips.delete(id);return}
 if(Date.now()-trip.last>2000){if(distance(e.location,trip.at)<.12)trip.blocked++;else trip.blocked=0;trip.last=Date.now();trip.at={...e.location};if(trip.blocked>=3){fail(s,e,"経路で立ち往生した");return}}
 const move=nextMotion(e,dim(),trip.route[0]);if(!move.ok){stopMotion(e);trip.blocked++;if(trip.blocked>=15)fail(s,e,move.reason)}
}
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
  const form=new ModalFormData().title(PROFILE_BY_ID[id].name+" と話す").textField("何を伝えますか？","会話、相談、質問など","");
  const res=await form.show(player);if(res.canceled)return;const msg=clean(res.formValues?.[0],240);if(!msg)return;system.run(()=>{
  const e=actorMap().get(id),now=state(id);if(!e||!now||player.dimension.id!==e.dimension.id||distance(player.location,e.location)>4){player.sendMessage("相手が離れました。");return}
  if(receiveMessage(now,{id:SESSION+"-msg-"+(++seq),from:key,fromName:player.name,text:msg},time())&&store(now)){markDue(id);player.sendMessage("あなた → "+e.nameTag+"： "+msg)}
 })} choose().catch(err=>log("conversation form failed: "+err)).finally(()=>openForms.delete(key))
}
try{world.afterEvents.playerInteractWithEntity.subscribe(ev=>{const id=residentId(ev.target);if(id)system.run(()=>onPlayerInput(ev.player,ev.target,id))})}catch(err){log("interact unavailable: "+err)}
function creatureTick(){
 const d=dim();for(const e of d.getEntities({type:CREATURE})){let alert=false;for(const p of world.getAllPlayers()){if(p.dimension.id!==e.dimension.id||distance(p.location,e.location)>9)continue;try{const v=p.getVelocity();if(Math.hypot(v.x,v.z)>.12){alert=true;break}}catch{}}
 try{if(e.getProperty(NS+"alert")!==alert)e.setProperty(NS+"alert",alert)}catch{}}
}
system.runInterval(()=>{
 if(!world.getDynamicProperty(INIT))return;
 const actors=actorMap();
 for(const [id,e] of actors){if(!PROFILE_BY_ID[id])continue;const s=state(id);if(!s)continue;try{const awake=reconcile(e,s);if(awake&&!quarantined.has(id))act(e,s,actors)}catch(err){fail(s,e,"runtime: "+err)}}
},4);
system.runInterval(()=>{
 if(!world.getDynamicProperty(INIT))return;
 const actors=actorMap();pollDecisions(actors);creatureTick();tickWorld();
 for(const [id,e] of actors){if(!PROFILE_BY_ID[id])continue;const s=state(id);if(!s)continue;
 try{for(const fact of worldFactsFor(e)){if(!s.history.some(h=>h.factId===fact.id))record(s,"observed",fact.text,time(),{factId:fact.id})}updateNeeds(s,time(),{working:s.action?.kind==="work"&&s.action.phase==="acting",sleeping:s.action?.phase==="sleeping",social:[...actors].some(([x,o])=>x!==id&&distance(e.location,o.location)<=4)});
 if(store(s))queueDecision(id,e,s,actors)}catch(err){log(id+" state tick "+err)}}
},40);

