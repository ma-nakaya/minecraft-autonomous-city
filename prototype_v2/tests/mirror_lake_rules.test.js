import {test} from 'node:test';import assert from 'node:assert/strict';
import {lakeBody,lakeSweep,underwaterTarget,lakeGoals,shellTransition,relicRecord} from '../behavior_pack/scripts/mirror_lake_rules.js';
const key=p=>[Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)].join(',');
test('swimming requires its entire footprint in actual loaded water',()=>{
 const a=new Set(['0,-58,0','1,-58,0','2,-58,0','1,-57,0']),r=p=>a.has(key(p))?'minecraft:water':null;
 assert(lakeBody(a,{x:.5,y:-57.7,z:.5},r));
 assert(!lakeBody(a,{x:.05,y:-57.7,z:.5},r,.25));
 assert(!lakeBody(a,{x:.5,y:-56.7,z:.5},r));
 const clear=p=>lakeBody(a,p,r);
 assert(lakeSweep({x:.5,y:-57.7,z:.5},{x:2.5,y:-57.7,z:.5},clear));
 assert(!lakeSweep({x:.5,y:-57.7,z:.5},{x:3.5,y:-57.7,z:.5},clear));
});
test('underwater discovery requires actual submerged head, clear water and distance',()=>{
 const n={x:0,y:-60,z:0},read=p=>p.y>=-59&&p.y< -55?'minecraft:water':'minecraft:stone';
 assert(underwaterTarget({x:.5,y:-57,z:.5},n,read));
 assert(!underwaterTarget({x:.5,y:-54,z:.5},n,read));
 assert(!underwaterTarget({x:10,y:-57,z:.5},n,read));
 assert(!underwaterTarget({x:.5,y:-57,z:.5},n,p=>Math.floor(p.y)===-58?'minecraft:stone':read(p)));
});
test('shell node cannot conjure missing ready resource or regrow before time; relic owner is exact',()=>{
 const a='ripe',b='bare';assert.equal(shellTransition({phase:'ready'},b,a,b,100,true),'blocked');
 assert.equal(shellTransition({phase:'cooldown',due:200},b,a,b,199,true),'wait');
 assert.equal(shellTransition({phase:'cooldown',due:200},b,a,b,200,false),'wait');
 assert.equal(shellTransition({phase:'cooldown',due:200},b,a,b,200,true),'regrow');
 assert.equal(shellTransition({phase:'cooldown',due:200},a,a,b,200,true),'confirm');
 assert.equal(relicRecord(undefined,'a').phase,'new');assert.equal(relicRecord('{"v":1,"who":"a","phase":"pending","slot":0}','b'),null)
});
test('school goals stay in real water and avoid close group members',()=>{
 const a=new Set();for(let x=0;x<4;x++)for(let z=0;z<4;z++)a.add([x,-58,z].join(','));
 const read=p=>a.has(key(p))?'minecraft:water':null,clear=p=>lakeBody(a,p,read);
 const g=lakeGoals(a,{x:1.5,y:-57.7,z:1.5},clear,[{x:2.5,y:-57.7,z:1.5}]);
 assert(g.length);assert(g.every(q=>clear(q)&&Math.hypot(q.x-2.5,q.y+57.7,q.z-1.5)>=.85));
});
import {MIRROR_LAKE as P} from '../behavior_pack/scripts/mirror_lake_plan.js';
import {GROUND_NORTHWOOD as old} from '../behavior_pack/scripts/ground_northwood_plan.js';
import {readFileSync} from 'node:fs';
test('lake deepening protects the entire old surface and bedrock and has an actual sealed water floor',()=>{
 const water=new Set(P.guards.filter(a=>a[1]===-56&&a[3]==='minecraft:water').map(a=>a.slice(0,3).join(',')));
 assert.equal(water.size,1176);assert(old.lake.every(([x,z])=>water.has([x,-56,z].join(','))));
 const edits=new Map(P.edits.map(a=>[a.slice(0,3).join(','),a]));assert.equal(edits.size,P.edits.length);
 assert(P.edits.every(a=>a[1]>=-61&&a[1]<-56&&a[3]!=='minecraft:bedrock'));
 assert(P.guards.every(a=>!edits.has(a.slice(0,3).join(','))));
 assert.equal(Object.values(P.depthCounts).reduce((a,b)=>a+b,0),1176);assert(P.depthCounts['1']>300&&P.depthCounts['5']>0);
 assert(P.shells.every(n=>edits.get([n.x,n.y,n.z].join(','))[4]==='lanternmap:lake_shell_ripe'&&edits.get([n.x,n.y+1,n.z].join(','))[4]==='minecraft:water'));
 assert.equal(edits.get([P.relic.x,P.relic.y,P.relic.z].join(','))[4],'lanternmap:lake_relic');
 for(const h of Object.values(P.habitats))assert(h.cells.every(q=>edits.get(q.join(','))?.[4]==='minecraft:water'));
 assert.equal(new Set(P.slots.map(s=>s.spawn.join(','))).size,P.slots.length);
});
test('pearl shells have a balanced native herbal alternate for underwater exploration',()=>{
 const r=JSON.parse(readFileSync(new URL('../behavior_pack/recipes/lake_breathing_elixir.json',import.meta.url),'utf8'))['minecraft:recipe_shapeless'];
 assert.deepEqual(r.tags,['lanternmap_alchemy']);
 assert.deepEqual(r.ingredients.map(v=>v.item),['lanternmap:lake_shell','lanternmap:lake_shell','lanternmap:north_petals']);
 assert.equal(r.result.item,'lanternmap:breathing_elixir');
});
import {lakeNaturalFoundation} from '../behavior_pack/scripts/mirror_lake_rules.js';
test('only natural subsurface grass/dirt decay is interchangeable, not arbitrary block conflicts',()=>{
 assert(lakeNaturalFoundation([289,-61,-294,'minecraft:grass_block'],'minecraft:dirt'));
 assert(lakeNaturalFoundation([289,-61,-294,'minecraft:dirt'],'minecraft:grass_block'));
 assert(!lakeNaturalFoundation([289,-61,-294,'minecraft:grass_block'],'lanternmap:beam'));
 assert(!lakeNaturalFoundation([289,-60,-294,'minecraft:grass_block'],'minecraft:dirt'));
 assert(!lakeNaturalFoundation([289,-61,-294,'minecraft:bedrock'],'minecraft:dirt'));
});
test('irregular lakebed has separate deepest pockets and safe one-block cardinal slopes',()=>{
 const d=new Map(P.guards.filter(a=>a[1]===-56&&a[3]==='minecraft:water').map(a=>[a[0]+','+a[2],1]));
 for(const a of P.edits)if(a[4]==='minecraft:water'){const k=a[0]+','+a[2];d.set(k,Math.max(d.get(k)??1,-55-a[1]))}
 const deep=new Set([...d].filter(([,v])=>v===5).map(([k])=>k)),sizes=[];
 for(const [k,v] of d){const [x,z]=k.split(',').map(Number);for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]])assert(Math.abs(v-(d.get(a+','+b)??1))<=1)}
 while(deep.size){const q=[deep.values().next().value];deep.delete(q[0]);let n=0;while(q.length){const [x,z]=q.pop().split(',').map(Number);n++;for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){const k=a+','+b;if(deep.delete(k))q.push(k)}}sizes.push(n)}
 assert(sizes.filter(n=>n>=20).length>=2);assert.equal(sizes.reduce((a,b)=>a+b,0),P.depthCounts['5']);
});
