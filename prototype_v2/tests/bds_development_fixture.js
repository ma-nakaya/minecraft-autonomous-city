// TEST ONLY: isolated BDS fixture, no simulated player in production.
import * as gt from "@minecraft/server-gametest";
import {ALL_CELLS,ALL_SUPPORT,JOBS,DONE,cellsFor,expectedBuild,BOARD} from "./development_rules.js";
import {readCity} from "./development.js";
let cityQA,cityBlocker;
function cityQAStatus(){
 const a=actorMap(),s=developmentStatus(),actors=Object.fromEntries(PROFILES.map(p=>[p.id,{pos:a.get(p.id)?.location,carrying:a.get(p.id)?.getProperty(NS+"carrying"),civic:a.get(p.id)?.getProperty(NS+"civic_work"),action:state(p.id)?.action,cognition:state(p.id)?.cognition?.recent?.slice(-2)}]));
 const expected=expectedBuild(readCity())??cellsFor(s.stage??-1);
 log("QA_CITY "+JSON.stringify({s,actors,invalid:[...ALL_SUPPORT,...expected].filter(c=>typeAt(dim(),c)!==c.type).map(c=>({...c,actual:typeAt(dim(),c)}))}));
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
 if(ev.id===NS+"qa_city_start"){
  cityQA=gt.spawnSimulatedPlayer({x:.5,y:71,z:12.5,dimension:dim()},"V081_OBSERVER","Survival");
  for(const x of PROFILES){due.set(x.id,system.currentTick+24000);nextThought.set(x.id,system.currentTick+24000);const s=state(x.id);if(s?.action){endAction(s,false,"QA prior task superseded",time());trips.delete(x.id);routeJobs.delete(x.id);store(s)}}
  log("QA_CITY_STARTED")
 }
 if(ev.id===NS+"qa_city_status")cityQAStatus();
 if(ev.id===NS+"qa_city_job"){
  const j=JOBS[developmentStatus().stage],actors=actorMap(),id=j.carry?developmentStatus().events.at(-1).resident:j.alternate&&actors.get(j.resident)?.location.x>28?j.alternate:j.resident,e=actors.get(id),s=state(id);
  if(!e||!s)throw Error("actor unavailable");
  if(s.action){endAction(s,false,"QA unrelated routine superseded",time());trips.delete(id);routeJobs.delete(id);store(s)}
  const v=viewFor(id,e,actors);log("QA_CITY_OFFER "+JSON.stringify({job:j.id,visible:!!v.siteDetails[j.id],from:e.location,dest:v.sites[j.id]}));
  const req={id:SESSION+"-qa-"+(++seq),revision:s.revision,expires:Date.now()+10000};
  const result=beginDecision(s,req,{action:"inspect",target:j.id,reason:"QA chooses offered physical work order"},v,time());
  if(!result.ok)throw Error(result.error);store(s);due.set(id,system.currentTick+24000)
 }
 if(ev.id===NS+"qa_city_occupy")cityBlocker=gt.spawnSimulatedPlayer({x:3.5,y:71,z:14.5,dimension:dim()},"V081_BLOCKER","Survival");
 if(ev.id===NS+"qa_city_clear"){cityBlocker?.disconnect();cityBlocker=null}
 if(ev.id===NS+"qa_city_tap"){cityQA.teleport({x:4.5,y:71,z:18.5});system.runTimeout(()=>{try{cityQA.lookAtBlock(BOARD);log("QA_CITY_TAP "+JSON.stringify({pos:cityQA.location,visible:developmentCue(cityQA),interact:cityQA.interact()}));system.runTimeout(()=>{try{log("QA_CITY_HIT "+cityQA.breakBlock(BOARD));system.runTimeout(()=>{cityQA.stopBreakingBlock();cityQAStatus()},15)}catch(e){log("QA_CITY_ERROR "+e)}},20)}catch(err){log("QA_CITY_ERROR "+err)}},15)}
 if(ev.id===NS+"qa_city_leave"){cityBlocker?.disconnect();cityQA?.disconnect()}
}catch(err){log("QA_CITY_ERROR "+err)}})});
