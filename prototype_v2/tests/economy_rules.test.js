import test from "node:test";
import assert from "node:assert/strict";
import {ZONES,fresh,validate,allowed,reserve,commit,physical,compare,receipt,REGEN,settleMealReceipt} from "../behavior_pack/scripts/economy_rules.js";
const z=ZONES[0],apply=(s,op,id,worker,tick=100)=>commit(reserve(s,z,op,worker,id,tick),z);
test("finite farm to cook and meal pickup; role, capacity, no duplicate",()=>{
 let s=apply(fresh(),"install","i","system");s=apply(s,"harvest","h","nagi");assert.equal(s.stock.carried,2);assert.equal(s.stock.crop,0);
 assert.equal(allowed(s,z,"harvest","nagi",101),false);assert.equal(allowed(s,z,"deliver","mitsu",101),false);assert.equal(allowed(s,z,"cook","nagi",101),false);
 s=apply(s,"deliver","d","nagi");assert.equal(s.stock.grain,2);assert.equal(s.stock.carried,0);s=apply(s,"cook","c","nagi");assert.equal(s.stock.meals,2);assert.equal(s.stock.grain,1);s=apply(s,"collect","m","mitsu");assert.equal(s.stock.meals,1);
 assert.ok(receipt(s,z,"collect","mitsu","m"));assert.equal(reserve(s,z,"collect","mitsu","m",110),null);assert.equal(allowed(s,z,"regrow","system",100+REGEN-1),false);s=apply(s,"regrow","r","system",100+REGEN);assert.equal(s.stock.crop,1);assert.ok(validate(s,z))
});
test("reservation recovers only with exact physical evidence; physical change conflict and unloaded distinguish",()=>{
 let s=apply(fresh(),"install","i","system"),r=reserve(s,z,"harvest","nagi","h",100);
 const read=stock=>p=>physical(z,stock).find(c=>c.pos===p)?.type;
 assert.equal(compare(z,r,read(s.stock)),"reserved");assert.equal(compare(z,r,read(r.pending.next)),"committable");assert.equal(compare(z,r,()=>null),"unloaded");assert.equal(compare(z,r,()=>"lanternmap:stone"),"changed");
 assert.equal(validate({...r,pending:{...r.pending,next:{...r.pending.next,carried:1}}},z),false);
});
test("two shores are independently bounded; cannot obtain negative stock or prepare meals on wrong shore",()=>{
 let s=apply(fresh(),"install","i","system");assert.equal(reserve(s,z,"collect","yuno","x",100),null);assert.equal(reserve(s,z,"collect","mitsu","x",100),null);
 const east=ZONES[1];let t=commit(reserve(fresh(),east,"install","system","i",100),east);assert.equal(allowed(t,east,"harvest","nagi",100),false);assert.equal(allowed(t,east,"harvest","yuno",100),true);
});

test("cumulative receipt is applied to persisted person once, even after restart",()=>{
 const p={stock:{meal:0}};assert.ok(settleMealReceipt(p,1));assert.equal(p.stock.meal,1);const restored=JSON.parse(JSON.stringify(p));assert.equal(settleMealReceipt(restored,1),false);assert.equal(restored.stock.meal,1);restored.stock.meal=0;assert.ok(settleMealReceipt(restored,2));assert.equal(restored.stock.meal,1);assert.equal(settleMealReceipt(restored,1),false);
});

import {planTrade,WOOD,RATION} from "../behavior_pack/scripts/market_rules.js";
import {reserveTrade,migrateMarket} from "../behavior_pack/scripts/economy_rules.js";
test("trade reserves one actual communal meal and adds one wood only after inventory receipt",()=>{
 let s=apply(fresh(),"install","i","system");s=apply(s,"harvest","h","nagi");s=apply(s,"deliver","d","nagi");s=apply(s,"cook","c","nagi");
 const plan=planTrade([{type:WOOD,amount:1}],"a");let pending=reserveTrade(s,z,"trade",100,plan);assert.ok(pending);assert.equal(commit(pending,z),null);assert.equal(reserveTrade(pending,z,"other",100,plan),null);
 pending={...pending,pending:{...pending.pending,exchange:{...plan,stage:"inventory_done"}}};s=commit(pending,z);assert.equal(s.stock.meals,1);assert.equal(s.stock.wood,1);assert.ok(receipt(s,z,"trade","player","trade"));assert.equal(reserveTrade(s,z,"trade",100,plan),null);
 s=apply(s,"woodPick","pick","mitsu");assert.equal(s.stock.wood,0);assert.equal(s.stock.woodCarry,1);s=apply(s,"woodProcess","process","mitsu");assert.equal(s.stock.woodCarry,0);assert.equal(s.stock.parts,1);
});
test("existing v0.10 stock is migrated with zero wood and no change to old meal counts",()=>{
 let s=apply(fresh(),"install","i","system");const {wood,woodCarry,parts,...old}=s.stock;const m=migrateMarket({...s,stock:old});assert.ok(validate(m,z));assert.deepEqual(m.stock,s.stock);
});
test("partial physical write is distinguishable from unrelated block alteration",()=>{
 const s=fresh(),r=reserve(s,z,"install","system","i",100),before=physical(z,s.stock),after=physical(z,r.pending.next);
 assert.equal(compare(z,r,p=>p===after[0].pos?after[0].type:before.find(c=>c.pos===p).type),"partial");
 assert.equal(compare(z,r,p=>p===after[0].pos?"lanternmap:stone":before.find(c=>c.pos===p).type),"changed");
});
