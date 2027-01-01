import test from 'node:test';
import assert from 'node:assert/strict';
import {villageState,villageOps as op} from '../behavior_pack/scripts/village_rules.js';
import {planTrade,inventoryPhase,exchangeWrites,WOOD,RATION} from '../behavior_pack/scripts/market_rules.js';
const advance=(s,operation,id,tick)=>op.commit(op.reserve(s,operation,id,operation+'-'+(s.seq+1),tick));
test('village barter reserves finite food and wood until exact inventory receipt',()=>{
 let s=villageState(undefined);s=advance(s,'install','system',1);s=advance(s,'harvest','toma',2);s=advance(s,'deliver','toma',3);s=advance(s,'cook','runa',4);
 const slots=[{type:WOOD,amount:2},null],plan=planTrade(slots,'a');assert.ok(plan);
 const reserved=op.reserveTrade(s,'trade-5',5,plan);assert.equal(reserved.stock.meals,2);assert.equal(reserved.pending.next.meals,1);assert.equal(reserved.pending.next.wood,1);assert.equal(op.commit(reserved),null);
 const writes=exchangeWrites(plan,'before');slots[writes[0].slot]=writes[0].item;assert.equal(inventoryPhase(plan,i=>slots[i]),'paid');slots[writes[1].slot]=writes[1].item;assert.equal(inventoryPhase(plan,i=>slots[i]),'after');
 const next=op.commit({...reserved,pending:{...reserved.pending,exchange:{...plan,stage:'inventory_done'}}});assert.equal(next.stock.meals,1);assert.equal(next.stock.wood,1);assert.equal(slots[0].amount,1);assert.equal(slots[1].type,RATION);
 assert.equal(op.reserveTrade(next,'trade-5',6,plan),null);
});
