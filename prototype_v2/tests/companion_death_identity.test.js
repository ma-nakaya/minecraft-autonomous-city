import test from 'node:test';import assert from 'node:assert/strict';
import {resolveCompanionDeath as r} from '../behavior_pack/scripts/companion_death_identity.js';
test('native late death event resolves recently observed identity without using unrelated or expired snapshots',()=>{
 const a={id:'s1',entityId:'old',ownerName:'A',gen:2,expires:61000};
 assert.deepEqual(r('old',undefined,undefined,a,1000),{id:'s1',actual:a});
 assert.equal(r('wrong',undefined,undefined,a,1000),null);assert.equal(r('old','s2',undefined,a,1000),null);
 assert.equal(r('old',undefined,undefined,a,62000),null);assert.equal(r('old',undefined,undefined,undefined,1000),null);
 const newer={id:'s1',entityId:'new',gen:3};assert.equal(r('old','s1',newer,undefined,1000),null);
});
