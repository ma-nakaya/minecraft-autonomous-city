import test from 'node:test';import assert from 'node:assert/strict';
import {bodyClear,fixtureExit} from '../behavior_pack/scripts/navigation.js';
import {residentRecoveryPoint,crowdFree,movingClear,residentAhead} from '../behavior_pack/scripts/resident_space.js';
const a={x:-12.44764,y:71,z:24.499975},b={x:-12.44844,y:71,z:24.50006};
const D=(kind='lanternmap:trial_root',blocked=new Set())=>({getBlock(p){const k=[p.x,p.y,p.z].join(',');return {typeId:blocked.has(k)?'lanternmap:stone':p.y===70?'lanternmap:ground':k==='-13,71,24'?kind:'minecraft:air'}}});
test('actual root overlap pair recovers to different reachable adjacent centers without teleport',()=>{
 const d=D();assert.equal(bodyClear(d,a),false);assert.equal(crowdFree(a,[b]),false);
 const x=residentRecoveryPoint(d,a,[b]);assert.ok(x);assert.ok(fixtureExit(d,a,x));
 const y=residentRecoveryPoint(d,b,[a],{reserved:[x]});assert.ok(y);assert.ok(fixtureExit(d,b,y));assert.ok(crowdFree(x,[y],.82));
 assert.ok(bodyClear(d,x)&&bodyClear(d,y));
});
test('unknown/solid contact cannot pass through walls, all blocked exits remain blocked',()=>{
 assert.equal(residentRecoveryPoint(D('lanternmap:stone'),a,[b]),null);
 const wall=new Set(['-12,71,24','-14,71,24','-13,71,23','-13,71,25']);
 assert.equal(residentRecoveryPoint(D('lanternmap:trial_root',wall),a,[b]),null);
 assert.equal(residentRecoveryPoint(D(),a,[b],{allow:()=>false}),null);
});
test('normal crowd overlap can only get further apart, cannot enter another occupied footprint',()=>{
 const x={x:0,y:71,z:0},q={x:1,y:71,z:0};
 assert.equal(movingClear(x,residentAhead(x,q),[q]),false);
 assert.equal(movingClear(x,{x:.4,y:71,z:0},[x]),true);
 assert.equal(movingClear({x:.4,y:71,z:0},x,[x]),false);
 assert.ok(crowdFree(x,[{...q,y:74}]));
});
test('measured Towa drainage marker overlap recovers onto safe path, not stairs or wall',()=>{
 const cells=new Map();for(let z=19;z<=23;z++)for(let x=-5;x<=0;x++)for(let y=70;y<=72;y++)cells.set([x,y,z].join(','),y===70?'lanternmap:ground':'minecraft:air');
 for(const [x,y,z,t] of [[-5,71,21,'lanternmap:stone'],[-4,71,21,'lanternmap:beam'],[-4,72,21,'lanternmap:beam'],[-3,71,21,'lanternmap:drain_marker'],[-5,70,22,'minecraft:air'],[-5,70,23,'minecraft:air']])cells.set([x,y,z].join(','),t);
 const d={getBlock(p){return {typeId:cells.get([p.x,p.y,p.z].join(','))??'lanternmap:stone'}}};
 const p={x:-2.5002899169921875,y:71,z:21.170934677124023},q=residentRecoveryPoint(d,p,[]);
 assert.equal(bodyClear(d,p),false);assert.ok(q&&fixtureExit(d,p,q)&&bodyClear(d,q));assert.notEqual(Math.floor(q.x),-4);assert.ok(Math.abs(q.z-p.z)<1.25);
});
