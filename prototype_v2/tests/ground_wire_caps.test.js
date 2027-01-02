import test from 'node:test';
import assert from 'node:assert/strict';
import {GROUND_WIRE_CAPS as P} from '../behavior_pack/scripts/ground_wire_caps_plan.js';
import {readFileSync} from 'node:fs';
const key=a=>a.slice(0,3).join(',');
test('twelve existing wires have only a measured air top cap; spring relay one side; old four air guards explicit',()=>{
 assert.equal(P.edits.length,13);assert.equal(P.verifiedOldAir.length,4);assert.equal(P.dynamicSources.length,2);
 const covers=P.edits.filter(v=>v[4]==='lanternmap:wire_case');
 assert.equal(covers.length,12);
 const guards=new Map(P.guards.map(a=>[key(a),a[3]]));
 for(const v of covers){assert.equal(v[3],'minecraft:air');assert.equal(guards.get(key([v[0],v[1]-1,v[2]])),'minecraft:redstone_wire')}
 const spring=P.edits.find(v=>v[4]==='minecraft:stone_bricks');assert.deepEqual(spring,[618,-56,68,'minecraft:air','minecraft:stone_bricks']);
 const west=[385,-58,119];for(const d of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]])assert.equal(guards.get(key(west.map((v,i)=>v+d[i]))),'lanternmap:beam');
});
