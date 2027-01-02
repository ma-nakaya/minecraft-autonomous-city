import test from 'node:test';
import assert from 'node:assert/strict';
import {huntRecord,huntTag,huntReserve,huntDrop,huntCollect,huntCarry,huntAbort,huntPrepareMeal,huntMealDecision,huntMealDone} from '../behavior_pack/scripts/camp_hunt_rules.js';
const prey={guardGen:1,prey:'h5_2',preyGen:2,at:{x:235.5,y:-53,z:-295.5},now:1000};
const reserve=()=>huntReserve(huntRecord(undefined),prey);
test('physical identity and fail-closed transitions',()=>{
 const r=reserve();assert.equal(huntRecord(JSON.stringify(r)).phase,'reserved');
 assert.equal(huntTag(r),'campfood:1:h5_2:2');
 assert.equal(huntAbort(r,1,1001).phase,'lost');assert.equal(huntReserve(r,prey),null);
 const d=huntDrop(r,'actual-item');assert.equal(huntCollect(d,'other',true,true),null);
 assert.equal(huntCollect(d,'actual-item',false,true),null);assert.equal(huntCollect(d,'actual-item',true,false),null);
 const c=huntCollect(d,'actual-item',true,true);assert.equal(huntAbort(c,1,1001).phase,'lost');assert.equal(huntCarry(c,false),null);
 const carry=huntCarry(c,true);assert.equal(huntAbort(carry,2,1001).phase,'lost');assert.equal(huntAbort(carry,1,181000).phase,'lost');
 assert.equal(huntReserve({...carry,phase:'lost'},prey),null);assert.equal(huntRecord(JSON.stringify({...d,itemId:undefined})),null);
});
test('meal requires verified fire, position, elapsed cooking and exact persistent readback',()=>{
 const c=huntCarry(huntCollect(huntDrop(reserve(),'actual-item'),'actual-item',true,true),true);
 const g={phase:'alive',gen:1,meals:2,lastMeal:900};
 assert.equal(huntPrepareMeal(c,g,2000,false,true,true),null);assert.equal(huntPrepareMeal(c,g,2000,true,false,true),null);assert.equal(huntPrepareMeal(c,g,2000,true,true,false),null);
 const pending=huntPrepareMeal(c,g,2000,true,true,true);
 assert.equal(huntMealDecision(pending,g),'apply');assert.equal(huntMealDone(pending,g),null);
 const g2={...g,meals:3,lastMeal:2000};assert.equal(huntMealDecision(pending,g2),'verified');assert.equal(huntMealDone(pending,g2).phase,'done');
 assert.equal(huntMealDecision(pending,{...g,meals:4,lastMeal:3000}),'conflict');
 assert.equal(huntMealDecision(pending,{...g2,gen:2}),'conflict');
});
