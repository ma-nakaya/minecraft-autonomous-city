// TEST ONLY: never shipped in a production pack.
import * as gt from "@minecraft/server-gametest";
let qWest,qEast,qGuideId="mitsu",qGuideSite="westInnGarden",qTracking=false;
function qaRepairStatus(){
 const a=actorMap(),out={};
 for(const id of ["oru","mitsu","nagi"]){const e=a.get(id),s=state(id);out[id]={pos:e?.location,action:s?.action,working:e?.getProperty(NS+"working"),lying:e?.getProperty(NS+"lying"),recent:s?.cognition?.recent?.slice(-3),guide:guides.get(id)}}
 log("QA_REPAIR "+JSON.stringify(out));
}
function qaBegin(id,raw){const a=actorMap(),e=a.get(id),s=state(id);if(!e||!s)throw Error("resident unavailable");
 if(s.action){endAction(s,false,"QA prior action superseded",time());trips.delete(id);routeJobs.delete(id);store(s)}
 const v=viewFor(id,e,a),req={id:SESSION+"-qa-"+(++seq),revision:s.revision,expires:Date.now()+10000};
 const result=beginDecision(s,req,raw,v,time());if(!result.ok)throw Error(result.error);store(s);due.set(id,system.currentTick+24000)
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
 if(ev.id===NS+"qa_repair_start"){
  qWest=gt.spawnSimulatedPlayer({x:-10.5,y:71,z:24.5,dimension:dim()},"V082_WEST","Survival");
  qEast=gt.spawnSimulatedPlayer({x:84.5,y:71,z:6.5,dimension:dim()},"V082_EAST","Survival");
  for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000);const s=state(p.id);if(s?.action){endAction(s,false,"QA prior action superseded",time());trips.delete(p.id);routeJobs.delete(p.id);store(s)}}
  qaRepairStatus()
 }
 if(ev.id===NS+"qa_repair_home")qaBegin("oru",{action:"sleep",reason:"帰宅の再現試験"});
 if(ev.id===NS+"qa_repair_guide"){acceptPlayerSpeech(qWest,qGuideId,"宿の庭まで案内して");log("QA_DIRECT_GUIDE "+!!guides.get(qGuideId))}
 if(ev.id===NS+"qa_repair_follow"){qTracking=true}
 if(ev.id===NS+"qa_repair_machine")qaBegin("mitsu",{action:"inspect",target:"civicCargo",reason:"既設設備の作業姿勢を実地で確認"});
 if(ev.id===NS+"qa_repair_status")qaRepairStatus();
 if(ev.id===NS+"qa_repair_leave"){qTracking=false;qWest?.disconnect();qEast?.disconnect()}
}catch(err){log("QA_REPAIR_ERROR "+err)}})});
system.runInterval(()=>{if(!qTracking||!qWest)return;const e=actorMap().get(qGuideId);if(!e||!guides.get(qGuideId))return;try{if(distance(qWest.location,e.location)>3)qWest.teleport({x:e.location.x+.7,y:e.location.y,z:e.location.z});}catch{}},10);
