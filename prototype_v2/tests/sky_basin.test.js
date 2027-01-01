import test from 'node:test';
import assert from 'node:assert/strict';
import {BASIN_PLAN as P,BASIN_SHA as SHA} from '../behavior_pack/scripts/sky_basin_plan.js';
import {basinRecord,initialBasin,canEdit,basinDiscovery} from '../behavior_pack/scripts/sky_basin_rules.js';
test('survey plan has disjoint exact cells and no bridge edits; safe stair route',()=>{
 const all=[...P.edits,...P.guards].map(q=>q.slice(0,3).join(','));
 assert.equal(new Set(all).size,all.length);assert.equal(P.steps.length,40);
 assert(P.edits.every(q=>q[2]<24));assert(P.steps.every(q=>P.edits.some(v=>v.slice(0,3).join()===q.join()&&v[4]==='minecraft:stone_brick_stairs'&&v[5].weirdo_direction===2&&!v[5].upside_down_bit)));
 for(const x of [37,38]){const path=P.steps.filter(q=>q[0]===x);assert.equal(path.length,20);for(let i=1;i<path.length;i++){assert.equal(path[i][1],path[i-1][1]-1);assert.equal(path[i][2],path[i-1][2]-1)}}
});
test('water is last and only reserved cells tolerate wet transient',()=>{
 assert.equal(P.water.length,6);assert(P.edits.slice(-6).every(q=>q[4]==='minecraft:water'));
 const s=initialBasin(),w=P.edits.length-6;
 assert.equal(canEdit(null,w,'minecraft:water'),false);assert.equal(canEdit(s,w,'minecraft:water'),false);
 assert(canEdit({...s,cursor:w},w+1,'minecraft:flowing_water'));assert(!canEdit({...s,cursor:w},0,'minecraft:water'));
});
test('digest and progress reject corrupt world data, complete exact',()=>{
 assert.equal(basinRecord(undefined),null);assert.equal(basinRecord('{}'),undefined);
 assert.equal(basinRecord(JSON.stringify({...initialBasin(),digest:'other'})),undefined);
 assert.equal(basinRecord(JSON.stringify({...initialBasin(),phase:'complete'})),undefined);
 assert.deepEqual(basinRecord(JSON.stringify({...initialBasin(),phase:'complete',cursor:P.edits.length})),{v:1,digest:SHA,phase:'complete',cursor:P.edits.length});
});
test('player discovery persists separately',()=>{
 assert.deepEqual(basinDiscovery(undefined,'a'),{v:1,who:'a',found:false});
 assert.deepEqual(basinDiscovery('{"v":1,"who":"a","found":true}','a'),{v:1,who:'a',found:true});
 assert.equal(basinDiscovery('{"v":1,"who":"a","found":true}','b'),null);
});
