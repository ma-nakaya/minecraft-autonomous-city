import test from "node:test";import assert from "node:assert/strict";
import {freshPersonal,puzzle,initial,valid,register,strike,victory,readTrial,saveTrial,personal,savePersonal,inside,MARKS,LEGACY_MARKS,SEQUENCE,trialPlayerArea,trialSource,trialTarget,guardianTag,GUARDIAN,safeTrialGround} from "../behavior_pack/scripts/trial_rules.js";
const mem=()=>{const m=new Map();return {getDynamicProperty:k=>m.get(k),setDynamicProperty:(k,v)=>m.set(k,v)}};
test("unread clue and root without active companion cannot solve; wrong order resets; actual three rune sequence",()=>{
 const s=freshPersonal();assert.equal(puzzle(s,"root",true).code,"blocked");const a={...s,clue:true};assert.equal(puzzle(a,"root",false).code,"summon_needed");
 assert.equal(puzzle(a,"light",true).code,"wrong");const b=puzzle(a,"root",true);assert.equal(b.code,"progress");assert.deepEqual(puzzle(b.state,"wind",true).state.steps,[]);
 const c=SEQUENCE.reduce((v,k)=>puzzle(v,k,true).state,a);assert.deepEqual(c.steps,SEQUENCE);assert.equal(puzzle(c,"root",true).code,"blocked");
});
test("reservation, active join, blocked foreign attribution, both combat contributors needed, duplicate victory denied",()=>{
 let s=initial();s=register(s,"a","s1",100);assert.equal(s.encounter.phase,"pending");assert.equal(register(s,"b","s2",101),null);s={...s,encounter:{...s.encounter,phase:"active"}};s=register(s,"b","s2",102);assert.equal(register(s,"a","s3",105),null);
 assert.equal(strike(s,"a","s2","player",103),null);s=strike(s,"a","s1","player",103);s=strike(s,"a","s1","summon",104);s=strike(s,"b","s2","player",105);
 const w=victory(s,1);assert.deepEqual(w.cleared,[{who:"a",cid:"s1",gen:1}]);assert.equal(w.encounter,null);assert.equal(victory(w,1),null);assert.equal(register(w,"a","s1",200),null);assert.ok(register(w,"b","s2",201));assert.ok(valid(w));
});
test("invalid/duplicate ledger stays invalid and storage round-trips without silent reset",()=>{const w=mem();const s=register(initial(),"a","s1",100);assert.ok(saveTrial(w,s));assert.deepEqual(readTrial(w),s);w.setDynamicProperty("lanternmap:trial.crossroads.v1","bad");assert.equal(readTrial(w),null);assert.equal(personal(w),null);assert.ok(savePersonal(w,freshPersonal()));assert.deepEqual(personal(w),freshPersonal());w.setDynamicProperty("lanternmap:trial.personal.v1","bad");assert.equal(personal(w),undefined)});
test("court is separate from old hostile territory and markers are unique",()=>{assert.equal(new Set(MARKS.map(m=>m.x+","+m.z)).size,5);assert.equal(inside({x:17.5,y:71,z:27}),false);assert.ok(LEGACY_MARKS.every(m=>inside(m)));assert.ok(MARKS.slice(1,4).every(m=>!inside(m)));assert.ok(MARKS.slice(1,4).every((m,i,a)=>a.every((n,j)=>i===j||Math.hypot(m.x-n.x,m.z-n.z)>20)))});

test("south gate approach and knockback remain eligible without allowing arbitrary distant attacks",()=>{
 const p={id:"player",name:"A",typeId:"minecraft:player",getGameMode:()=>"Survival",location:{x:14.5,y:71,z:24.5},dimension:{id:"minecraft:overworld"}};
 const foreign={...p,id:"foreign",name:"B"};
 const w={...mem(),getAllPlayers:()=>[p,foreign]};
 let s=register(initial(),"a","s1",100);s={...s,encounter:{...s.encounter,phase:"active"}};assert.ok(saveTrial(w,s));
 const g={id:"guardian",typeId:GUARDIAN,getTags:()=>[guardianTag(1)]};
 const d={getEntities:()=>[g]};
 assert.equal(inside(p.location),false);assert.ok(trialPlayerArea(p.location));
 assert.equal(trialSource(w,d,s,p)?.kind,"player");assert.equal(trialTarget(w,d,p,{id:"s1"}),g);
 assert.equal(trialSource(w,d,s,foreign),null);assert.equal(trialTarget(w,d,foreign,{id:"s1"}),null);
 p.location={x:24.2,y:71,z:23};assert.equal(trialSource(w,d,s,p)?.kind,"player");
 p.location={x:31,y:71,z:23};assert.equal(trialSource(w,d,s,p),null);assert.equal(trialTarget(w,d,p,{id:"s1"}),null);
});
test("guardian movement clearance includes full collision footprint and bounded courtyard",()=>{
 const dim={getBlock:({x,y,z})=>({typeId:y===70?"lanternmap:ground":(x===13&&z===22&&y===73?"lanternmap:wood":"minecraft:air")})};
 assert.ok(safeTrialGround(dim,{x:18.5,y:71,z:21.5}));
 assert.equal(safeTrialGround(dim,{x:12.5,y:71,z:21.5}),false);
 assert.equal(safeTrialGround(dim,{x:25,y:71,z:21.5}),false);
});

test("legacy player trial progress is promoted once and survives a new player handle; other players and corruption isolated",()=>{
 const w=mem(),p={...mem(),name:"OldPlayer"};assert.ok(savePersonal(p,{v:1,clue:true,steps:["root"]}));
 assert.deepEqual(personal(p,w)?.steps,["root"]);
 const p2={...mem(),name:"oldplayer"},q={...mem(),name:"Other"};
 assert.deepEqual(personal(p2,w)?.steps,["root"]);assert.equal(personal(q,w),null);
 assert.ok(savePersonal(p2,{v:1,clue:true,steps:["root","light"]},w));
 assert.deepEqual(personal(p,w)?.steps,["root","light"]);
 w.setDynamicProperty("lanternmap:trial.personal.v2.oldplayer","bad");assert.equal(personal(p,w),undefined)
});
import {replaceTrialCompanion} from "../behavior_pack/scripts/trial_rules.js";
test("active trial switch keeps player proof but new companion must contribute itself",()=>{
 let s=register(initial(),"a","s1",100,"shrine");s={...s,encounter:{...s.encounter,phase:"active"}};s=strike(s,"a","s1","player",101);s=strike(s,"a","s1","summon",102);
 const next=replaceTrialCompanion(s,"a","s2",103);assert(next);assert.equal(next.encounter.members[0].player,1);assert.equal(next.encounter.members[0].summon,0);assert.equal(strike(next,"a","s1","summon",104),null);assert.equal(victory(next,1).cleared.length,0);
 const proof=strike(next,"a","s2","summon",104);assert.equal(victory(proof,1).cleared[0].cid,"s2");
 assert.equal(replaceTrialCompanion(s,"b","s2",103),null);
});
