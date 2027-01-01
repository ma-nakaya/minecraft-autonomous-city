import test from "node:test";import assert from "node:assert/strict";
import {SHRINE_PLAN,SHRINE_EDITS,SHRINE_ROOM,SHRINE_SPAWN,SHRINE_EXIT,SHRINE_ALTAR,ENTRY_PADS,RETURN_PADS,shrineCrossing,shrineInside,shrineArena,shrineGuardianArea,shrineFloorType,freshShrine,shrineRecord,expectedShrineCell,shrineMarker} from "../behavior_pack/scripts/shrine_plan.js";
import {initial,valid,register,strike,victory,trialPlayerArea,trialSource,trialTarget,saveTrial,guardianTag,GUARDIAN,safeTrialGround} from "../behavior_pack/scripts/trial_rules.js";
const key=p=>[Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)].join(",");const map=new Map(SHRINE_PLAN.map(c=>[key(c),c.after]));const d={id:"minecraft:overworld",getBlock:p=>({typeId:map.get(key(p))??"lanternmap:stone"}),getEntities:()=>[]};
test("shrine fits inside surveyed island with one-cell unchanged rock shell, protected legacy rune and real safe floor",()=>{
 assert.equal(new Set(SHRINE_PLAN.map(key)).size,SHRINE_PLAN.length);assert.ok(SHRINE_EDITS.length>2000);assert.ok(SHRINE_EDITS.every(c=>c.x>=4&&c.x<=26&&c.z>=14&&c.z<=29&&c.y>=56&&c.y<=63||c.y>=71&&c.y<=74&&c.before==="minecraft:air"));
 const gate=SHRINE_PLAN.find(c=>key(c)==="14,71,23");assert.equal(gate.before,gate.after);assert.equal(gate.after,"lanternmap:trial_gate");
 for(const p of ENTRY_PADS){assert.ok(shrineInside(p));assert.equal(shrineArena(p),false);assert.ok(shrineFloorType(map.get(key({...p,y:p.y-1}))))}
 assert.ok(RETURN_PADS.every(p=>p.y===71&&!shrineInside(p)));assert.ok(shrineGuardianArea(SHRINE_SPAWN));assert.ok(safeTrialGround(d,SHRINE_SPAWN,"shrine"));assert.equal(safeTrialGround(d,ENTRY_PADS[0],"shrine"),false);
 assert.equal(shrineMarker({location:SHRINE_EXIT,typeId:SHRINE_EXIT.type}).id,"shrineExit")
});
test("construction resumes exact pending block only, corruption or unknown block never authorizes carving",()=>{
 const s=freshShrine(),c=SHRINE_EDITS[0];assert.equal(expectedShrineCell(s,c,c.before),"ok");assert.equal(expectedShrineCell(s,c,c.after),"conflict");assert.equal(expectedShrineCell(s,c,null),"unloaded");
 const b={...s,phase:"build",cursor:0,pending:true};assert.equal(expectedShrineCell(b,c,c.after),"ok");assert.equal(expectedShrineCell({...b,pending:false},c,c.after),"conflict");assert.equal(shrineRecord(JSON.stringify({...b,cursor:SHRINE_EDITS.length})),undefined);assert.equal(shrineRecord(JSON.stringify(b)).pending,true);
});
test("legacy winner can practice in shrine without duplicate proof; separate arenas cannot mix",()=>{
 let s=register(initial(),"a","s1",10);s={...s,encounter:{...s.encounter,phase:"active"}};s=strike(s,"a","s1","player",11);s=strike(s,"a","s1","summon",12);s=victory(s,1);
 assert.equal(register(s,"a","s1",13),null);
 let t=register(s,"a","s1",14,"shrine");assert.equal(t.encounter.members[0].replay,true);t={...t,encounter:{...t.encounter,phase:"active"}};assert.ok(valid(t));assert.equal(register(t,"b","s2",15),null);
 t=register(t,"b","s2",15,"shrine");t=strike(t,"a","s1","player",16);t=strike(t,"a","s1","summon",17);t=strike(t,"b","s2","player",18);t=strike(t,"b","s2","summon",19);
 assert.deepEqual(victory(t,2).cleared,[{who:"a",cid:"s1",gen:1},{who:"b",cid:"s2",gen:2}]);assert.ok(trialPlayerArea(SHRINE_SPAWN,"shrine"));assert.equal(trialPlayerArea({x:14.5,y:71,z:23.5},"shrine"),false);
});

test("companion crosses through the opening, not the wall or the proximity stop",()=>{
 const q=(x,z)=>({x,y:57,z});
 assert.deepEqual(shrineCrossing(q(8,16.5),q(8,20.2)),q(15.5,16.5));
 assert.deepEqual(shrineCrossing(q(15,18.1),q(15,20)),q(15.5,21.5));
 assert.deepEqual(shrineCrossing(q(22,22),q(22,16)),q(15.5,21));
 assert.deepEqual(shrineCrossing(q(15,19),q(15,16)),q(15.5,16));
 assert.equal(shrineCrossing(q(15,22),q(15,24)),null);
 assert.equal(shrineCrossing(q(15,22),{x:15,y:71,z:24}),null);
});
