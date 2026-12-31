import test from 'node:test';
import assert from 'node:assert/strict';
import {bodyClear,planWalk} from '../behavior_pack/scripts/navigation.js';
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
 assert.match(s,/join\("・"\)\+" \| 名前: 話す内容 \/ 名前: 話題"/);
});
