import test from 'node:test';import assert from 'node:assert/strict';
import {windPower,oldGeneration,rewardFinal,POWER_FRESH_TICKS} from '../behavior_pack/scripts/trial_evidence_rules.js';
test('native zero rejects even fresh callback; only unavailable native can use bounded callback',()=>{
 assert.equal(windPower(0,{level:15,tick:100},100),false);assert.equal(windPower(15,{level:0,tick:100},1000),true);assert.equal(windPower(undefined,{level:15,tick:100},100+POWER_FRESH_TICKS),true);assert.equal(windPower(undefined,{level:15,tick:100},101+POWER_FRESH_TICKS),false);assert.equal(windPower(undefined,{level:15,tick:101},100),false);assert.equal(windPower(undefined,null,100),false);assert.equal(windPower(undefined,{level:0,tick:100},100),false)
});
test('only one proven older generation can be retired, no untagged/current/future/ambiguous guardian',()=>{
 assert.equal(oldGeneration(['trial:g2'],3),2);for(const v of [[],['x'],['trial:g3'],['trial:g4'],['trial:g1','trial:g2'],['trial:g999999999999999999999']])assert.equal(oldGeneration(v,3),null)
});
test('reward retry only ends on committed or terminal result',()=>{
 assert.equal(rewardFinal({ok:true}),true);for(const reason of ['evidence_used','max_level'])assert.equal(rewardFinal({ok:false,reason}),true);for(const reason of ['not_owned','not_active','trade_locked','invalid_ledger','save_uncertain'])assert.equal(rewardFinal({ok:false,reason}),false)
});
