import test from "node:test";
import assert from "node:assert/strict";
import {expeditionIntent,expeditionSite,expeditionWilling,validExpedition,expeditionStep} from "../behavior_pack/scripts/expedition_rules.js";
const origin={x:0.5,y:71,z:8.5},dest={x:2.5,y:71,z:17.5},a={v:1,side:"west",origin,phase:"follow",reached:false,reason:""};
test("explicit invitation excludes negative; choose verified nearby real site",()=>{
 assert.ok(expeditionIntent("一緒に冒険に行こう"));assert.ok(expeditionIntent("一緒に探索しよう"));assert.ok(!expeditionIntent("冒険に行かない"));assert.ok(!expeditionIntent("案内して"));
 assert.equal(expeditionSite({streetShelter:{position:dest}},origin),"streetShelter");assert.equal(expeditionSite({streetShelter:{position:origin}},origin),null);
});
test("needs, real cargo, work, night and sleep prevent an invitation",()=>{
 const s={needs:{fatigue:.2,hunger:.2},action:null};
 assert.ok(expeditionWilling(s,{tod:3000}));assert.ok(!expeditionWilling(s,{tod:13000}));assert.ok(!expeditionWilling(s,{tod:3000,cargo:1}));assert.ok(!expeditionWilling(s,{tod:3000,working:true}));
 assert.ok(!expeditionWilling({...s,needs:{fatigue:.9,hunger:.2}},{tod:3000}));
});
test("follow, wait, actual visit, safe return; never confirm a missing participant",()=>{
 assert.ok(validExpedition(a));const ctx={a,npc:origin,player:{x:0.5,y:71,z:12.5},dest,tick:10};
 assert.equal(expeditionStep(ctx).kind,"follow");assert.equal(expeditionStep({...ctx,player:origin}).kind,"stay");
 assert.equal(expeditionStep({...ctx,player:{x:0.5,y:71,z:18.5}}).kind,"wait");
 assert.equal(expeditionStep({...ctx,player:null}).kind,"return");assert.equal(expeditionStep({...ctx,npc:dest,player:dest}).kind,"reached");
 assert.equal(expeditionStep({...ctx,a:{...a,phase:"return"},player:null}).kind,"returned");
 assert.equal(expeditionStep({...ctx,a:{...a,phase:"return"},npc:dest,player:null}).kind,"return");
 assert.equal(expeditionStep({...ctx,danger:()=>true}).kind,"stop");
});
