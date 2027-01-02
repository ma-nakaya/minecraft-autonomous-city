import test from 'node:test';
import assert from 'node:assert/strict';
import {ROUTE_WIRE_CAPS as P} from '../behavior_pack/scripts/route_wire_caps_plan.js';
import {readFileSync} from 'node:fs';
const key=a=>a.slice(0,3).join(',');
test('route casing nine wire cells and one full-height source are separate measured air edits',()=>{
 assert.equal(P.edits.length,10);assert.equal(P.verifiedOldAir.length,2);assert.equal(P.dynamicSources.length,1);
 const guards=new Map(P.guards.map(v=>[key(v),v[3]]));
 for(const v of P.edits){assert.equal(v[3],'minecraft:air');assert.equal(guards.get(key([v[0],v[1]-1,v[2]])),v[4]==='lanternmap:wire_case'?'minecraft:redstone_wire':'minecraft:stone_bricks')}
 const source=P.edits.find(v=>v[4]==='lanternmap:source_case');assert.deepEqual(source,[270,-53,-319,'minecraft:air','lanternmap:source_case']);
 const g=JSON.parse(readFileSync(new URL('../resource_pack/models/blocks/source_case.geo.json',import.meta.url),'utf8'))['minecraft:geometry'][0].bones[0].cubes[0];
 assert.deepEqual(g.origin,[-8.25,-16.25,-8.25]);assert.deepEqual(g.size,[16.5,17.25,16.5]);assert.ok(g.size.every(v=>v<=30));assert.ok(g.origin[1]+g.size[1]>0);
});
