import test from 'node:test';import assert from 'node:assert/strict';
import {EAST_WORKSHOP_PLAN as P} from '../behavior_pack/scripts/east_workshop_plan.js';
const key=q=>q.slice(0,3).join(',');
test('workshop physical site preserves exact non-overlapping survey and both isolated circuits',()=>{
 const m=new Map([...P.guards.map(q=>[key(q),q[3]]),...P.edits.map(q=>[key(q),q[4]])]);
 assert.equal(m.size,P.guards.length+P.edits.length);
 for(const q of P.gate)assert.equal(m.get(key(q)),'lanternmap:metal');
 assert.equal(m.get(key(P.lever)),'minecraft:lever');assert.equal(m.get(key(P.panel)),'lanternmap:cistern_intake');assert.equal(m.get(key(P.plate)),'minecraft:stone_pressure_plate');
 for(const [i,q] of P.wires.entries()){assert.equal(m.get(key(P.wires[i])),'minecraft:redstone_wire');assert.equal(m.get(key(P.lamps[i])),'minecraft:redstone_lamp')}
 assert.equal(m.get(key(P.cache)),'lanternmap:cache');
 for(let x=449;x<=460;x++)for(let y=-51;y<=-48;y++)assert.notEqual(m.get(key([x,y,107])),'minecraft:air');
 for(let x=449;x<=460;x++)for(let z=101;z<=112;z++)assert.equal(m.get(key([x,-47,z])),'lanternmap:roof');
});

