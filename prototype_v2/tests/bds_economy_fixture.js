// TEST ONLY; append to scratch main.js (never deploy).
import {bodyClear} from "./navigation.js";
import * as gt from "@minecraft/server-gametest";
let qWest,qEast;
function qaEconomyStatus(){
 const actors=actorMap(),out={};for(const id of ["nagi","mitsu","oru","yuno"]){const e=actors.get(id),s=state(id);out[id]={pos:e?.location,action:s?.action,stock:s?.stock,served:s?.economyMealsServed??0,carrying:e?.getProperty(NS+"carrying"),working:e?.getProperty(NS+"working")}}
 log("QA_ECONOMY "+JSON.stringify({economy:economyStatus(),development:developmentStatus(),actors:out}))
}
function qaEconomyBegin(jobId){
 const job=ECONOMY_JOBS[jobId],id=job.resident,actors=actorMap(),e=actors.get(id),s=state(id);if(!e||!s)throw Error("resident unavailable");
 if(s.action){endAction(s,false,"QA prior action superseded",time());trips.delete(id);routeJobs.delete(id);store(s)}
 if(job.op==="collect"){s.stock.meal=0;store(s)}
 const v=viewFor(id,e,actors),p=economySite(id,jobId,s);if(!p)throw Error("economy site unavailable "+jobId+" "+JSON.stringify(economyStatus()));
 v.sites[jobId]=p;v.siteDetails[jobId]={purpose:"inspect",label:job.label,roles:[id],civicDuty:true};
 const req={id:SESSION+"-qa-"+(++seq),revision:s.revision,expires:Date.now()+10000};
 const result=beginDecision(s,req,{action:"inspect",target:jobId,reason:"QA economic action",text:""},v,time());if(!result.ok)throw Error(result.error);store(s);log("QA_ECONOMY_BEGIN "+jobId)
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
 if(ev.id===NS+"qa_economy_start"){
  qWest=gt.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},"V010WEST","Survival");
  qEast=gt.spawnSimulatedPlayer({x:86.5,y:71,z:7.5,dimension:dim()},"V010EAST","Survival");
  world.setTimeOfDay(3000);
  for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000);const s=state(p.id);if(s?.action){endAction(s,false,"QA prior action superseded",time());trips.delete(p.id);routeJobs.delete(p.id);store(s)}}
 }
 if(ev.id===NS+"qa_economy_job")qaEconomyBegin(ev.message);
 if(ev.id===NS+"qa_economy_status")qaEconomyStatus();
 if(ev.id===NS+"qa_economy_leave"){qWest?.disconnect();qEast?.disconnect();qWest=null;qEast=null}
 if(ev.id===NS+"qa_economy_probe")for(const [k,j] of Object.entries(ECONOMY_JOBS))log("QA_SITE "+k+" "+JSON.stringify({pos:j.pos,clear:bodyClear(dim(),j.pos),floor:typeAt(dim(),{...j.pos,y:70})}))
}catch(e){log("QA_ECONOMY_ERROR "+e)}})});
system.runInterval(()=>{if(qWest)for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000)}},10);
