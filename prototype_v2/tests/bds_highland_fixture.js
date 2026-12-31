// TEST-ONLY fixture, never incorporated into production packs.
import * as gt from "@minecraft/server-gametest";
import {readEcology,loadedWild,ecologyClear} from "./ecology.js";
import {REGION_PLAN} from "./region_plan.js";
import {HIGHLAND_NODES} from "./forage_rules.js";
import {RELAY} from "./highland_rules.js";
let qH1,qH2;
function qTouch(p,m){
 const d=p.dimension,cs=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:m.x+x+.5,y:m.y,z:m.z+z+.5}));
 let c=cs.find(q=>clearAt(d,q));if(!c)for(const y of [m.y-1,m.y+1]){c=cs.map(q=>({...q,y})).find(q=>clearAt(d,q));if(c)break}
 if(!c)throw Error("no approach "+JSON.stringify(m));
 p.teleport(c);p.lookAtBlock(m);const a=p.interact();log("QA_HIGH_TOUCH "+JSON.stringify(m)+" "+a);if(!a)log("QA_HIGH_HIT "+p.breakBlock(m))
}
function qHighState(){
 const e=readEcology(world),d=dim(),wild=loadedWild(d).filter(v=>v.slot.zone.startsWith("high"));
 const p=qH1,q=qH2,inv=p?.getComponent("minecraft:inventory")?.container;
 let items={};if(inv)for(let i=0;i<inv.size;i++){const v=inv.getItem(i);if(v)items[v.typeId]=(items[v.typeId]??0)+v.amount}
 log("QA_HIGH_STATE "+JSON.stringify({slots:Object.fromEntries(Object.entries(e.slots).filter(([id])=>["m12","m13","m14","m15","r6","r7"].includes(id))),wild:wild.map(v=>({id:v.slot.id,gen:v.gen,pos:v.e.location,clear:ecologyClear(d,v.slot,v.e.location),alert:v.e.getProperty(NS+"alert")})),forage:e.forage,field:highlandFieldStatus(),relay:relayStatus(),items,playerPos:p?.location,hp:p?.getComponent("minecraft:health")?.currentValue,discoveries:JSON.parse(p?.getDynamicProperty(NS+"region.wind_discoveries.v1")??"[]"),seen:p?.getDynamicProperty(NS+"highland.relay_seen.v1")===true,otherSeen:q?.getDynamicProperty(NS+"highland.relay_seen.v1")===true}));
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
 if(ev.id===NS+"qa_high_start"){qH1=gt.spawnSimulatedPlayer({x:167.5,y:64,z:20.5,dimension:dim()},"V013WEST","Survival");qH2=gt.spawnSimulatedPlayer({x:210.5,y:55,z:9.5,dimension:dim()},"V013EAST","Survival")}
 if(ev.id===NS+"qa_high_state")qHighState();
 if(ev.id===NS+"qa_high_move_grove")qH1.teleport({x:153.5,y:62,z:-20.5});
 if(ev.id===NS+"qa_high_move_camp")qH1.teleport({x:167.5,y:64,z:20.5});
 if(ev.id===NS+"qa_high_touch"){const node=HIGHLAND_NODES.find(x=>x.id===ev.message),m=node?.pos??(ev.message==="relay"?RELAY:REGION_PLAN.markers.find(x=>x.id===ev.message));qTouch(qH1,m)}
 if(ev.id===NS+"qa_high_other")qTouch(qH2,RELAY);
 if(ev.id===NS+"qa_high_item"){qH1.getComponent("minecraft:inventory").container.setItem(qH1.selectedSlotIndex,new ItemStack(NS+ev.message,1))}
 if(ev.id===NS+"qa_high_attack_position")qH1.teleport({x:157.5,y:62,z:-22.5});
 if(ev.id===NS+"qa_high_leave"){qH1?.disconnect();qH2?.disconnect();qH1=null;qH2=null}
}catch(e){log("QA_HIGH_ERROR "+e)}})});
