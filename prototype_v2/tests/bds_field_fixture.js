// TEST ONLY; appended to scratch pack.
import * as gt from "@minecraft/server-gametest";
import {NODES,BENCH,RELIC,LAMP} from "./forage_rules.js";
let qWest,qEast,oldMachine,blockMachine=false;
function qaFieldStatus(){
 const inv=qWest?.getComponent("minecraft:inventory")?.container,counts={};
 if(inv)for(let i=0;i<inv.size;i++){const s=inv.getItem(i);if(s)counts[s.typeId]=(counts[s.typeId]??0)+s.amount}
 log("QA_FIELD "+JSON.stringify({clock:clockStatus(),field:fieldStatus(),counts,found:qWest?.getDynamicProperty(NS+"field_relic_found")??false,otherFound:qEast?.getDynamicProperty(NS+"field_relic_found")??false,machines:machineHealthStatus()}))
}
function qaTouch(x,p=qWest){
 const d=p.dimension;
 const cells=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:x.pos.x+dx+.5,y:x.pos.y,z:x.pos.z+dz+.5}));
 const c=cells.find(c=>clearAt(d,c));if(!c)throw Error("no adjacent space "+x.id);
 p.teleport(c);p.lookAtBlock(x.pos);
 const r=p.interact();log("QA_INTERACT "+x.id+" "+r);
 if(!r){let hit=p.breakBlock(x.pos);log("QA_HIT "+x.id+" "+hit)}
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
 if(ev.id===NS+"qa_field_start"){
  qWest=gt.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},"V090_WEST","Survival");
  qEast=gt.spawnSimulatedPlayer({x:92.5,y:71,z:0.5,dimension:dim()},"V090_EAST","Survival");
  for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000);const s=state(p.id);if(s?.action){endAction(s,false,"QA superseded",time());trips.delete(p.id);routeJobs.delete(p.id);store(s)}}
  world.setDynamicProperty("lanternmap:dayclock.v1",undefined);world.gameRules.doDayLightCycle=true;world.setAbsoluteTime(3000);
 }
 if(ev.id===NS+"qa_field_status")qaFieldStatus();
 if(ev.id===NS+"qa_field_touch"){const x=[...NODES,BENCH,RELIC].find(x=>x.id===ev.message);if(x)qaTouch(x)}
 if(ev.id===NS+"qa_field_lamp"){
  const inv=qWest.getComponent("minecraft:inventory").container;
  inv.setItem(qWest.selectedSlotIndex,new ItemStack(LAMP,1))
 }
 if(ev.id===NS+"qa_field_probe"){for(const x of [...NODES,BENCH,RELIC]){let cells=[];for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++){let pos={x:x.pos.x+dx,y:71,z:x.pos.z+dz};if(typeAt(dim(),pos)==="minecraft:air"&&["lanternmap:ground","lanternmap:path","lanternmap:stone","lanternmap:moss"].includes(typeAt(dim(),{...pos,y:70}))&&typeAt(dim(),{...pos,y:72})==="minecraft:air")cells.push([pos.x,pos.z])}log("QA_PROBE "+x.id+" "+JSON.stringify(cells))}}
 if(ev.id===NS+"qa_field_corrupt"){oldMachine=world.getDynamicProperty(NS+"machine.cargo");world.setDynamicProperty(NS+"machine.cargo","corrupt-test")}
 if(ev.id===NS+"qa_field_restore")world.setDynamicProperty(NS+"machine.cargo",oldMachine);
 if(ev.id===NS+"qa_field_machine_start"){
  qWest.teleport({x:3.5,y:71,z:-19.5});qEast.teleport({x:12.5,y:72,z:-21});blockMachine=true;
  log("QA_MACHINE_START "+handleMachineChat(qWest,"装置:作動"))
 }
 if(ev.id===NS+"qa_field_machine_resume"){
  blockMachine=false;qEast.teleport({x:2.5,y:71,z:-16.5});
  log("QA_MACHINE_RESUME "+handleMachineChat(qWest,"装置:作動"))
 }
 if(ev.id===NS+"qa_field_regrow"){
  // Scratch-only: set already-reserved cooldown due now.
  const k=NS+"forage.v1.west_wood",s=JSON.parse(world.getDynamicProperty(k));s.due=0;world.setDynamicProperty(k,JSON.stringify(s));qWest.teleport({x:0.5,y:71,z:13.5})
 }
 if(ev.id===NS+"qa_field_leave"){qWest?.disconnect();qEast?.disconnect();qWest=null;qEast=null}
 }catch(err){log("QA_FIELD_ERROR "+err)}})});

system.runInterval(()=>{if(blockMachine&&qEast)try{qEast.teleport({x:12.5,y:72,z:-21});}catch{}},2);
