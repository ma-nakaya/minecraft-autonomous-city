import test from "node:test";import assert from "node:assert/strict";
import {ECO_SLOTS,readEcology,ECO_KEY,highlandReady,ecologyClear,chooseWildIntent,predatorRisk,predatorDangerAt,tickEcology,loadedWild} from "../behavior_pack/scripts/ecology.js";
import {relayStep,OFF,ON,LENS,canActivate} from "../behavior_pack/scripts/highland_rules.js";
const high=ECO_SLOTS.filter(s=>s.zone.startsWith("high")),old=ECO_SLOTS.filter(s=>!s.zone.startsWith("high"));
const dp=()=>{const m=new Map();return {getDynamicProperty:k=>m.get(k),setDynamicProperty:(k,v)=>m.set(k,v)}};
const proof={phase:"complete",cursor:6353,digest:"07319da4f132953fd625460e25b0fe0d019d8eef93ace2553930d9adafd7500f"};
test("v0.12 ecology upgrades six new slots and two foraging habitats, preserving previous individual state",()=>{
 const w=dp(),s=readEcology(w,100);
 for(const v of high)delete s.slots[v.id];
 delete s.forage.highGrove;delete s.forage.highCamp;s.forage.meadow={units:26,at:10};s.slots.r1={gen:3,state:"cooldown",next:10000};
 w.setDynamicProperty(ECO_KEY,JSON.stringify(s));const n=readEcology(w,100);
 for(const [id,v] of Object.entries(s.slots))assert.deepEqual(n.slots[id],v);
 for(const [zone,v] of Object.entries(s.forage))assert.deepEqual(n.forage[zone],v);
 for(const v of high)assert.deepEqual(n.slots[v.id],{gen:1,state:"ready",next:0});
 assert.equal(n.forage.highGrove.units,60);assert.equal(n.forage.highCamp.units,60);
 assert.equal(old.length,16);assert.equal(high.length,6);
});
test("new habitats use actual altitude, predators sense their own height only; no city changes",()=>{
 for(const s of high){
  const d={getBlock:p=>({typeId:p.y===s.y-1?"lanternmap:ground":"minecraft:air"})};assert.equal(ecologyClear(d,s,s),true,s.id);
  assert.equal(ecologyClear(d,s,{...s,y:71}),false);
  if(s.species==="rekkyu"){assert.ok(predatorRisk(s,s).level);assert.equal(predatorRisk(s,{...s,y:71}).level,0)}
 }
 const p=high.find(s=>s.id==="m12"),r=high.find(s=>s.id==="r6");assert.equal(chooseWildIntent(p,p,[{species:"rekkyu",zone:p.zone,pos:{...p,x:p.x+2}}],60,2000).kind,"flee");
 assert.equal(chooseWildIntent(r,r,[],60,2000,[{id:"P",pos:{...r,z:r.z+1},visible:true}]).kind,"defend");
 assert.equal(predatorDangerAt({x:168.5,y:64,z:21.5}),false);
});
test("highland cannot spawn before terrain proof; incomplete or wrong digest fail closed",()=>{
 const w=dp();assert.equal(highlandReady(w),false);
 for(const s of [{...proof,phase:"installing"},{...proof,digest:"wrong"},{...proof,cursor:1}]){w.setDynamicProperty("lanternmap:region.wind_highland.v1",JSON.stringify(s));assert.equal(highlandReady(w),false)}
 w.setDynamicProperty("lanternmap:region.wind_highland.v1",JSON.stringify(proof));assert.equal(highlandReady(w),true);
});
test("relay requires explicit discoveries and reusable lens; no replacement of foreign blocks",()=>{
 const floor="lanternmap:path",air="minecraft:air";assert.equal(relayStep(null,air,floor,true),"occupied");assert.equal(relayStep(null,air,floor),"reserve_install");
 assert.equal(relayStep("installing",air,floor),"install");assert.equal(relayStep("installing",OFF,floor),"finish_install");
 assert.equal(relayStep("off",OFF,floor),"off");assert.equal(relayStep("activating",OFF,floor),"activate");assert.equal(relayStep("activating",ON,floor),"finish_activate");assert.equal(relayStep("on",ON,floor),"on");
 for(const state of [null,"installing","off","activating","on"])assert.equal(relayStep(state,"lanternmap:metal",floor),"conflict");
 assert.equal(relayStep("activating",undefined,floor),"unloaded");assert.equal(relayStep(undefined,OFF,floor),"corrupt");
 assert.equal(canActivate(["ruin","lookout"],LENS),true);assert.equal(canActivate(["lookout"],LENS),false);assert.equal(canActivate(["ruin","lookout"],"lanternmap:field_lantern"),false);
});
