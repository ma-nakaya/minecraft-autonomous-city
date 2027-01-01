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
import {CAMP_STRIKE,campTargetAllowed,campApproachCandidates} from '../behavior_pack/scripts/northwood_life_rules.js';
test('camp blocker cells adjacent at actual floor height are not safe immunity; road stays out',()=>{
 const m=new Map([['232,-280',-53],['232,-279',-53],['233,-279',-53],['243,-279',-53]]);
 assert(campTargetAllowed(m,{x:233.5,y:-52.5625,z:-279.5}));
 assert(campTargetAllowed(m,{x:231.5,y:-54,z:-279.5}));
 assert(!campTargetAllowed(m,{x:244.5,y:-53,z:-278.5}));
 assert(!campTargetAllowed(m,{x:232.5,y:-50,z:-279.5}));
 assert(!campTargetAllowed(m,{x:240,y:-54,z:-275}));
});
test('camp attack warns and hits only actual visible target within its local reach',()=>{
 const m=initialStrike(),a=strike(m,0,'a',2.6,true,true,CAMP_STRIKE);assert.equal(a.kind,'tell');
 assert.equal(strike(a.m,9,'a',2.6,true,true,CAMP_STRIKE).kind,'warn');
 assert.equal(strike(a.m,10,'a',2.6,true,true,CAMP_STRIKE).kind,'hit');
 assert.equal(strike(a.m,10,'a',2.6,false,true,CAMP_STRIKE).kind,'miss');
 assert.equal(strike(a.m,10,'a',2.6,true,false,CAMP_STRIKE).kind,'miss');
});
test('pursuit candidates stand on authored floor, near but not inside the target',()=>{
 const m=new Map([['232,-280',-53],['232,-279',-53],['233,-279',-53],['243,-279',-53]]);
 const a=campApproachCandidates(m,{x:234.5,y:-53,z:-280.5},{x:233.5,y:-52.5625,z:-279.5});
 assert(a.length>0);assert(a.every(q=>m.has(Math.floor(q.x)+','+Math.floor(q.z))));
 assert(a.every(q=>Math.hypot(q.x-233.5,q.y+52.5625,q.z+279.5)>=.85));
});
