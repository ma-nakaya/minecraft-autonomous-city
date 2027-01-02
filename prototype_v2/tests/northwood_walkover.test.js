import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NORTHWOOD_WALKOVER as p} from '../behavior_pack/scripts/northwood_walkover_plan.js';
import {ROUTE_WIRE_CAPS as old} from '../behavior_pack/scripts/route_wire_caps_plan.js';
import {walkoverReady,walkoverExpected,northwoodGuard} from '../behavior_pack/scripts/northwood_walkover_rules.js';
import {clearAt} from '../behavior_pack/scripts/navigation.js';
const done=plan=>JSON.stringify({v:1,digest:plan.digest,phase:'complete',cursor:plan.edits.length});
const o=done(old),n=done(p),q=[273,-53,-323,'minecraft:air'],edit=old.edits.find(e=>e[0]===273&&e[1]===-53&&e[2]===-323);
test('single intentional replacement preserves the old cap ledger and exact guard logic',()=>{
 assert.deepEqual(p.edits,[[273,-53,-323,'lanternmap:wire_case','lanternmap:wire_walkover']]);assert.equal(walkoverExpected(o,undefined,edit),'lanternmap:wire_case');assert.equal(walkoverExpected(o,n,edit),'lanternmap:wire_walkover');
 assert(northwoodGuard(o,undefined,q,'lanternmap:wire_case'));assert(!northwoodGuard(o,undefined,q,'lanternmap:wire_walkover'));assert(northwoodGuard(o,n,q,'lanternmap:wire_walkover'));assert(!northwoodGuard(o,n,q,'minecraft:air'));assert(!walkoverReady(undefined,n));assert(!walkoverReady(o,'{"phase":"complete"}'));
 for(const e of old.edits.filter(e=>e!==edit))assert.equal(walkoverExpected(o,n,e),e[4]);
});
test('crossing headspace is clear only for walkover, with wire and solid floor retained',()=>{
 const fake=t=>({getBlock:({y})=>({typeId:y===-53?t:y===-54?'minecraft:redstone_wire':y===-55?'minecraft:stone_bricks':'minecraft:air'})});const loc={x:273,y:-54,z:-323};assert(!clearAt(fake('lanternmap:wire_case'),loc));assert(clearAt(fake('lanternmap:wire_walkover'),loc));
 const block=JSON.parse(readFileSync(new URL('../behavior_pack/blocks/wire_walkover.json',import.meta.url),'utf8'))['minecraft:block'];assert.equal(block.components['minecraft:collision_box'],false);assert.equal(block.components['minecraft:selection_box'],false);
 const geo=JSON.parse(readFileSync(new URL('../resource_pack/models/blocks/wire_walkover.geo.json',import.meta.url),'utf8'))['minecraft:geometry'][0].bones[0].cubes[0];assert.deepEqual(geo.origin,[-8,-16,-8]);assert.deepEqual(geo.size,[16,2,16]);
});

test('only the noncolliding authored marker in the northwood doorway is accepted by navigation',()=>{const d={getBlock:({y})=>({typeId:y===-54?'lanternmap:survey_tag':y===-53?'minecraft:air':'lanternmap:stone'})};assert(clearAt(d,{x:272,y:-54,z:-323}));assert(!clearAt(d,{x:271,y:-54,z:-323}));});
