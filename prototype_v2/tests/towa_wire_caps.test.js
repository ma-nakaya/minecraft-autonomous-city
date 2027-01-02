import test from 'node:test';
import assert from 'node:assert/strict';
import {TOWA_WIRE_CAPS as P} from '../behavior_pack/scripts/towa_wire_caps_plan.js';
import {readFileSync} from 'node:fs';
const key=q=>q.slice(0,3).join(',');
test('only four measured upper air cells, no adjacent walkway or wire changed; three explicit prior-air overlaps',()=>{
 assert.equal(P.edits.length,4);assert.equal(P.verifiedOldAir.length,3);
 const guards=new Map(P.guards.map(a=>[key(a),a[3]]));
 for(const a of P.edits){assert.equal(a[3],'minecraft:air');assert.equal(a[4],'lanternmap:wire_case');assert.equal(guards.get(key([a[0],a[1]-1,a[2]])),'minecraft:redstone_wire')}
 for(const x of P.verifiedOldAir){assert.ok(x.row[3]==='minecraft:air'||x.row[4]==='minecraft:air');assert.ok(P.edits.some(a=>key(a)===key(x.row)))}
});
test('opaque casing geometry spans the wire below, stays inside the same X/Z cell, and is anchored in its own cell',()=>{
 const j=JSON.parse(readFileSync(new URL('../resource_pack/models/blocks/wire_case.geo.json',import.meta.url))),c=j['minecraft:geometry'][0].bones[0].cubes;
 assert.ok(c.every(x=>x.origin[0]>=-8&&x.origin[2]>=-8&&x.origin[0]+x.size[0]<=8&&x.origin[2]+x.size[2]<=8));
 assert.equal(Math.min(...c.map(x=>x.origin[1])),-16);
 assert.ok(c.some(x=>x.origin[1]>=0));
 assert.ok(Math.max(...c.map(x=>x.origin[1]+x.size[1]))+16<=30);
});
