// TEST ONLY: after offline terrain installation, verify actual exploratory interactions.
import * as gt from "@minecraft/server-gametest";
import {planWalk} from "./navigation.js";
import {REGION_PLAN} from "./region_plan.js";
let qWest,qEast;
function qaRegionTouch(id,p=qWest){
 const m=REGION_PLAN.markers.find(x=>x.id===id),d=p.dimension;
 const cells=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:m.x+x+.5,y:m.y,z:m.z+z+.5}));
 let c=cells.find(c=>clearAt(d,c));if(!c){for(const y of [m.y-1,m.y+1]){c=cells.map(c=>({...c,y})).find(c=>clearAt(d,c));if(c)break}}
 if(!c)throw Error("marker approach unavailable "+id);
 p.teleport(c);p.lookAtBlock(m);const a=p.interact();log("QA_REGION_TAP "+id+" "+a);if(!a)log("QA_REGION_HIT "+id+" "+p.breakBlock(m));
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
 if(ev.id===NS+"qa_region_routes"){
  const d=dim(),height=new Map(REGION_PLAN.height.map(([x,z,h])=>[x+","+z,h]));let n=0;
  const spot=([x,z])=>{for(const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]][Symbol.iterator]()){
   const y=height.get((x+dx)+","+(z+dz));if(y!==undefined){const p={x:x+dx+.5,y:y+1,z:z+dz+.5};if(clearAt(d,p))return p}}
   return null};
  for(const points of REGION_PLAN.centerlines){const chosen=points.filter((p,i)=>i%7===0||i===points.length-1).map(spot);
   if(chosen.some(x=>!x))throw Error("missing walkable route anchor");
   for(let i=1;i<chosen.length;i++){const route=planWalk(d,chosen[i-1],chosen[i],{maxNodes:360});if(!route?.length)throw Error("route segment blocked "+JSON.stringify([chosen[i-1],chosen[i]]));n++}
  }log("QA_REGION_ROUTES "+n)
 }
 if(ev.id===NS+"qa_region_start"){qWest=gt.spawnSimulatedPlayer({x:120.5,y:49,z:.5,dimension:dim()},"V012CWEST","Survival");const h=REGION_PLAN.height.find(p=>p[0]===130&&p[1]===2)[2];qEast=gt.spawnSimulatedPlayer({x:130.5,y:h+1,z:2.5,dimension:dim()},"V012CEAST","Survival");qWest.teleport({x:120.5,y:49,z:.5});qWest.lookAtLocation({x:122.5,y:49,z:.5});qWest.moveToLocation({x:122.5,y:49,z:.5})}
 if(ev.id===NS+"qa_region_touch")qaRegionTouch(ev.message);
 if(ev.id===NS+"qa_region_lamp"){const inv=qWest.getComponent("minecraft:inventory").container;inv.setItem(qWest.selectedSlotIndex,new ItemStack(NS+"field_lantern",1))}
 if(ev.id===NS+"qa_region_discoveries"){
  const a=qWest?.getDynamicProperty(NS+"region.wind_discoveries.v1"),b=qEast?.getDynamicProperty(NS+"region.wind_discoveries.v1");
  log("QA_REGION_DISCOVERIES "+JSON.stringify({west:a?JSON.parse(a):[],east:b?JSON.parse(b):[],position:qWest?.location}))
 }
 if(ev.id===NS+"qa_region_rescue"){qWest.teleport({x:225.5,y:44,z:0.5});}
 if(ev.id===NS+"qa_region_leave"){qWest?.disconnect();qEast?.disconnect();qWest=null;qEast=null}
}catch(e){log("QA_REGION_ERROR "+e)}})});
