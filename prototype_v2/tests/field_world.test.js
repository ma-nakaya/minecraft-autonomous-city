import test from "node:test";
import assert from "node:assert/strict";
import {skyAdvance,clockPhase} from "../behavior_pack/scripts/dayclock_rules.js";
import {NODES,STARTER_BERRIES,REGEN,validNode,freshNode,reserveHarvest,cooldown,nodeTransition} from "../behavior_pack/scripts/forage_rules.js";
import {MACHINES,initialMachine,startMachine,finishMachine,pauseMachine,resumeMachine,siteCheck} from "../behavior_pack/scripts/machine_rules.js";
import {DUTIES,startResidentCycle,machineOutcome} from "../behavior_pack/scripts/civic_rules.js";
test("slow sky clock is monotonic and takes about 44 minutes of active gameplay",()=>{
 let n=0,t=0;while(t<24000){t=skyAdvance(t);n++}assert.ok(n>=2600&&n<=2700,n);assert.equal(skyAdvance(-1),null);assert.equal(clockPhase(13000),"夜");
});
test("a shared field resource is reserved before inventory; no duplicate harvest or immediate regrowth",()=>{
 const s={...freshNode(),phase:"ready"},r=reserveHarvest(s,100);
 assert.ok(validNode(r));assert.equal(reserveHarvest(r,101),null);assert.equal(nodeTransition(r,"minecraft:air","lanternmap:ground",101),"cooldown");assert.equal(nodeTransition(r,NODES[0].block,"lanternmap:ground",101),"blocked");
 const c=cooldown(r);assert.equal(nodeTransition(c,"minecraft:air","lanternmap:ground",100+REGEN-1),"wait");assert.equal(nodeTransition(c,"minecraft:air","lanternmap:ground",100+REGEN),"regrow");
 assert.equal(nodeTransition(c,"minecraft:air",undefined,100+REGEN),"blocked");assert.equal(nodeTransition(s,"minecraft:air","lanternmap:ground",100),"lost");
 assert.equal(new Set(NODES.map(x=>JSON.stringify(x.pos))).size,NODES.length);
});
test("occupied equipment pauses durably, interrupted resident cannot receive false completion",()=>{
 const s=startResidentCycle(initialMachine(),DUTIES.civicCargo,"mitsu","job",20),paused=pauseMachine(s,220);
 assert.ok(paused.pause);assert.equal(finishMachine(paused),null);assert.equal(machineOutcome(paused,"mitsu","job").status,"interrupted");
 const resumed=resumeMachine(JSON.parse(JSON.stringify(paused)));assert.equal(resumed.operator,null);assert.equal(resumed.to,1);assert.equal(finishMachine(resumed).cycle,1);assert.equal(machineOutcome(resumed,"mitsu","job").status,"interrupted")
});
test("missing chunks and altered equipment are separately classified",()=>{
 const d=MACHINES[0];assert.equal(siteCheck(d,()=>null),"unloaded");assert.equal(siteCheck(d,()=> "minecraft:stone"),"changed")
});

test('starter berries keep a bare bush and share finite harvest, never overwrite an unrelated block',()=>{
 const n=STARTER_BERRIES[0],s={...freshNode(),phase:'ready'},r=reserveHarvest(s,10),c=cooldown(r);
 assert.equal(nodeTransition(r,n.depleted,'lanternmap:ground',11,n),'cooldown');
 assert.equal(nodeTransition(c,n.depleted,'lanternmap:ground',10+REGEN-1,n),'wait');
 assert.equal(nodeTransition(c,n.depleted,'lanternmap:ground',10+REGEN,n),'regrow');
 assert.equal(nodeTransition(c,'minecraft:chest','lanternmap:ground',10+REGEN,n),'wait');
 assert.equal(nodeTransition(s,n.depleted,'lanternmap:ground',11,n),'lost');
 assert.equal(reserveHarvest(r,11),null);
});
