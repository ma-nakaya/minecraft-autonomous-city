// isolated BDS fixture; never shipped
import * as gt from "@minecraft/server-gametest";
import {ZONES,reserveShop,physical,fresh,reserve,commit} from "./economy_rules.js";
import {performShop} from "./economy.js";
import {SHOP_OPS,planShop} from "./shop_rules.js";
let q23a,q23b;const q23z=ZONES[0],q23k=NS+"economy.v1.west";
const q23inv=p=>p.getComponent("minecraft:inventory").container;
function q23state(){
 const info=p=>{const v=q23inv(p),items={};for(let i=0;i<v.size;i++){const t=v.getItem(i);if(t)items[t.typeId]=(items[t.typeId]??0)+t.amount}return {money:shopBalance(p),items}};
 log("QA23_STATE "+JSON.stringify({a:info(q23a),b:info(q23b),s:JSON.parse(world.getDynamicProperty(q23k)),physical:physical(q23z,JSON.parse(world.getDynamicProperty(q23k)).stock).map(c=>typeAt(dim(),c.pos))}))
}
function q23near(p){p.teleport({x:-9.5,y:71,z:5.5});p.lookAtBlock(q23z.meal)}
function q23job(jobId,id){const j=ECONOMY_JOBS[jobId],e=actorMap().get(j.resident),s=state(j.resident);if(!e||!s)throw Error("actor missing");e.teleport(j.pos);const result=performEconomy(jobId,e,id,time(),s);log("QA23_JOB "+JSON.stringify({jobId,result}));e.teleport({x:0.5,y:71,z:13.5})}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+"qa_shop"||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,arg,b]=ev.message.split(" "),p=arg==="b"?q23b:q23a;
 if(op==="start"||op==="restart"){
  q23a=gt.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},"V023A","Survival");q23b=gt.spawnSimulatedPlayer({x:4.5,y:71,z:13.5,dimension:dim()},"V023B","Survival");world.setTimeOfDay(3000);
  for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000);const s=state(p.id);if(s?.action){endAction(s,false,"QA",time());trips.delete(p.id);routeJobs.delete(p.id);store(s)}}
  if(op==="start"){
   let s=fresh();for(const [op,worker,id] of [["install","system","i"],["harvest","nagi","h"],["deliver","nagi","d"],["cook","nagi","c"],["collect","oru","m"]])s=commit(reserve(s,q23z,op,worker,id,time()),q23z);
   // seed controlled fixture from valid ledger, actual subsequent operations use production handlers
   for(const c of physical(q23z,s.stock))dim().getBlock(c.pos).setType(c.type);world.setDynamicProperty(q23k,JSON.stringify(s));
   for(const p of [q23a,q23b]){q23inv(p).setItem(5,new ItemStack(SHOP_OPS.sellWood.type,4));q23inv(p).setItem(6,new ItemStack(SHOP_OPS.sellShell.type,1))}
  }
 }
 if(op==="near")q23near(p);
 if(op==="away")p.teleport({x:4.5,y:71,z:13.5});
 if(op==="state")q23state();
 if(op==="trade")log("QA23_TRADE "+JSON.stringify({who:arg,op:b,result:performShop(p,b)}));
 if(op==="job")q23job(arg,b);
 if(op==="interrupt"){
  const s=JSON.parse(world.getDynamicProperty(q23k)),inv=q23inv(p);inv.setItem(5,new ItemStack(SHOP_OPS.sellWood.type,4));
  const plan=planShop(Array.from({length:inv.size},(_,i)=>{const t=inv.getItem(i);return t?{type:t.typeId,amount:t.amount}:null}),"sellWood",p.name.normalize("NFC").toLowerCase());
  const r=reserveShop(s,q23z,"sellWood","interrupted",time(),plan);if(!r)throw Error("reserve failed");
  world.setDynamicProperty(q23k,JSON.stringify(r));inv.setItem(plan.slot,undefined);log("QA23_INTERRUPTED");
 }
 if(op==="leave"){q23a?.disconnect();q23b?.disconnect();q23a=null;q23b=null}
}catch(e){log("QA23_ERROR "+e+" "+e.stack)}})});
system.runInterval(()=>{if(q23a)for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000)}},10);
