import {test} from 'node:test';import assert from 'node:assert/strict';
import {waterworkGate,waterworkReceipt,validAction,prove,readEvidence,gateTransition} from '../behavior_pack/scripts/towa_waterwork_rules.js';
const s={who:'a',arrow:true,tick:100},f={targetType:'minecraft:target',plateType:'minecraft:light_weighted_pressure_plate',targetWire:3,plate:1,plateWire:1,gate:['lanternmap:metal','lanternmap:metal'],evidence:'lanternmap:survey_tag'};
test('must have real arrow evidence and simultaneous real redstone inputs; never use a toggle flag',()=>{
 assert.ok(validAction(s,f,109));assert.equal(validAction({...s,arrow:false},f,109),false);assert.equal(validAction(s,f,121),false);
 for(const k of ['targetWire','plate','plateWire'])assert.equal(validAction(s,{...f,[k]:0},109),false);
 assert.equal(validAction(s,{...f,targetType:'minecraft:stone'},109),false);
 const a=waterworkReceipt(undefined,'a'),b=waterworkReceipt(undefined,'b');assert.equal(prove(b,s,f,109),null);assert.equal(prove(a,s,f,109).phase,'proved');
});
test('physical gate receipt and personal evidence read must be separate and durable',()=>{
 const a=prove(waterworkReceipt(undefined,'a'),s,f,109),g=waterworkGate(undefined),opening=gateTransition(g,f,'reserve');
 assert.equal(readEvidence(a,g,f),null);assert.equal(gateTransition(opening,f,'confirm'),null);
 const openF={...f,gate:['minecraft:air','minecraft:air']},done=gateTransition(opening,openF,'confirm');
 assert.equal(readEvidence(waterworkReceipt(undefined,'b'),done,openF),null);const read=readEvidence(a,done,openF);assert.equal(read.phase,'read');
 assert.equal(readEvidence(read,done,openF),null);assert.equal(waterworkReceipt(JSON.stringify(read),'b'),null);assert.equal(waterworkGate(JSON.stringify(done)).phase,'open');
});
