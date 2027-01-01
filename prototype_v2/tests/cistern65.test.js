import test from 'node:test';import assert from 'node:assert/strict';import {CISTERN_PLAN as P} from '../behavior_pack/scripts/cistern_plan.js';import {cisternDecision as d,cisternRecord,fresh,flowDecision,FLOW_TIMEOUT_MS} from '../behavior_pack/scripts/cistern_rules.js';import {createHash} from 'node:crypto';
test('guarded actual cistern footprint, separated native circuits and contained flow',()=>{
 const {digest,...body}=P;assert.equal(createHash('sha256').update(JSON.stringify(body)).digest('hex'),digest);
 const edits=new Map(P.edits.map(v=>[v.slice(0,3).join(','),v]));assert.equal(edits.size,P.edits.length);assert.ok(P.guards.every(v=>!edits.has(v.slice(0,3).join(','))));
 for(const q of [P.leverA,P.leverB])assert.equal(edits.get(q.join(','))[4],'minecraft:lever');
 for(const q of [...P.wireA,...P.wireB])assert.equal(edits.get(q.join(','))[4],'minecraft:redstone_wire');
 assert.equal(edits.get(P.source.join(','))[4],'minecraft:water');assert.equal(edits.get(P.dam.join(','))[4],'lanternmap:metal');assert.ok(P.gate.every(q=>edits.get(q.join(','))[4]==='lanternmap:metal'));
});
test('order and deadline require genuine positive output at both circuits',()=>{
 const off={on:false,power:0},on={on:true,power:12},noPower={on:true,power:0};
 assert.equal(d(fresh(),off,on,1,10000),'reset');assert.equal(d(fresh(),on,on,1,10000),'reset');assert.equal(d(fresh(),noPower,off,1,10000),'wait');assert.equal(d(fresh(),on,off,1,10000),'arm');
 const armed={v:1,phase:'armed',due:10001};assert.equal(d(armed,on,noPower,100,10000),'wait');assert.equal(d(armed,on,on,10000,10000),'release');assert.equal(d(armed,on,on,10001,10000),'reset');assert.equal(d(armed,off,on,100,10000),'reset');assert.equal(d(armed,null,on,100,10000),'refuse');assert.equal(cisternRecord('{broken'),null);assert.deepEqual(cisternRecord(JSON.stringify(armed)),armed);
});

test('flow proof is bounded, native, and does not conclude while unobserved',()=>{
 const r={v:1,phase:'opening',due:100+FLOW_TIMEOUT_MS},ctx={loaded:true,clear:true,safe:true,arrived:false};
 assert.equal(flowDecision(r,ctx,100),'wait');assert.equal(flowDecision(r,ctx,r.due),'blocked');assert.equal(flowDecision(r,{...ctx,loaded:false},r.due),'wait');
 assert.equal(flowDecision(r,{...ctx,clear:false,arrived:true},101),'blocked');assert.equal(flowDecision(r,{...ctx,safe:false},101),'blocked');assert.equal(flowDecision(r,{...ctx,arrived:true},101),'finish');
 assert.equal(flowDecision({...r,due:0},ctx,100),'arm_deadline');for(const phase of ['blocked','resetting'])assert.equal(cisternRecord(JSON.stringify({v:1,phase,due:phase==='resetting'?101:0})).phase,phase);
});
