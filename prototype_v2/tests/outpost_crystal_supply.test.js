import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {OUTPOST_NODES,support,air,harvestAmount,freshNode,nodeTransition} from '../behavior_pack/scripts/forage_rules.js';
import {GROUND_GUARD_OUTPOST as P} from '../behavior_pack/scripts/ground_guard_outpost_plan.js';
const evidence=JSON.parse(readFileSync(new URL('../docs/OUTPOST_CRYSTAL_SURVEY_V1640.json',import.meta.url),'utf8'));
test('new deposits are all measured safe side cells outside paths and buildings',()=>{
 const nodes=OUTPOST_NODES.filter(n=>n.id.startsWith('outpost_crystal_'));assert.equal(nodes.length,4);
 assert.equal(new Set(OUTPOST_NODES.map(n=>n.id)).size,OUTPOST_NODES.length);
 assert.equal(new Set(OUTPOST_NODES.map(n=>[n.pos.x,n.pos.y,n.pos.z].join(','))).size,OUTPOST_NODES.length);
 for(const n of nodes){
  const e=evidence.find(e=>Object.keys(n.pos).every(k=>n.pos[k]===e.q[k]));assert.ok(e);assert.ok(support(e.floor)&&air(e.foot)&&air(e.head));assert.ok(e.neighbors.length>=3);
  assert.ok(!P.paths.flat().some(([x,z])=>Math.hypot(x-n.pos.x,z-n.pos.z)<3));
  assert.ok(!Object.values(P.landmarks).some(b=>n.pos.x>=b[0]&&n.pos.x<=b[3]&&n.pos.z>=b[2]&&n.pos.z<=b[5]));
  assert.equal(n.item,'lanternmap:material_crystal');assert.equal(harvestAmount(n.item),1);
 }
});
