// TEST ONLY. Appended to scratch main, never shipped.
import * as gt from "@minecraft/server-gametest";
import {ZONES} from "./economy_rules.js";
import {performTrade} from "./economy.js";
import {planTrade,WOOD,RATION} from "./market_rules.js";
import {reserveTrade} from "./economy_rules.js";
import {bodyClear,planWalk} from "./navigation.js";
let qWest,qEast,qaEgress=null;
function qaMarketStatus(){
 const out={};for(const id of ["nagi","mitsu","oru","yuno"]){const e=actorMap().get(id),s=state(id);out[id]={pos:e?.location,action:s?.action,stock:s?.stock,carrying:e?.getProperty(NS+"carrying"),working:e?.getProperty(NS+"working"),lying:e?.getProperty(NS+"lying"),recent:s?.history?.slice(-3)}}
 const inventory=p=>{if(!p)return {};const inv=p.getComponent("minecraft:inventory").container,c={};for(let i=0;i<inv.size;i++){const item=inv.getItem(i);if(item)c[item.typeId]=(c[item.typeId]??0)+item.amount}return c};
 log("QA_MARKET "+JSON.stringify({economy:economyStatus(),actors:out,west:inventory(qWest),east:inventory(qEast)}))
}
function qaMarketBegin(jobId){
 const job=ECONOMY_JOBS[jobId],id=job.resident,actors=actorMap(),e=actors.get(id),s=state(id);if(!e||!s)throw Error("resident unavailable");
 if(s.action){endAction(s,false,"QA prior action superseded",time());trips.delete(id);routeJobs.delete(id);store(s)}
 const v=viewFor(id,e,actors),p=economySite(id,jobId,s);if(!p)throw Error("market job unavailable "+jobId+" "+JSON.stringify(economyStatus()));
 v.sites[jobId]=p;v.siteDetails[jobId]={purpose:"inspect",label:job.label,roles:[id],civicDuty:true};
 const req={id:SESSION+"-qa-"+(++seq),revision:s.revision,expires:Date.now()+10000};
 const result=beginDecision(s,req,{action:"inspect",target:jobId,reason:"QA economic action",text:""},v,time());if(!result.ok)throw Error(result.error);store(s);log("QA_MARKET_BEGIN "+jobId)
}
function preparePlayers(){
 const z=ZONES[0];qWest.teleport({x:-9.5,y:71,z:5.5});qEast.teleport({x:-10.5,y:71,z:4.5});qWest.lookAtBlock(z.meal);qEast.lookAtBlock(z.meal);
 qWest.getComponent("minecraft:inventory").container.setItem(5,new ItemStack(WOOD,1));qEast.getComponent("minecraft:inventory").container.setItem(6,new ItemStack(WOOD,2))
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
 if(ev.id===NS+"qa_market_start"){
  qWest=gt.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},"V011WEST","Survival");
  qEast=gt.spawnSimulatedPlayer({x:86.5,y:71,z:7.5,dimension:dim()},"V011EAST","Survival");world.setTimeOfDay(3000);
  for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000);const s=state(p.id);if(s?.action){endAction(s,false,"QA prior action superseded",time());trips.delete(p.id);routeJobs.delete(p.id);store(s)}}
 }
 if(ev.id===NS+"qa_market_status")qaMarketStatus();
 if(ev.id===NS+"qa_market_job")qaMarketBegin(ev.message);
 if(ev.id===NS+"qa_market_prepare")preparePlayers();
 if(ev.id===NS+"qa_market_trade"){
  const a=performTrade(qWest,"west"),b=performTrade(qEast,"west"),c=performTrade(qEast,"west");
  log("QA_TRADE "+JSON.stringify([a,b,c]));const food=new ItemStack(RATION,1);log("QA_RATION "+JSON.stringify({type:food.typeId,food:!!food.getComponent("minecraft:food")}))
 }
 if(ev.id===NS+"qa_market_recover"){
  // Test-only interruption after debit, before reward. Production recovery must complete exactly once.
  const p=qEast,inv=p.getComponent("minecraft:inventory").container,k=NS+"economy.v1.west",s=JSON.parse(world.getDynamicProperty(k));
  const slots=Array.from({length:inv.size},(_,i)=>{const t=inv.getItem(i);return t?{type:t.typeId,amount:t.amount}:null});
  const plan=planTrade(slots,p.name.normalize("NFC").toLowerCase()),r=reserveTrade(s,ZONES[0],"qa-interrupted",time(),plan);if(!r)throw Error("reserve failed");
  if(plan.before.length!==2)throw Error("expected stacked debit");world.setDynamicProperty(k,JSON.stringify(r));const debt=plan.paid[0],item=inv.getItem(debt.slot);item.amount=debt.item.amount;inv.setItem(debt.slot,item);log("QA_DEBIT_INTERRUPTED");
 }
 if(ev.id===NS+"qa_market_recovery_prepare"){qEast.getComponent("minecraft:inventory").container.setItem(6,new ItemStack(WOOD,3));qEast.teleport({x:-10.5,y:71,z:4.5})}
 if(ev.id===NS+"qa_market_probe"){
  for(const z of ZONES)for(const key of ["crop","grain","meal","wood","parts"])log("QA_GROUND "+z.id+" "+key+" "+JSON.stringify({pos:z[key],type:typeAt(dim(),z[key]),floor:typeAt(dim(),{...z[key],y:70})}));
  for(const [k,j] of Object.entries(ECONOMY_JOBS))log("QA_SITE "+k+" "+JSON.stringify({pos:j.pos,clear:bodyClear(dim(),j.pos)}));
  for(const [id,from,to] of [["mitsu",{x:22.5,y:72,z:-15.8},{x:7.5,y:71,z:1.5}],["oru",{x:69.2,y:71,z:5.5},{x:52.5,y:71,z:27.5}]]){
   if(id==="mitsu"){const cells=[];for(let x=21;x<=23;x++)for(let z=-17;z<=-15;z++){cells.push({x,z,blocks:[70,71,72,73,74].map(y=>typeAt(dim(),{x,y,z}))})}log("QA_TERRAIN "+JSON.stringify(cells))}
   const route=planWalk(dim(),from,to,{maxNodes:1200,allow:p=>!dangerAt(p)});log("QA_ROUTE "+id+" "+JSON.stringify({start:bodyClear(dim(),from),goal:bodyClear(dim(),to),route:route?.length??0,danger:route&&routeCrossesDanger(from,route,dangerAt)}))
  }
 }
 if(ev.id===NS+"qa_market_dawn"){
  const id="nagi",s=state(id),e=actorMap().get(id);if(s.action){endAction(s,false,"QA",time());trips.delete(id);routeJobs.delete(id);store(s)}
  world.setTimeOfDay(13000);const v=viewFor(id,e,actorMap()),req={id:SESSION+"-qa-dawn",revision:s.revision,expires:Date.now()+10000};
  const result=beginDecision(s,req,{action:"sleep",reason:"QA dawn",text:""},v,time());if(!result.ok)throw Error(result.error);store(s);world.setTimeOfDay(3000);
 }
 if(ev.id===NS+"qa_market_egress"){
  const e=actorMap().get("mitsu");const from={x:22.5,y:72,z:-15.8},dest={x:7.5,y:71,z:1.5};
  e.teleport(from,{keepVelocity:false}); // diagnostic reproduction in the isolated BDS only.
  const route=planWalk(dim(),from,dest,{maxNodes:1200,allow:p=>!dangerAt(p)});log("QA_EGRESS_PLAN "+JSON.stringify({route:route?.length??0,first:route?.[0]}));
  if(route?.length)qaEgress={route,dest,blocked:0};
 }
 if(ev.id===NS+"qa_market_leave"){qWest?.disconnect();qEast?.disconnect();qWest=null;qEast=null}
}catch(e){log("QA_MARKET_ERROR "+e)}})});
system.runInterval(()=>{if(qWest)for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000)}},10);

system.runInterval(()=>{if(!qaEgress)return;const e=actorMap().get("mitsu");if(!e)return;while(qaEgress.route.length&&horizontal(e.location,qaEgress.route[0])<.12&&Math.abs(e.location.y-qaEgress.route[0].y)<.30)qaEgress.route.shift();if(distance(e.location,qaEgress.dest)<.7){stopMotion(e);log("QA_EGRESS_ARRIVED "+JSON.stringify(e.location));qaEgress=null;return}if(!qaEgress.route.length){log("QA_EGRESS_STOP "+JSON.stringify(e.location));qaEgress=null;return}const r=nextMotion(e,dim(),qaEgress.route[0]);if(!r.ok&&++qaEgress.blocked>12){log("QA_EGRESS_BLOCKED "+JSON.stringify({pos:e.location,wp:qaEgress.route[0]}));stopMotion(e);qaEgress=null}else if(r.ok)qaEgress.blocked=0},4);
