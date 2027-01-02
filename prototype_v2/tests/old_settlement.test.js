import {test} from 'node:test';
import assert from 'node:assert/strict';
import {oldSettlementReceipt as receipt,oldSettlementTransition as step,oldSettlementWitness as witness} from '../behavior_pack/scripts/old_settlement_rules.js';
import {OLD_SETTLEMENT_ROOMS as p} from '../behavior_pack/scripts/old_settlement_rooms_plan.js';
import {VALLEY_GROVE as g} from '../behavior_pack/scripts/valley_grove_plan.js';
import {VALLEY_WIND as w} from '../behavior_pack/scripts/valley_wind_plan.js';
import {HOME_INTERIOR_PLAN as h} from '../behavior_pack/scripts/home_interior_plan.js';
const j=JSON.stringify, key=q=>q.slice(0,3).join(',');
test('old settlement receipts require personal physical observation and report',()=>{
 const a=receipt(undefined,'a');assert.equal(a.phase,'new');assert.equal(step(a,'read',false),null);assert.equal(step(a,'report',true),null);
 const read=step(a,'read',true);assert.equal(read.phase,'read');assert.equal(receipt(j(read),'b'),null);assert.equal(step(read,'read',true),null);assert.equal(step(read,'report',false),null);
 const reported=step(read,'report',true);assert.equal(reported.phase,'reported');assert.equal(step(reported,'report',true),null);assert.equal(receipt(j(reported),'a').phase,'reported');assert.equal(receipt('bad','a'),null);
 assert.equal(witness(j({v:1,who:'a',fact:'old-settlement-duty-book'})).who,'a');assert.equal(witness(j({v:1,who:'a',fact:'invented'})),null);
});
test('old settlement plan keeps all prior exact cells and access lanes separate',()=>{
 const old=new Set([...h.edits,...h.guards].map(x=>[x.p.x,x.p.y,x.p.z].join(',')));for(const x of [...g.edits,...g.guards,...w.edits,...w.guards])old.add(key(x));
 assert.equal(p.edits.length,51);assert.equal(new Set(p.edits.map(key)).size,51);assert.ok(p.edits.every(x=>x[3]==='minecraft:air'&&!old.has(key(x))));
 const edits=new Set(p.edits.map(key));assert.ok(p.guards.every(x=>!edits.has(key(x))));assert.ok(p.walk.every(x=>!edits.has(key(x))&&!edits.has(key([x[0],x[1]+1,x[2]]))));
 assert.equal(p.proof.rooms.yuno.after,152);assert.equal(p.proof.rooms.abandoned_house.after,47);assert.equal(p.proof.rooms.public_workshop.after,64);
 assert.equal(p.edits.find(x=>key(x)===key(p.record))[4],'lanternmap:survey_tag');assert.equal(p.edits.find(x=>key(x)===key(p.bench))[4],'lanternmap:home_artisan_bench');
});
