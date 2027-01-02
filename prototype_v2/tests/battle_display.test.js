import test from "node:test";
import assert from "node:assert/strict";
import {advanceDisplay,frameLine,validFrame} from "../behavior_pack/scripts/battle_display_rules.js";
const enemy=(id,hp=32,max=32)=>({id,hp,max});
const F=(kind,key,enemies,warning="")=>({kind,key,enemies,warning});
test("actual HP replaces previous value without replaying title; starts again after retreat",()=>{
 const f=F("trial","trial:1",[enemy("a")]);let r=advanceDisplay(null,[f]);assert.ok(r.start);assert.match(r.line,/32\/32/);
 r=advanceDisplay(r.state,[F("trial","trial:1",[enemy("a",18)],"退避")]);assert.equal(r.start,false);assert.match(r.line,/18\/32.*退避/);
 r=advanceDisplay(r.state,[]);assert.equal(r.clear,true);assert.equal(r.state,null);
 r=advanceDisplay(r.state,[f]);assert.equal(r.start,true);
});
test("ordinary enemies and unobserved, invalid health do not cause boss presentation",()=>{
 assert.equal(validFrame(F("pipe","pipe:1",[enemy("p",6,6)])),false);
 assert.equal(advanceDisplay(null,[F("pipe","pipe:1",[enemy("p",6,6)])]).start,false);
 for(const e of [enemy("a",0),enemy("a",33),enemy("a",NaN),enemy("a",10,0)])assert.equal(validFrame(F("trial","trial:1",[e])),false);
});
test("distinct targeted groups, exact live count, no title for single stalker; retains once engaged group",()=>{
 const a=F("outer","outer:chase",[enemy("1",180,180)]),b=F("outer","outer:chase",[enemy("1",180,180),enemy("2",120,180)]);
 assert.equal(advanceDisplay(null,[a]).start,false);
 let r=advanceDisplay(null,[b]);assert.equal(r.start,true);assert.match(r.line,/2体.*300\/360/);
 r=advanceDisplay(r.state,[a]);assert.equal(r.start,false);assert.match(r.line,/1体.*180\/180/);
 const second=advanceDisplay(null,[F("abyss","abyss:e",[enemy("e",100,200)])]);assert.equal(second.state.kind,"abyss");
 assert.equal(advanceDisplay(r.state,[]).clear,true);assert.equal(second.state.kind,"abyss");
});

test("rich HUD gauge follows one target enemy, never the summed pool",()=>{
 const r=advanceDisplay(null,[F("outer","outer:chase",[enemy("1",180,180),enemy("2",120,180)])]);
 assert.equal(r.hud.hp,180);assert.equal(r.hud.max,180);assert.equal(r.hud.target,"1");assert.equal(r.hud.others,1);
 assert.match(r.hud.heading,/180\/180/);assert.doesNotMatch(r.hud.heading,/300\/360/);
 assert.match(r.line,/300\/360/);
 const solo=advanceDisplay(null,[F("trial","trial:1",[enemy("a",18,32)])]);
 assert.equal(solo.hud.hp,18);assert.equal(solo.hud.max,32);assert.equal(solo.hud.others,0);
});
