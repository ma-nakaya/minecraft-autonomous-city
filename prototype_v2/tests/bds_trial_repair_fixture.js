// Isolated BDS fixture: seed only a solved clue and owned summon, exercise the actual gate, damage and item route.
import * as gt from "@minecraft/server-gametest";
import {MARKS as TRM,personal as trialPersonal,savePersonal as trialSavePersonal,readTrial as trialRead,loadedGuardian as trialGuardian,activeCompanion as trialCompanion} from "./trial_rules.js";
import {captureSummon as qaCaptureLedger,readSummonLedger as qaReadSummon} from "./summon_ledger.js";
import {trialTap as qaTap,trialCombatMetrics as qaMetrics} from "./trial.js";
let qT1,qT2;
function qaHp(e){return e?.getComponent("minecraft:health")?.currentValue}
function qaState(){
 const l=trialRead(world),g=trialGuardian(dim(),l),c=trialCompanion(world,qT1,45,false)?.entity;
 log("QA27_STATE "+JSON.stringify({fixture:trialStatus(),trial:l,guardian:g&&{pos:g.location,hp:qaHp(g)},a:{pos:qT1.location,hp:qaHp(qT1),summons:qaReadSummon(world,qT1)},b:{pos:qT2.location,hp:qaHp(qT2)},comp:c&&{pos:c.location,hp:qaHp(c)},metrics:qaMetrics()}))
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+"qa27")return;system.run(()=>{try{
 const cmd=ev.message;
 if(cmd==="start"){
  qT1=gt.spawnSimulatedPlayer({x:10.5,y:71,z:19.5,dimension:dim()},"QA27W","Survival");
  qT2=gt.spawnSimulatedPlayer({x:19.5,y:71,z:19.5,dimension:dim()},"QA27E","Survival");
  const c=qaCaptureLedger(world,qT1,{species:"mete",kind:"craft",wildId:"qa27:starter",evidenceId:"bind:qa27:starter"});
  if(!c.ok)throw Error("capture setup "+JSON.stringify(c));
  if(!trialSavePersonal(qT1,{v:1,clue:true,steps:["root","light","wind"]}))throw Error("personal setup");
  qT1.getComponent("minecraft:inventory").container.setItem(qT1.selectedSlotIndex,new ItemStack(NS+"binding_whistle",1));
 }
 if(cmd==="prepare"){for(const m of TRM){const b=dim().getBlock(m);if(!b||!["minecraft:air",m.type].includes(b.typeId))throw Error("fixture block conflict "+m.id);if(b.typeId!==m.type)b.setType(m.type)}world.setDynamicProperty("lanternmap:trial.fixtures.v1",JSON.stringify({v:1,cursor:5,pending:false}));log("QA27_PREPARED")}
 if(cmd==="whistle"){qT1.getComponent("minecraft:inventory").container.setItem(qT1.selectedSlotIndex,new ItemStack(NS+"binding_whistle",1));log("QA27_USE "+qT1.useItemInSlot(qT1.selectedSlotIndex))}
 if(cmd==="adapter"){log("QA27_ADAPTER "+directCombatItem(qT1,NS+"binding_whistle"))}
 if(cmd==="gate"){qT1.teleport({x:14.5,y:71,z:24.5});let m=TRM.find(x=>x.id==="gate");qT1.lookAtBlock(m);log("QA27_GATE "+qaTap(qT1,dim().getBlock(m)))}
 if(cmd==="west"){qT1.teleport({x:15.5,y:71,z:25.5});qT2.teleport({x:19.5,y:71,z:19.5})}
 if(cmd==="hit"){
   const g=trialGuardian(dim(),trialRead(world));const o=g.location;
   const pos=[[3.5,0],[-3.5,0],[0,3.5],[0,-3.5]].map(([x,z])=>({x:o.x+x,y:71,z:o.z+z})).find(q=>q.x>=5.5&&q.x<=23.5&&q.z>=17.8&&q.z<=26&&clearAt(dim(),q)&&canSee(dim(),q,o));
   if(!pos)throw Error("no 3.5m approach");qT1.teleport(pos);qT1.getComponent("minecraft:inventory").container.setItem(qT1.selectedSlotIndex,new ItemStack(NS+"guard_staff",1));log("QA27_HIT "+qT1.useItemInSlot(qT1.selectedSlotIndex))
 }
 if(cmd==="retreat"){qT1.teleport({x:10.5,y:71,z:19.5});}
 if(cmd==="state")qaState();
 if(cmd==="leave"){qT1?.disconnect();qT2?.disconnect();qT1=qT2=null}
}catch(e){log("QA27_ERROR "+e)}})});
