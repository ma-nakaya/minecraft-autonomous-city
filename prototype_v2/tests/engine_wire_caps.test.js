import test from 'node:test';
import assert from 'node:assert/strict';
import {ENGINE_WIRE_CAPS as P} from '../behavior_pack/scripts/engine_wire_caps_plan.js';
const key=a=>a.slice(0,3).join(',');
test('final 17 measured wire/source loci retain original native mechanisms',()=>{
 assert.equal(P.edits.length,15);assert.equal(P.dynamicSources.length,8);assert.equal(P.enclosedSources.length,2);
 assert.equal(P.verifiedOldAir.length,0);
 const guards=new Map(P.guards.map(v=>[key(v),v[3]]));
 assert.equal(P.edits.filter(v=>v[4]==='lanternmap:wire_case').length,8);
 assert.equal(P.edits.filter(v=>v[4]==='lanternmap:source_case').length,7);
 for(const v of P.edits){assert.equal(v[3],'minecraft:air');const orig=guards.get(key([v[0],v[1]-1,v[2]]));assert.ok(v[4]==='lanternmap:wire_case'?orig==='minecraft:redstone_wire':['minecraft:redstone_block','lanternmap:stone','minecraft:stone_bricks'].includes(orig))}
 for(const p of P.enclosedSources){assert.equal(guards.get(key(p)),'minecraft:stone_bricks');for(const v of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,-1,0]])assert.ok(['minecraft:stone_bricks','lanternmap:stone'].includes(guards.get(key(p.map((x,i)=>x+v[i])))));assert.equal(guards.get(key([p[0],p[1]+1,p[2]])),'minecraft:redstone_wire')}
});
