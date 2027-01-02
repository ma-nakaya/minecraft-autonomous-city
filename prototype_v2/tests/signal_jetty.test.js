import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SIGNAL_JETTY as p} from '../behavior_pack/scripts/signal_jetty_plan.js';
import {allowedBefore,startExact} from '../behavior_pack/scripts/exact_site_rules.js';
const key=r=>r.slice(0,3).join(',');
test('weathered jetty uses only surveyed water/air and leaves broken side planks',()=>{
 assert.equal(p.surveyCells,960);assert.equal(p.edits.length,14);assert.equal(p.guards.length,21);
 const rows=new Map(p.edits.map(r=>[key(r),r]));assert.equal(rows.size,14);
 assert.ok(p.edits.every(r=>['minecraft:air','minecraft:water','minecraft:flowing_water'].includes(r[3])));
 for(let x=37;x<=41;x++)assert.equal(rows.get([x,-24,-165].join(','))[4],'lanternmap:beam');
 for(const x of [39,40])assert(!rows.has([x,-24,-164].join(',')));
 const g=new Set(p.guards.map(key));assert.ok([...rows.keys()].every(k=>!g.has(k)));
 assert.equal(p.route.length,7);for(let i=1;i<p.route.length;i++)assert(Math.abs(p.route[i][1]-p.route[i-1][1])<=1);
 const rec=startExact(p);assert(allowedBefore(rec,0,p.edits[0],p.edits[0][3]));assert(!allowedBefore(rec,0,p.edits[0],'lanternmap:cache'));
});
