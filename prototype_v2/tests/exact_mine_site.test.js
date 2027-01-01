import test from 'node:test';
import assert from 'node:assert/strict';
import {MINE_PLAN as P} from '../behavior_pack/scripts/mine_plan.js';
import {exactRecord,startExact,allowedBefore} from '../behavior_pack/scripts/exact_site_rules.js';
test('mine exact surveyed edits and guards are non-overlapping, original rock carve is bounded',()=>{
 const all=[...P.edits,...P.guards].map(q=>q.slice(0,3).join(','));
 assert.equal(new Set(all).size,all.length);assert.equal(P.rail.length,28);
 for(const q of P.edits.filter(q=>q[4]==='minecraft:air')){assert.equal(q[3],'lanternmap:stone');assert(q[0]>=19&&q[0]<=29&&q[1]>=51&&q[1]<=54)}
 assert(P.edits.every(q=>q[1]>=50&&q[1]<=54));
 assert(P.entrances.every(q=>P.edits.some(v=>q.join()===v.slice(0,3).join()&&v[4]==='minecraft:air')));
 const spawn=P.slots.map(s=>[s.x,s.y,s.z].join());assert.equal(new Set(spawn).size,3);
});
test('exact installer resume verifies previous writes, current reserved cell only, rejects future altered cells',()=>{
 const s=startExact(P);assert.equal(exactRecord(undefined,P),null);assert.equal(exactRecord('{}',P),undefined);
 assert(allowedBefore(null,0,P.edits[0],P.edits[0][3]));assert(!allowedBefore(null,0,P.edits[0],P.edits[0][4]));
 assert(allowedBefore(s,0,P.edits[0],P.edits[0][4]));assert(!allowedBefore(s,1,P.edits[1],P.edits[1][4]));
 assert.equal(exactRecord(JSON.stringify({...s,phase:'complete'}),P),undefined);
 assert.deepEqual(exactRecord(JSON.stringify({...s,phase:'complete',cursor:P.edits.length}),P),{...s,phase:'complete',cursor:P.edits.length});
});
