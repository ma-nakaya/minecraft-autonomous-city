import {test} from 'node:test';
import assert from 'node:assert/strict';
import {REEF_JUMP as p} from '../behavior_pack/scripts/reef_jump_plan.js';
import {exactRecord,startExact,allowedBefore} from '../behavior_pack/scripts/exact_site_rules.js';
const key=(x,y,z)=>[x,y,z].join(',');
test('natural reef rocks are additive to surveyed air/water and retain a jump gap and lower recovery ledge',()=>{
 const by=new Map(p.edits.map(r=>[key(r[0],r[1],r[2]),r]));
 assert.equal(by.size,p.edits.length);assert.equal(p.surveyCells,540);
 assert.equal(p.edits.length,28);assert.ok(p.edits.every(r=>['minecraft:air','minecraft:water','minecraft:flowing_water'].includes(r[3])));
 for(const x of [18,20])assert.equal(by.get(key(x,48,-81))[4],'lanternmap:moss');
 for(const x of [19])for(const y of [47,48])assert.equal(by.has(key(x,y,-81)),false);
 assert.equal(by.get(key(19,47,-80))[4],'lanternmap:stone');
 const guards=new Set(p.guards.map(r=>key(r[0],r[1],r[2])));
 assert.ok([...by.keys()].every(k=>!guards.has(k)));assert.equal(p.guards.length,39);
 assert.equal(exactRecord(undefined,p),null);let rec=startExact(p);assert.equal(allowedBefore(rec,0,p.edits[0],p.edits[0][3]),true);
 assert.equal(allowedBefore(rec,0,p.edits[0],'lanternmap:cache'),false);
});
