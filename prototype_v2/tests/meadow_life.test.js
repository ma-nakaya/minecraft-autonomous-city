import test from 'node:test';
import assert from 'node:assert/strict';
import {GROUND_TILE as T} from '../behavior_pack/scripts/ground_tile_plan.js';
import {MEADOW_LIFE_PLAN as M} from '../behavior_pack/scripts/meadow_life_plan.js';
import {MEADOW_NODES, NODES,HIGHLAND_NODES,OUTPOST_NODES} from '../behavior_pack/scripts/forage_rules.js';
const cells=new Map();for(const [x,y,z,X,Y,Z,t] of T.volumes){for(let a=x;a<=X;a++)for(let b=y;b<=Y;b++)for(let c=z;c<=Z;c++)cells.set([a,b,c].join(','),t)}
const at=(x,y,z)=>cells.get([x,y,z].join(','))??'minecraft:air';
test('meadow life inhabits actual authored water and connected level ground without replacing roads',()=>{
 assert.equal(M.id,T.id);assert.equal(M.slots.length,6);const all=new Set();
 for(const a of Object.values(M.areas)){
  for(const [x,y,z] of a.cells){const key=x+','+z;assert.ok(!all.has(key));all.add(key);assert.equal(at(x,y+1,z),'minecraft:air');if(a.kind==='fish')assert.equal(at(x,y,z),'minecraft:water');else{assert.equal(at(x,y,z),'minecraft:air');assert.ok(['lanternmap:ground','lanternmap:moss'].includes(at(x,y-1,z)));}}
 }
 for(const s of M.slots){assert.equal(M.areas[s.habitat].kind,s.kind);assert.ok(M.areas[s.habitat].cells.some(q=>q.join(',')===s.spawn.join(',')));}
 assert.equal(M.slots.filter(s=>s.kind==='fish').length,3);assert.equal(M.slots.filter(s=>s.kind==='hare').length,3);
});
test('optional meadow food nodes are side spots with exact support and safe free headroom',()=>{
 assert.equal(MEADOW_NODES.length,6);assert.equal(new Set([...NODES,...HIGHLAND_NODES,...OUTPOST_NODES,...MEADOW_NODES].map(s=>s.id)).size,NODES.length+HIGHLAND_NODES.length+OUTPOST_NODES.length+MEADOW_NODES.length);
 for(const n of MEADOW_NODES){const {x,y,z}=n.pos;assert.equal(at(x,y-1,z),n.support);assert.ok(['lanternmap:ground','lanternmap:moss'].includes(n.support));assert.equal(at(x,y,z),'minecraft:air');assert.equal(at(x,y+1,z),'minecraft:air');assert.equal(n.item,'lanternmap:orchard_berry');assert.ok(!n.label.includes('\\u'));for(const a of Object.values(M.areas))assert.ok(!a.cells.some(q=>q[0]===x&&q[2]===z));}
});
