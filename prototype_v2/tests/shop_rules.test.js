import test from "node:test";
import assert from "node:assert/strict";
import {ZONES,fresh,reserve,commit,reserveShop,validate,physical,compare} from "../behavior_pack/scripts/economy_rules.js";
import {SHOP_OPS,shopNext,planShop,shopPhase,balance} from "../behavior_pack/scripts/shop_rules.js";
const z=ZONES[0],apply=(s,op,id,worker)=>commit(reserve(s,z,op,worker,id,100),z);
const initial=()=>apply(apply(apply(apply(fresh(),"install","i","system"),"harvest","h","nagi"),"deliver","d","nagi"),"cook","c","nagi");
function buy(s,op,slots,owner,id){
 const x=planShop(slots,op,owner),r=reserveShop(s,z,op,id,100,x);if(!r)return null;
 assert.equal(commit(r,z),null);
 return commit({...r,pending:{...r.pending,exchange:{...x,stage:"inventory_done"}}},z)
}
test("wood bundle pays coins, real NPC processes wood into finite beam; distinct wallets cannot overspend",()=>{
 let s=initial();assert.equal(shopNext(s.stock,"buyMeal","a"),null);
 s=buy(s,"sellWood",[{type:SHOP_OPS.sellWood.type,amount:4}],"a","sell1");
 assert.equal(balance(s.stock,"a"),2);assert.equal(s.stock.wood,1);assert.equal(balance(s.stock,"b"),0);
 s=apply(s,"woodPick","pick","mitsu");s=apply(s,"woodProcess","process","mitsu");assert.equal(s.stock.parts,1);
 assert.equal(buy(s,"buyBeam",[null],"a","poor"),null);
 s=buy(s,"sellShell",[{type:SHOP_OPS.sellShell.type,amount:1}],"a","shell");assert.equal(balance(s.stock,"a"),5);
 s=buy(s,"buyBeam",[null],"a","beam");assert.equal(balance(s.stock,"a"),2);assert.equal(s.stock.parts,0);
 assert.equal(buy(s,"buyBeam",[null],"a","beam2"),null);
 s=buy(s,"buyMeal",[null],"a","food");assert.equal(s.stock.meals,1);assert.equal(balance(s.stock,"a"),0);
 assert.ok(validate(JSON.parse(JSON.stringify(s)),z));
});
test("exact one slot, strict debit/credit, unrecognized or moved inventory is ambiguous",()=>{
 const wood=SHOP_OPS.sellWood.type,x=planShop([{type:wood,amount:6}],"sellWood","a");
 assert.equal(shopPhase(x,"sellWood",()=>({type:wood,amount:6})),"before");
 assert.equal(shopPhase(x,"sellWood",()=>({type:wood,amount:2})),"after");
 assert.equal(shopPhase(x,"sellWood",()=>({type:wood,amount:1})),"ambiguous");
 assert.equal(planShop([{type:wood,amount:3}],"sellWood","a"),null);
 assert.equal(planShop([{type:SHOP_OPS.buyBeam.type,amount:64}],"buyBeam","a"),null);
 const s=initial(),r=reserveShop(s,z,"sellWood","x",100,x);
 assert.ok(r);assert.equal(reserveShop(r,z,"sellWood","x2",101,x),null);
 assert.equal(validate({...r,pending:{...r.pending,next:{...r.pending.next,wallets:{"p:a":200}}}},z),false);
 assert.equal(validate({...s,stock:{...s.stock,wallets:{"p:a":-1},shells:0}},z),false);
 assert.equal(validate({...s,stock:{...s.stock,wallets:{},shells:13}},z),false);
 assert.equal(reserveShop(s,ZONES[1],"sellWood","x",100,x),null);
});
test('shared branch uses finite bundles and cannot resell for profit',()=>{
 let s=initial();
 s=buy(s,'sellWood',[{type:SHOP_OPS.sellWood.type,amount:4}],'a','wood');assert.equal(balance(s.stock,'a'),2);assert.equal(s.stock.wood,1);
 s=buy(s,'sellShell',[{type:SHOP_OPS.sellShell.type,amount:1}],'a','shell');assert.equal(balance(s.stock,'a'),5);
 assert.equal(shopNext(s.stock,'buyWood','b'),null);
 s=buy(s,'buyWood',[null],'a','purchase');assert.equal(s.stock.wood,0);assert.equal(balance(s.stock,'a'),2);
 assert.equal(shopNext(s.stock,'buyWood','a'),null);assert.equal(shopNext(s.stock,'buyShell','a'),null);
 s=buy(s,'sellWood',[{type:SHOP_OPS.sellWood.type,amount:4}],'a','resell');assert.equal(balance(s.stock,'a'),4);assert.equal(s.stock.wood,1);
 s=buy(s,'buyShell',[null],'a','purchaseShell');assert.equal(s.stock.shells,0);assert.equal(balance(s.stock,'a'),0);
 assert.ok(validate(s,z));
});
