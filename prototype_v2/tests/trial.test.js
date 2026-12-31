import test from "node:test";import assert from "node:assert/strict";
import {freshPersonal,puzzle,initial,valid,register,strike,victory,readTrial,saveTrial,personal,savePersonal,inside,MARKS,SEQUENCE} from "../behavior_pack/scripts/trial_rules.js";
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
test("court is separate from old hostile territory and markers are unique",()=>{assert.equal(new Set(MARKS.map(m=>m.x+","+m.z)).size,5);assert.equal(inside({x:17.5,y:71,z:27}),false);assert.ok(MARKS.every(m=>inside(m)))});
