import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TOWA_WORKSHOP_DISPATCH as p} from '../behavior_pack/scripts/towa_workshop_dispatch_plan.js';
test('workshop and dispatch add distinct rooms without removing any existing block',()=>{assert.equal(p.edits.length,57);assert.equal(p.guards.length,801);assert.equal(p.walk.length,240);assert.ok(p.edits.every(e=>e[3]==='minecraft:air'&&['lanternmap:beam','lanternmap:plaster'].includes(e[4])));const keys=new Set(p.edits.map(e=>e.slice(0,3).join(',')));assert.equal(keys.size,p.edits.length);assert.ok(p.guards.every(e=>!keys.has(e.slice(0,3).join(','))));for(const room of Object.values(p.proof.rooms)){assert.ok(room.after>=room.before*.9);assert.ok(Object.values(room.furnitureApproaches).every(a=>a.length>=1))}});
