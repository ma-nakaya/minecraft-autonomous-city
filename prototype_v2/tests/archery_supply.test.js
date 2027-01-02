import test from 'node:test';
import assert from 'node:assert/strict';
import {claimArchery,archeryReceipt,ARCHERY_COOLDOWN} from '../behavior_pack/scripts/archery_supply_rules.js';
const bow={type:'minecraft:bow',amount:1},arrow={type:'minecraft:arrow',amount:8},copy=v=>JSON.parse(JSON.stringify(v));
function fixture(slots=[null,null,null],who='a'){
 let raw,failDone=false,failWrite=false;const out={slots,who,get raw(){return raw},set raw(v){raw=v},set failDone(v){failDone=v},set failWrite(v){failWrite=v}};
 out.claim=(now=0)=>claimArchery({raw,who,now,size:slots.length,read:i=>slots[i],write:(i,v)=>{if(failWrite)return false;slots[i]=copy(v);return true},save:r=>{if(failDone&&r.phase==='done')return false;raw=JSON.stringify(r);return true}});
 return out;
}
test('first kit grants only missing actual bow and arrows; repeat does not duplicate',()=>{const f=fixture();assert.equal(f.claim(),'granted');assert.deepEqual(f.slots,[bow,arrow,null]);const raw=f.raw;assert.equal(f.claim(1),'equipped');assert.equal(f.raw,raw);const g=fixture([bow,null,null]);assert.equal(g.claim(),'granted');assert.deepEqual(g.slots,[bow,arrow,null])});
test('cooldown and missing supply only; repeat after 2 min grants four arrows only',()=>{const f=fixture();f.claim();f.slots[1]=null;assert.equal(f.claim(ARCHERY_COOLDOWN-1),'cooldown');assert.equal(f.claim(ARCHERY_COOLDOWN),'granted');assert.deepEqual(f.slots,[bow,{type:'minecraft:arrow',amount:4},null]);assert.equal(f.claim(ARCHERY_COOLDOWN+1),'equipped')});
test('full bag does not reserve or overwrite, ownership separate',()=>{const f=fixture([{type:'x',amount:1},null]);assert.equal(f.claim(),'full');assert.equal(f.raw,undefined);f.slots[0]=null;assert.equal(f.claim(),'granted');const g=fixture([null,null],'b');g.raw=f.raw;assert.equal(g.claim(),'uncertain');assert.deepEqual(g.slots,[null,null])});
test('done-write failure recovers only exact items, pending missing fails closed',()=>{const f=fixture();f.failDone=true;assert.equal(f.claim(),'pending');assert.equal(archeryReceipt(f.raw,'a').phase,'pending');f.failDone=false;assert.equal(f.claim(1),'recovered');assert.deepEqual(f.slots,[bow,arrow,null]);const g=fixture();g.failDone=true;g.claim();g.slots[1]=null;g.failDone=false;assert.equal(g.claim(1),'uncertain');assert.equal(g.slots[1],null)});
test('failed write and malformed/duplicate reserved slots fail closed',()=>{const f=fixture();f.failWrite=true;assert.equal(f.claim(),'pending');f.failWrite=false;assert.equal(f.claim(1),'uncertain');assert.deepEqual(f.slots,[null,null,null]);assert.equal(archeryReceipt(JSON.stringify({v:1,who:'a',phase:'pending',seq:1,next:5,items:[{...bow,slot:0},{...arrow,slot:0}]}),'a'),null)});
