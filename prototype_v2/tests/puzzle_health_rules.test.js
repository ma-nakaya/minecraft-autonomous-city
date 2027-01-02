import test from 'node:test';import assert from 'node:assert/strict';
import {trialHealth,sluiceHealth,cisternHealth,pumpHealth,relayHealth,finaleHealth,puzzleHealthReport} from '../behavior_pack/scripts/puzzle_health_rules.js';
import {TRAIL_OPS} from '../behavior_pack/scripts/trial_trail.js';
import {TYPES as SL} from '../behavior_pack/scripts/sluice_rules.js';
const A='minecraft:air',M='lanternmap:metal',install={phase:'complete'};
test('three steles distinguish observed correct blocks, unknown chunks and a real mismatch',()=>{
 const v={fixture:{cursor:5},trail:{cursor:9},cleared:2,physical:TRAIL_OPS.map(o=>({id:o.m.id,type:o.after}))};assert.equal(trialHealth(v).state,'ready');
 const unload={...v,physical:v.physical.map(x=>({...x,type:null}))};assert.equal(trialHealth(unload).state,'unobserved');
 const bad={...v,physical:v.physical.map((x,i)=>i===0?{...x,type:'lanternmap:beam'}:x)};assert.equal(trialHealth(bad).state,'blocked');
});
test('waterworks stable physical states and unobserved are not confused with durable flow',()=>{
 const q={state:{stage:'flowing',crate:1,pending:null},rails:[A,SL.weight],plates:[SL.off,SL.off],doors:[[A],[A]],indicators:[SL.indicatorOn,SL.indicatorOn],water:18,tank:18,walls:true,valve:SL.valveOn};assert.equal(sluiceHealth(install,q).state,'complete');
 assert.equal(sluiceHealth(install,{...q,rails:[null,null]}).state,'unobserved');
 assert.equal(sluiceHealth(install,{...q,water:0}).state,'blocked');
 assert.equal(sluiceHealth(install,{...q,state:{...q.state,pending:{kind:'reset'}}}).state,'active');
});
test('cistern open includes water through the former dam; missing evidence and durable timeout remain distinct',()=>{
 const v={install,state:{phase:'open'},signals:[{on:true,power:13},{on:true,power:13}],dam:'minecraft:water',target:'minecraft:water',gate:[A,A,A,A],leak:false};assert.equal(cisternHealth(v).state,'complete');
 assert.equal(cisternHealth({...v,target:null}).state,'unobserved');assert.equal(cisternHealth({...v,state:{phase:'blocked'},target:null}).state,'blocked');
 assert.equal(cisternHealth({...v,target:A}).state,'blocked');assert.equal(cisternHealth({...v,leak:true}).state,'blocked');
});
test('final engine cannot be credited as complete from a persisted claim alone',()=>{
 const v={ready:true,gate:{phase:'open'},state:{phase:'finished',death:true},physical:{signals:['north','south','shield_a','shield_b','shield_c'].map(k=>({k,target:'minecraft:target',wire:0,lamp:'minecraft:lit_redstone_lamp',relay:'minecraft:redstone_block'})),plate:{plate:'minecraft:stone_pressure_plate',plateWire:0},gate:Array(9).fill(A),battleGate:Array(9).fill(A),engine:{engineRelay:M,engineLamp:'minecraft:redstone_lamp',exitTypes:Array(9).fill(A)}}};
 assert.equal(finaleHealth(v).state,'complete');assert.equal(finaleHealth({...v,physical:null}).state,'unobserved');assert.equal(finaleHealth({...v,physical:{...v.physical,engine:{...v.physical.engine,engineLamp:'minecraft:lit_redstone_lamp'}}}).state,'blocked');
});
test('one status exception cannot falsely clear other blocked or unobserved mechanisms',()=>{
 const r=puzzleHealthReport({trial:()=>{throw Error('chunk')},cistern:()=>({install,state:{phase:'blocked'}})},42);
 assert.equal(r.checkedAt,42);assert.ok(r.unobserved.includes('three_steles'));assert.ok(r.blocked.includes('reed_cistern'));assert.equal(r.rows.length,7);
});
