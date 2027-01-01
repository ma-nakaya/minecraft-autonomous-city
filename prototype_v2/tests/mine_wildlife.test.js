import test from 'node:test';
import assert from 'node:assert/strict';
import {mineTag,zoneContains,initialAttack,mineAttack,fleePoint} from '../behavior_pack/scripts/mine_wildlife_rules.js';
test('mine combat telegraph then fixed target hit only within current range and zone',()=>{
 let a=mineAttack(initialAttack(),0,'a',3,true,true);assert.equal(a.kind,'pursue');a=mineAttack(a.m,1,'a',2,true,true);assert.equal(a.kind,'tell');
 assert.equal(mineAttack(a.m,8,'a',2,true,true).kind,'warn');
 assert.equal(mineAttack(a.m,15,'b',2,true,true).kind,'miss');
 assert.equal(mineAttack(a.m,15,'a',3,true,true).kind,'miss');
 assert.equal(mineAttack(a.m,15,'a',2,true,false).kind,'miss');
 assert.equal(mineAttack(a.m,15,'a',2,true,true).kind,'hit');
});
test('mine boundary and scenic retreat cannot extend into safe route',()=>{
 const z=[20,27,-33,-27];assert(zoneContains({x:25,y:51,z:-30},z));assert(!zoneContains({x:28,y:51,z:-30},z));
 const f=fleePoint({x:27.4,y:51,z:-30},{x:24,y:51,z:-30},z);assert.equal(f.x,27.5);assert(zoneContains(f,z));
 assert.equal(mineTag('one',{gen:2}),'mine:one:2');
});
