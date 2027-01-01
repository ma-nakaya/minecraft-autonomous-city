import test from 'node:test';import assert from 'node:assert/strict';
import {hareFootprint,hareSweep,hareRecoveryCandidates,hareVelocity} from '../behavior_pack/scripts/spring_life_rules.js';
test('hare body and swept path never cross missing corner or different height',()=>{const a=new Map([['0,0',-53],['1,0',-53],['1,1',-53],['2,0',-52]]);
 assert.ok(hareFootprint(a,{x:.5,y:-53,z:.5}));assert.ok(!hareFootprint(a,{x:.5,y:-53,z:.9}));assert.ok(!hareFootprint(a,{x:1.9,y:-53,z:.5}));
 assert.ok(hareSweep(a,{x:.5,y:-53,z:.5},{x:1.5,y:-53,z:.5}));assert.ok(!hareSweep(a,{x:.5,y:-53,z:.5},{x:1.5,y:-53,z:1.5}));
 assert.ok(!hareSweep(a,{x:1.5,y:-53,z:.5},{x:2.5,y:-52,z:.5}));});
test('recovery is bounded same height and velocity never overshoots over eight ticks',()=>{const a=new Map([['1,0',-53],['2,0',-52],['4,0',-53]]);const p={x:.5,y:-53,z:.5};assert.deepEqual(hareRecoveryCandidates(a,p),[{x:1.5,y:-53,z:.5}]);const v=hareVelocity(p,{x:.7,y:-53,z:.5});assert.ok(v.x*8<=.2+1e-8);assert.equal(v.z,0);assert.equal(hareVelocity(p,{x:10,y:-53,z:.5}).x,.06);});
