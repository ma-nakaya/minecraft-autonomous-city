// isolated BDS only
import * as gt from "@minecraft/server-gametest";
import {readSummonLedger as q25ledger} from "./summon_ledger.js";
let q25a,q25b;
function q25state(){const v=scenicStatus();log("QA25_STATE "+JSON.stringify({...v,all:["lanternmap:cloud_swift","lanternmap:sailfin"].flatMap(type=>dim().getEntities({type}).map(e=>({id:e.id,type,tags:e.getTags(),pos:e.location,hp:e.getComponent("minecraft:health").currentValue}))),battle:battleDisplayStatus(),money:q25a?shopBalance(q25a):null,inventory:q25a?q25ledger(world,q25a).creatures.length:null}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+"qa_scenic"||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,arg]=ev.message.split(" ");
 if(op==="start"||op==="restart"){
  q25a=gt.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},"V025A","Survival");q25b=gt.spawnSimulatedPlayer({x:63.5,y:71,z:13.5,dimension:dim()},"V025B","Survival");
  for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000);const s=state(p.id);if(s?.action){endAction(s,false,"QA",time());trips.delete(p.id);routeJobs.delete(p.id);store(s)}}
  world.setTimeOfDay(op==="start"?3000:14000);
 }
 if(op==="time")world.setTimeOfDay(Number(arg));
 if(op==="state")q25state();
 if(op==="capture"){
  const e=dim().getEntities({type:"lanternmap:cloud_swift"})[0],p=q25a,where=p.location,old=q25ledger(world,p).creatures.length;
  p.teleport({x:e.location.x+1,y:e.location.y,z:e.location.z});p.getComponent("minecraft:inventory").container.setItem(6,new ItemStack(NS+"binding_whistle",1));
  handleSummonChat(world,p,"召喚獣:捕獲");const damage=e.applyDamage(10,{cause:"entityAttack",damagingEntity:p});
  log("QA25_CAPTURE "+JSON.stringify({old,after:q25ledger(world,p).creatures.length,damage,hp:e.getComponent("minecraft:health").currentValue}));p.teleport(where)
 }
 if(op==="leave"){q25a?.disconnect();q25b?.disconnect();q25a=null;q25b=null}
}catch(e){log("QA25_ERROR "+e+" "+e.stack)}})});
system.runInterval(()=>{if(q25a)for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000)}},10);
