import test from 'node:test';import assert from 'node:assert/strict';
import {REED_LIFE_PLAN as R} from '../behavior_pack/scripts/reed_life_plan.js';import {GROUND_REED_BASIN as P} from '../behavior_pack/scripts/ground_reed_basin_plan.js';
test('nine measured connected wetland ranges, no overlaps, all slots in the correct habitat',()=>{
 assert.equal(R.surveyed,840);assert.equal(R.clear,796);assert.equal(Object.keys(R.areas).length,9);assert.equal(R.slots.length,19);
 const used=new Set(),wet=new Set(P.wet.map(v=>v.join(','))),deck=new Set(P.deck.map(v=>v.join(','))),road=P.paths.flat();
 for(const a of Object.values(R.areas)){
  const m=new Map(a.cells.map(([x,y,z])=>[[x,z].join(','),y]));const start=[a.anchor[0],a.anchor[2]].join(',');assert.ok(m.has(start));
  for(const [k,y] of m){assert.ok(!used.has(k));used.add(k);if(a.kind==='shallow_fish'){assert.ok(wet.has(k)&&!deck.has(k));assert.equal(y,-56)}else{assert.ok(!wet.has(k)&&!deck.has(k));const [x,z]=k.split(',').map(Number);assert.ok(road.every(([X,Z])=>Math.hypot(X-x,Z-z)>=7))}}
  const q=[start],seen=new Set(q);for(let i=0;i<q.length;i++){const [x,z]=q[i].split(',').map(Number);for(const n of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]].map(v=>v.join(','))){if(seen.has(n)||!m.has(n)||Math.abs(m.get(n)-m.get(q[i]))>1)continue;seen.add(n);q.push(n)}} assert.equal(seen.size,m.size)
 }
 assert.equal(used.size,795);for(const s of R.slots){const a=R.areas[s.habitat];assert.equal(a.kind,s.kind);assert.ok(a.cells.some(v=>v.join(',')===s.spawn.join(',')))}
 assert.equal(R.slots.filter(s=>s.kind==='shallow_fish').length,9);assert.equal(R.slots.filter(s=>s.kind==='shore_frog').length,8);assert.equal(R.slots.filter(s=>s.kind==='territorial').length,2);
});
