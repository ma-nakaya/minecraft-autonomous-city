// TEST ONLY: append to main.js in an isolated BDS pack; never ship or enable in production.

import * as gt from "@minecraft/server-gametest";
import {ECO_KEY,readEcology} from "./ecology.js";
let qaP;
function qaState(){
 const a=actorMap(),m=state("mitsu"),y=state("yuno");
 const safe=id=>{const v=a.get(id),st=state(id);return {pos:v?.location,action:st?.action?{kind:st.action.kind,target:st.action.target,phase:st.action.phase}:null,episodes:st?.cognition?.recent?.slice(-4),sites:st?.cognition?.places?.filter(x=>x.key.startsWith("civic")||x.key==="home")}};
 const readMachine=id=>JSON.parse(world.getDynamicProperty(NS+"machine."+id)??"null");
 const eco=readEcology(world);
 log("QA_LIVING "+JSON.stringify({mitsu:safe("mitsu"),yuno:safe("yuno"),cargo:readMachine("cargo"),pump:readMachine("pump"),life:Object.fromEntries(Object.entries(eco.slots).filter(([id,v])=>v.life).map(([id,v])=>[id,v.life])),drain:drainStatus(world)}));
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
 if(ev.id===NS+"qa_living_start"){
  qaP=gt.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},"V080_OBSERVER","Survival");
  for(const x of PROFILES){due.set(x.id,system.currentTick+12000);nextThought.set(x.id,system.currentTick+12000)}
  qaState();
 }
 if(ev.id===NS+"qa_living_east"){qaP?.teleport({x:78.5,y:71,z:0.5});log("QA_EAST_OBSERVER")}
 if(ev.id===NS+"qa_living_west"){qaP?.teleport({x:0.5,y:71,z:13.5});log("QA_WEST_OBSERVER")}
 if(ev.id===NS+"qa_living_status")qaState();
 if(ev.id===NS+"qa_living_job"){
  const [id,site]=ev.message.trim().split(" "),actors=actorMap(),e=actors.get(id),s=state(id);if(!e||!s)throw Error("unloaded npc");
  if(s.action){endAction(s,false,"QA prior routine superseded",time());trips.delete(id);routeJobs.delete(id)}
  const view=viewFor(id,e,actors),job=view.siteDetails[site];
  log("QA_JOB_OFFER "+JSON.stringify({id,site,offered:!!job,pos:e.location,dest:view.sites[site]}));
  const req={id:SESSION+"-qa-"+(++seq),revision:s.revision,expires:Date.now()+10000};
  const res=beginDecision(s,req,{action:site==="home"?"move":"inspect",target:site,reason:"fixture chose offered civic role"},view,time());
  if(!res.ok)throw Error(res.error);store(s);due.set(id,system.currentTick+12000);
 }
 if(ev.id===NS+"qa_living_leave"){qaP?.disconnect()}
}catch(e){log("QA_ERROR "+e)}})});
