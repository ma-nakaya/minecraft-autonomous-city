import test from 'node:test';
import assert from 'node:assert/strict';
import {bodyClear,planWalk,planWalkSteps} from '../behavior_pack/scripts/navigation.js';
import {readFileSync} from 'node:fs';
const floor={getBlock:({y})=>({typeId:y===70?'lanternmap:path':'minecraft:air'})};
test('grid-centre clearance reads one foot/head/floor, not 15 duplicate block calls',()=>{
 let reads=0;const dim={getBlock:p=>{reads++;return floor.getBlock(p)}};
 assert.equal(bodyClear(dim,{x:.5,y:71,z:.5}),true);
 assert.equal(reads,3);
});
test('unknown chunk remains unsafe and cannot turn unloaded block into open passage',()=>{
 const dim={getBlock:p=>p.x>=3?undefined:floor.getBlock(p)};
 assert.equal(bodyClear(dim,{x:3.5,y:71,z:.5}),false);
 assert.equal(planWalk(dim,{x:.5,y:71,z:.5},{x:3.5,y:71,z:.5}),null);
});
test('near-resident action bar uses an ASCII separator, avoiding unsupported full-width space',()=>{
 const s=readFileSync(new URL('../behavior_pack/scripts/main.js',import.meta.url),'utf8');
 assert.match(s,/join\("・"\)\+" \| チャットで会話・手帳で冒険"/);
});

test('long search yields while preserving exact route and unloaded safety',()=>{
 const obstacle={getBlock:p=>p.x===4&&p.z<5&&p.y===71?{typeId:'lanternmap:stone'}:floor.getBlock(p)};
 const from={x:.5,y:71,z:.5},to={x:9.5,y:71,z:.5},g=planWalkSteps(obstacle,from,to,{nodesPerSlice:8});
 let r=g.next(),slices=0;while(!r.done){slices++;r=g.next()}
 assert.ok(slices>1);assert.deepEqual(r.value,planWalk(obstacle,from,to,{nodesPerSlice:8}));assert.ok(r.value?.length);
});
