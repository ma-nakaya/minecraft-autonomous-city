import test from 'node:test';
import assert from 'node:assert/strict';
import {presentArrival,presentRecall,summonPresentationStatus} from '../behavior_pack/scripts/summon_presentation.js';
test('arrival and recall presentation use actual locations and do not interfere with failed effects',()=>{
 const base=summonPresentationStatus(),calls=[],p={playSound:(...a)=>calls.push(['sound',...a])},d={spawnParticle:(...a)=>calls.push(['particle',...a])},e={location:{x:2,y:3,z:4},dimension:d,playAnimation:(...a)=>calls.push(['animation',...a])};
 assert.equal(presentArrival(p,e),true);assert.equal(presentRecall(p,d,e.location),true);
 assert.deepEqual(calls.map(x=>x[0]),['animation','particle','sound','particle','sound']);
 assert.equal(calls[1][1],'lanternmap:summon_arrive');assert.deepEqual(calls[3][2],{x:2,y:3.4,z:4});
 assert.equal(presentRecall(p,d,{x:NaN,y:3,z:4}),false);
 const after=summonPresentationStatus();assert.equal(after.arrivals-base.arrivals,1);assert.equal(after.recalls-base.recalls,1);
 assert.equal(presentArrival(p,{...e,playAnimation(){throw Error('unavailable')}}),true);assert.equal(summonPresentationStatus().errors-after.errors,1);
});
