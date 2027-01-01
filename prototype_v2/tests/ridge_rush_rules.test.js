import {test} from 'node:test';import assert from 'node:assert/strict';
import {initialRush,beginRush,rushStep,rushContact,closeFront} from '../behavior_pack/scripts/ridge_rush_rules.js';
const a={x:0,y:0,z:0},p={id:'p',pos:{x:4,y:0,z:0}};
test('charge telegraphs and locks direction, then recovers',()=>{const r=beginRush(10,a,p);assert.deepEqual(r.aim,{x:1,z:0});assert.equal(rushStep(r,33,a,true).kind,'tell');const q=rushStep(r,34,a,true);assert.equal(q.kind,'rush');assert.deepEqual(q.r.aim,r.aim);assert.equal(rushStep(q.r,52,a,true).kind,'recover');});
test('blocked or interrupted charge recovers, never changes direction',()=>{const r=beginRush(10,a,p);assert.equal(rushStep(r,11,a,false).kind,'tell');assert.equal(rushStep(r,12,a,true,true).kind,'recover');assert.equal(rushStep(initialRush(),12,a,true).kind,'idle');});
test('swept actual contact only, side-step and height avoid damage',()=>{const b={x:3,y:0,z:0};assert.equal(rushContact(a,b,{x:1.5,y:0,z:.5}),true);assert.equal(rushContact(a,b,{x:1.5,y:0,z:2}),false);assert.equal(rushContact(a,b,{x:1.5,y:3,z:0}),false);assert.equal(rushContact(a,b,{x:4.5,y:0,z:0}),false);});

test('blocked boundary waits full telegraph and close strike has directional reach',()=>{const r=beginRush(10,a,p);assert.equal(rushStep(r,34,a,false).kind,'recover');assert.equal(closeFront(a,r.aim,{x:1,y:0,z:0}),true);assert.equal(closeFront(a,r.aim,{x:0,y:0,z:1}),false);assert.equal(closeFront(a,r.aim,{x:2,y:0,z:0}),false)});
