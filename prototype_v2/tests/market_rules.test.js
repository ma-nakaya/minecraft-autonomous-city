import test from "node:test";import assert from "node:assert/strict";
import {WOOD,RATION,planTrade,validExchange,inventoryPhase,exchangeWrites} from "../behavior_pack/scripts/market_rules.js";
const wood=n=>({type:WOOD,amount:n}),ration=n=>({type:RATION,amount:n});
test("one material, one ration, single-slot substitution even with no free slot",()=>{
 const slots=[wood(1),{type:"other",amount:64}],p=planTrade(slots,"p");assert.ok(validExchange(p));assert.equal(p.before.length,1);assert.equal(inventoryPhase(p,i=>slots[i]),"before");const writes=exchangeWrites(p,"before");assert.deepEqual(writes,[{slot:0,item:ration(1)}]);slots[0]=writes[0].item;assert.equal(inventoryPhase(p,i=>slots[i]),"after");assert.deepEqual(exchangeWrites(p,"after"),[])
});
test("stacked payment and reward use two exact slots, interrupted payment resumes once",()=>{
 const slots=[wood(4),ration(2),null],p=planTrade(slots,"p");assert.ok(validExchange(p));const w=exchangeWrites(p,"before");assert.equal(w.length,2);slots[w[0].slot]=w[0].item;assert.equal(inventoryPhase(p,i=>slots[i]),"paid");const r=exchangeWrites(p,"paid");assert.equal(r.length,1);slots[r[0].slot]=r[0].item;assert.deepEqual(slots,[wood(3),ration(3),null]);assert.equal(inventoryPhase(p,i=>slots[i]),"after")
});
test("full bag, wrong payment, moved or changed slot are not guessed",()=>{
 assert.equal(planTrade([wood(4),ration(64)],"p"),null);assert.equal(planTrade([ration(1),null],"p"),null);
 const p=planTrade([wood(2),null],"p");assert.equal(inventoryPhase(p,i=>[wood(1),wood(1)][i]),"ambiguous");assert.equal(validExchange({...p,after:[{slot:0,item:wood(1)},{slot:1,item:ration(2)}]}),false)
});
