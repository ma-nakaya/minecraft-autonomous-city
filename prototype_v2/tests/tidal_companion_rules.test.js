import test from 'node:test';import assert from 'node:assert/strict';
import {tidalClear,tidalLine,tidalSpawn,tidalFollowGoal,tidalNext,tidalMissionProof} from '../behavior_pack/scripts/tidal_companion_rules.js';
import {captureSummon,readSummonLedger} from '../behavior_pack/scripts/summon_ledger.js';
const wet=p=>p.y>=0&&p.y<5&&Math.abs(p.x)<20&&Math.abs(p.z)<20?'minecraft:water':'minecraft:air';
test('real volume must be wet, including corners, and summon/route refuses dry',()=>{
 assert.ok(tidalClear(wet,{x:0.5,y:2,z:0.5}));assert.equal(tidalClear(wet,{x:0.5,y:4.8,z:0.5}),false);
 assert.equal(tidalSpawn(wet,{x:0,y:7,z:0},()=>false),null);assert.equal(tidalSpawn(wet,{x:0,y:2,z:0},()=>true),null);
 assert.ok(tidalSpawn(wet,{x:0,y:2,z:0},()=>false));
 const rock=p=>p.x===1&&p.y===2&&p.z===0?'minecraft:stone':wet(p);
 assert.equal(tidalLine(rock,{x:.5,y:2,z:.5},{x:2.5,y:2,z:.5}),false);const step=tidalNext(rock,{x:.5,y:2,z:.5},{x:2.5,y:2,z:.5});assert.ok(step&&tidalLine(rock,{x:.5,y:2,z:.5},step));
 assert.equal(tidalFollowGoal(wet,{x:0,y:7,z:0},{x:0,y:2,z:0}),null);
});
test('mission requires real personal wreck evidence and intentional basic whistle; cannot farm or share proof',()=>{
 const p={name:'中谷'},b={name:'B'},m=new Map(),w={getDynamicProperty:k=>m.get(k),setDynamicProperty:(k,v)=>m.set(k,v)};
 const P=(name,loot=true,found=true,held='lanternmap:binding_whistle',already=false)=>tidalMissionProof(name,loot,found,held,already);
 assert.equal(P(p.name,false),null);assert.equal(P(p.name,true,false),null);assert.equal(P(p.name,true,true,'minecraft:stick'),null);assert.equal(P(p.name,true,true,undefined,true),null);
 const a=P(p.name);assert.ok(a);assert.notEqual(a.wildId,P(b.name).wildId);
 assert.ok(captureSummon(w,p,a,1).ok);assert.equal(captureSummon(w,p,a,2).ok,false);assert.equal(captureSummon(w,b,a,3).ok,false);
 assert.ok(captureSummon(w,b,P(b.name),4).ok);assert.equal(readSummonLedger(w,p,5).creatures.length,1);assert.equal(readSummonLedger(w,b,5).creatures.length,1);
});
