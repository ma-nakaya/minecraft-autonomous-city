import test from 'node:test';import assert from 'node:assert/strict';
import {recoveryRead,recoveryAdvance,pulseDamage,canTrainingCredit,RECOVERY_COAT} from '../behavior_pack/scripts/recovery_rules.js';
import {GROUND_GUARD_OUTPOST as P} from '../behavior_pack/scripts/ground_guard_outpost_plan.js';
test('outpost stage requires verified actual dialogue and combat, gear remains optional',()=>{let s=recoveryRead(undefined,'A');assert.equal(recoveryAdvance(s,'trained',true),null);assert.equal(recoveryAdvance(s,'heard',false),null);s=recoveryAdvance(s,'heard',true);assert.equal(s.gear,false);let q=recoveryAdvance(s,'gear',true);assert.equal(q.gear,true);s=recoveryAdvance(s,'trained',true);assert.equal(recoveryAdvance(s,'ready',true).phase,'ready');assert.equal(recoveryRead(JSON.stringify(s),'B'),null);assert.equal(pulseDamage(8,RECOVERY_COAT),5);assert.equal(pulseDamage(8,null),8)});
test('actual contribution, real defeat and local presence are needed',()=>{const v={hostileDefeated:true,playerContribution:true,companionContribution:false,near:true,phase:'heard'};assert.equal(canTrainingCredit(v),true);assert.equal(canTrainingCredit({...v,playerContribution:false}),false);assert.equal(canTrainingCredit({...v,near:false}),false);assert.equal(canTrainingCredit({...v,hostileDefeated:false}),false)});
test('outpost has real counter, workbench, resident bedding and route',()=>{assert.equal(P.columns,4096);assert.ok(P.trees.length>20);const t=(q)=>P.volumes.find(v=>q[0]>=v[0]&&q[0]<=v[3]&&q[1]>=v[1]&&q[1]<=v[4]&&q[2]>=v[2]&&q[2]<=v[5])?.[6];assert.equal(t(P.objects.trade_desk),'lanternmap:market_counter');assert.equal(t(P.bench),'lanternmap:field_bench');for(const k of ['guard_bed','forge_bed','trade_bed'])assert.equal(t(P.objects[k]),'lanternmap:bed')});
import {outpostCrossing} from '../behavior_pack/scripts/outpost_navigation.js';
test('companions leave the real forge doorway, then cross the road rather than the wall',()=>{
 const forge={x:851.5,y:-57,z:135.5},road={x:881.5,y:-55,z:134.5};
 assert.deepEqual(outpostCrossing(forge,road),{x:848.5,y:-57,z:136.5});
 assert.deepEqual(outpostCrossing({x:848.5,y:-57,z:136.5},road),{x:846.5,y:-57,z:136.5});
 assert.equal(outpostCrossing({x:846.5,y:-57,z:136.5},road),null);
 assert.deepEqual(outpostCrossing(road,forge),{x:846.5,y:-57,z:136.5});
 assert.deepEqual(outpostCrossing({x:846.5,y:-57,z:136.5},forge),{x:848.5,y:-57,z:136.5});
});
import {outpostTrail} from '../behavior_pack/scripts/outpost_navigation.js';
test('follow the player trail through a verified close waypoint; do not skip across a wall',()=>{
 const p=[{x:848.5,y:-57,z:136.5},{x:846.5,y:-57,z:136.5},{x:846.5,y:-57,z:133.5},{x:849.5,y:-57,z:130.5}];
 const visible=(a,b)=>b.x<848||b.z<132;
 const v=outpostTrail(p,{x:870.5,y:-57,z:131.5},{x:846.8,y:-57,z:136.5},()=>true,visible);
 assert.deepEqual(v.target,p[2]);assert.ok(v.points.length>=2);
});
test('an off-center exterior companion first centers the doorway to avoid its jamb',()=>{
 assert.deepEqual(outpostCrossing({x:846.712,y:-57,z:136.49},{x:870.5,y:-57,z:131.5}),{x:846.5,y:-57,z:136.5});
});
test('a centered companion moving along exterior wall is not pulled back to the door',()=>{
 assert.equal(outpostCrossing({x:846.5001,y:-57,z:136.35},{x:870.5,y:-57,z:131.5}),null);
});
import {regionalCombatTarget,regionalCombatPosition} from '../behavior_pack/scripts/outpost_navigation.js';
test('regional battle speed only applies inside the actual scout or final combat footprint',()=>{
 assert.equal(regionalCombatTarget('lanternmap:outpost_scout',{x:882,y:-55,z:140}),true);
 assert.equal(regionalCombatPosition({x:873,y:-54,z:142}),false); // shop sanctuary
 assert.equal(regionalCombatTarget('lanternmap:final_regent',{x:946,y:-56,z:127}),true);
 assert.equal(regionalCombatTarget('lanternmap:final_regent',{x:925,y:-56,z:127}),false);
});
