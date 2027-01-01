import test from 'node:test';
import assert from 'node:assert/strict';
import {LIFE_PLAN as P} from '../behavior_pack/scripts/northwood_life_plan.js';
import {allowed,escapeGoal,lifeTag,hungry,initialStrike,strike} from '../behavior_pack/scripts/northwood_life_rules.js';
test('authored Northwood has distinct actual spawn anchors for groups and predator',()=>{
 assert.equal(P.slots.length,21);assert.equal(new Set(P.slots.map(s=>s.spawn.join())).size,21);
 const g=P.slots.filter(s=>s.kind==='forest_herd');assert.equal(g.length,12);
 for(const id of new Set(g.map(s=>s.habitat)))assert.equal(g.filter(s=>s.habitat===id).length,3);
 for(const s of P.slots){const map=new Map(P.areas[s.habitat].cells.map(([x,y,z])=>[x+','+z,y]));assert(allowed(map,{x:s.spawn[0]+.5,y:s.spawn[1],z:s.spawn[2]+.5}))}
 for(let i=1;i<P.predator_to_herd.length;i++){const a=P.predator_to_herd[i-1],b=P.predator_to_herd[i];assert.equal(Math.abs(a[0]-b[0])+Math.abs(a[2]-b[2]),1);assert(Math.abs(a[1]-b[1])<=1)}
});
test('fleeing animals choose separated safe cells, strike remains fixed, meal timer finite',()=>{
 const m=new Map([['0,0',1],['2,0',1],['3,1',1],['2,1',1]]);
 const f=escapeGoal(m,{x:.5,y:1,z:.5},{x:-1.5,y:1,z:.5},[{x:3.5,y:1,z:1.5}]);assert(f&&allowed(m,f)&&Math.hypot(f.x-3.5,f.z-1.5)>=1.15);
 let s=strike(initialStrike(),0,'a',2.2,true,true);assert.equal(s.kind,'tell');
 assert.equal(strike(s.m,12,'b',1,true,true).kind,'miss');
 assert.equal(strike(s.m,12,'a',1,true,false).kind,'miss');
 assert.equal(strike(s.m,12,'a',2.4,true,true).kind,'hit');
 assert(hungry({lastMeal:0},100));assert(!hungry({lastMeal:100},500));assert(hungry({lastMeal:100},70000));
 assert.equal(lifeTag({id:'a'},{gen:2}),'northlife:a:2');
});
