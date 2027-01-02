import test from 'node:test';import assert from 'node:assert/strict';
import {lifeRecord,lifeTag,spawnOp,reserveLife,retireLife,personal,doorRecord,inArena,attackStep} from '../behavior_pack/scripts/tutorial_rules.js';
import {TOWA_TUTORIAL} from '../behavior_pack/scripts/towa_combat_rules.js';
import {harvestAmount,materialCapacity} from '../behavior_pack/scripts/forage_rules.js';
test('exact life generation, unobserved alive never respawns, true death cooldown',()=>{
 const s=lifeRecord(undefined),p=reserveLife(s);assert.equal(spawnOp(s,0,0,true),'spawn');assert.equal(spawnOp(p,0,100,true),'unobserved');assert.equal(spawnOp(p,1,0,true),'confirm');
 const a={...p,phase:'alive'};assert.equal(spawnOp(a,0,10000,true),'unobserved');assert.equal(spawnOp(a,2,10000,true),'conflict');
 const dead=retireLife(a,1000);assert.equal(spawnOp(dead,0,120999,true),'wait');assert.equal(spawnOp(dead,0,121000,true),'spawn');assert.notEqual(lifeTag(reserveLife(dead)),lifeTag(a));assert.equal(lifeRecord('broken'),null)
});
test('telegraph precedes damage, retreat and other players do not take target attack',()=>{
 const m={target:null,windupUntil:0,cooldownUntil:0},tell=attackStep(m,100,'a',1.4,true,true);
 assert.equal(tell.kind,'tell');assert.equal(attackStep(tell.m,100+TOWA_TUTORIAL.windup-1,'a',1.4,true,true).kind,'warn');assert.equal(attackStep(tell.m,100+TOWA_TUTORIAL.windup,'a',1.5,true,true).kind,'hit');
 assert.equal(attackStep(tell.m,100+TOWA_TUTORIAL.windup,'a',2.2,true,true).kind,'miss');assert.equal(attackStep(tell.m,100+TOWA_TUTORIAL.windup,'b',1,true,true).kind,'miss');assert.equal(attackStep(tell.m,100+TOWA_TUTORIAL.windup,'a',1,false,true).kind,'miss');
 assert.equal(attackStep(tell.m,100+TOWA_TUTORIAL.windup,null,Infinity,false,false).kind,'miss');
 const hit=attackStep(tell.m,100+TOWA_TUTORIAL.windup,'a',1.6,true,true);
 assert.equal(attackStep(hit.m,118,'a',3,true,true).kind,'pursue','recovering shell can still close distance');
 assert.equal(attackStep(hit.m,118,'a',1.6,true,true).kind,'cooldown','no immediate second attack');
 assert.equal(attackStep(hit.m,118,'a',1.6,false,true).kind,'pursue');
 assert.ok(inArena({x:-21.5,y:66,z:15.5},[-23,-19,13,17]));assert.equal(inArena({x:-17.5,y:66,z:15.5},[-23,-19,13,17]),false);
});
test('personal record and door state fail closed, reward requires a confirmed defeat',()=>{
 assert.equal(personal(undefined,'a').reward,'new');
 assert.equal(personal(JSON.stringify({v:1,who:'a',defeated:false,reward:'done'}),'a'),null);
 assert.equal(personal(JSON.stringify({v:1,who:'a',defeated:true,reward:'done'}),'b'),null);
 assert.equal(doorRecord('broken'),null);assert.equal(doorRecord(undefined).phase,'locked');
});
test('material capacity for 2 actual branches, no harvest if only one slot left',()=>{
 const w='lanternmap:material_wood',inv={size:2,getItem:i=>i?{typeId:w,amount:63}:{typeId:'stone',amount:64}};
 assert.equal(harvestAmount(w),2);assert.equal(materialCapacity(inv,w),1);assert.equal(harvestAmount('lanternmap:material_resin'),1);
});
