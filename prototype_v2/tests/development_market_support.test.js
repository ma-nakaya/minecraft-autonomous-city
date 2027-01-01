import test from 'node:test';import assert from 'node:assert/strict';
import {matches,ALL_SUPPORT} from '../behavior_pack/scripts/development_rules.js';
test('v034 market path counts as support at only two surveyed stock cells',()=>{
 const cells=ALL_SUPPORT.filter(c=>c.y===70&&c.z===4&&[-10,-9].includes(c.x));
 assert.equal(cells.length,2);assert(matches(cells,()=> 'lanternmap:path'));
 assert(!matches(cells,()=>null));assert(!matches(cells,()=> 'minecraft:air'));
 assert(!matches([{x:-8,y:70,z:4,type:'lanternmap:ground'}],()=> 'lanternmap:path'));
 assert(!matches([{x:-10,y:71,z:4,type:'minecraft:air'}],()=> 'lanternmap:path'));
 assert(!matches([{x:-10,y:70,z:4,type:'lanternmap:stone'}],()=> 'lanternmap:path'));
});
