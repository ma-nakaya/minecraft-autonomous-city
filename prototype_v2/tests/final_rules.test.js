import test from 'node:test';
import assert from 'node:assert/strict';
import {finalKey,finalRead,finalAdvance,shotProof,latchedProof,entryProof,phaseForHP,shieldWindow,preHurtHealth,damageAllowance,finishProof,completionMode,pulseHit} from '../behavior_pack/scripts/final_rules.js';
import {GROUND_FINAL_ENGINE as P} from '../behavior_pack/scripts/ground_final_engine_plan.js';
test('personal finale never completes just by entering the area or a shared flag',()=>{
 let s=finalRead(undefined,'A');assert.equal(finalAdvance(s,'entry',false),null);s=finalAdvance(s,'entry',true);
 assert.equal(finalAdvance(s,'finished',true,1),null);assert.equal(finalAdvance(s,'challenge',true,0),null);
 s=finalAdvance(s,'challenge',true,3);assert.equal(finalAdvance(s,'finished',true,2),null);
 s=finalAdvance(s,'finished',true,3,true);assert.equal(s.participated,true);assert.equal(finalRead(JSON.stringify(s),'B'),null);assert.notEqual(finalKey('A'),finalKey('B'));assert.equal(finalAdvance(s,'memorial',true,3).phase,'memorial');
});
test('entry requires the two real latched relays and native plate signal and verified holder',()=>{
 const signal={target:'minecraft:target',wire:8,lamp:'minecraft:lit_redstone_lamp',nativeArrow:true,eligible:true};assert.equal(shotProof(signal),true);assert.equal(shotProof({...signal,wire:0}),false);assert.equal(shotProof({...signal,nativeArrow:false}),false);
 const l={relay:'minecraft:redstone_block',lamp:'minecraft:lit_redstone_lamp'},q={north:l,south:l,plate:'minecraft:stone_pressure_plate',plateWire:15,plateRelay:'minecraft:redstone_block',plateLamp:'minecraft:lit_redstone_lamp',holder:true};
 assert.equal(entryProof(q),true);for(const bad of [{holder:false},{plateWire:0},{south:{...l,relay:'lanternmap:stone'}},{plate:'minecraft:air'},{north:null}])assert.equal(entryProof({...q,...bad}),false);
});
test('boss HP phases, physical shield interval, no phase skipping or blocked hits',()=>{
 assert.equal(phaseForHP(96),0);assert.equal(phaseForHP(64),1);assert.equal(phaseForHP(32),2);assert.equal(phaseForHP(0),null);
 assert.equal(damageAllowance(66,8,true),2);assert.equal(damageAllowance(33,4,true),1);assert.equal(damageAllowance(3,8,true),3);assert.equal(damageAllowance(96,8,false),0);
 assert.equal(shieldWindow({hp:65,phase:0,latched:true,now:5,until:6}),true);assert.equal(shieldWindow({hp:64,phase:0,latched:true,now:5,until:6}),false);assert.equal(shieldWindow({hp:65,phase:0,latched:true,now:9,until:6}),false);
});
test('finish needs actual death and engine shutoff, physical exit and personal contribution or witnessed aftermath',()=>{
 const v={nativeDeath:true,verifiedIdentity:true,health:0,engineRelay:'lanternmap:metal',engineLamp:'minecraft:redstone_lamp',exitTypes:Array(9).fill('minecraft:air')};assert.equal(finishProof(v),true);
 for(const bad of [{nativeDeath:false},{verifiedIdentity:false},{health:1},{engineRelay:'minecraft:redstone_block'},{engineLamp:'minecraft:lit_redstone_lamp'},{exitTypes:Array(9).fill('lanternmap:metal')}])assert.equal(finishProof({...v,...bad}),false);
 assert.equal(completionMode({eligible:true,physical:true,contributed:true}), 'battle');assert.equal(completionMode({eligible:true,physical:true,witnessed:true}),'aftermath');assert.equal(completionMode({eligible:true,physical:true}),null);
 assert.equal(pulseHit({distance:8,covered:true}),0);assert.equal(pulseHit({distance:8,covered:false,equipped:'lanternmap:roadguard_coat'}),5);assert.equal(pulseHit({distance:8,covered:false}),8);
});
test('five independent native target/wire/lamp sets, two physical gates, safe return and final engine',()=>{
 const t=a=>P.volumes.find(v=>a[0]>=v[0]&&a[0]<=v[3]&&a[1]>=v[1]&&a[1]<=v[4]&&a[2]>=v[2]&&a[2]<=v[5])?.[6];
 assert.equal(P.columns,5120);assert.equal(P.gate.length,9);assert.equal(P.battleGate.length,9);assert.equal(P.exitGate.length,9);
 for(const n of ['north','south','shield_a','shield_b','shield_c'])for(const [k,v] of Object.entries({target:'minecraft:target',wire:'minecraft:redstone_wire',lamp:'minecraft:redstone_lamp',relay:'lanternmap:stone'}))assert.equal(t(P.objects[n+'_'+k]),v);
 assert.ok(P.battleGate.every(a=>t(a)===undefined));assert.ok(P.gate.every(a=>t(a)==='lanternmap:metal'));assert.ok(P.exitGate.every(a=>t(a)==='lanternmap:metal'));assert.equal(t(P.objects.engine_relay),'minecraft:redstone_block');
});
import {staffDamage} from '../behavior_pack/scripts/staff_rules.js';
import fs from 'node:fs';
test('crafted late weapon adds one damage without changing the starter staff values',()=>{
 assert.equal(staffDamage('lanternmap:branch_staff'),2);assert.equal(staffDamage('lanternmap:guard_staff'),2);assert.equal(staffDamage('lanternmap:roadguard_spear'),3);assert.equal(staffDamage('minecraft:stick'),1);
 const r=JSON.parse(fs.readFileSync(new URL('../behavior_pack/recipes/field_roadguard_spear.json',import.meta.url),'utf8'))['minecraft:recipe_shaped'];
 assert.equal(r.result.item,'lanternmap:roadguard_spear');assert.deepEqual(r.unlock,{context:'AlwaysUnlocked'});assert.ok(r.tags.includes('lanternmap_field'));assert.equal(r.pattern.join('').replaceAll(' ','').length,5);
});
import {rewardRead,rewardNext,ownsEmblem,EMBLEM,OWNER,GEN} from '../behavior_pack/scripts/final_reward_rules.js';
test('owner-bound memorial reward receipt cannot grant twice or on wrong generation',()=>{
 let s=rewardRead(undefined,'A',3);assert.equal(s.phase,'new');
 s=rewardNext(s,{phase:'reserve',slot:4,actualCount:0});assert.equal(s.phase,'reserved');
 s=rewardNext(s,{phase:'pending',actualCount:0});assert.equal(s.phase,'pending');assert.equal(rewardNext(s,{phase:'reserve',slot:5,actualCount:0}),null);
 const it={typeId:EMBLEM,amount:1,keepOnDeath:true,getDynamicProperty:k=>k===OWNER?'a':k===GEN?3:null};
 assert.ok(ownsEmblem(it,s));assert.equal(ownsEmblem({...it,keepOnDeath:false},s),false);assert.equal(ownsEmblem(it,{...s,gen:4}),false);
 s=rewardNext(s,{actualCount:1});assert.equal(s.phase,'done');assert.equal(rewardNext(s,{actualCount:1}),null);assert.equal(rewardRead(JSON.stringify(s),'b',3),null);assert.equal(rewardRead(JSON.stringify(s),'a',4),null);
});

test('native beforeHurt projected HP does not prevent exact phase boundary or lethal damage',()=>{
 const before=preHurtHealth(64,2);
 assert.equal(before,66);assert.equal(phaseForHP(before),0);assert.equal(damageAllowance(before,2,true),2);
 assert.equal(preHurtHealth(32,4),36);assert.equal(phaseForHP(preHurtHealth(32,4)),1);
 assert.equal(preHurtHealth(0,3),3);assert.equal(phaseForHP(preHurtHealth(0,3)),2);assert.equal(damageAllowance(3,3,true),3);
 assert.equal(preHurtHealth(0,0),null);
});

import {finalEntranceDecision} from '../behavior_pack/scripts/final_rules.js';
test('final battle waits for the actual companion, not a timer or owner position alone',()=>{
 assert.equal(finalEntranceDecision({elapsed:2500,companionOutside:true,entranceDone:true}),'wait');
 assert.equal(finalEntranceDecision({elapsed:9000,companionOutside:true,entranceDone:true}),'wait');
 assert.equal(finalEntranceDecision({elapsed:9000,companionOutside:false,entranceDone:true}),'start');
 assert.equal(finalEntranceDecision({elapsed:15001,companionOutside:true,entranceDone:true}),'retire');
 assert.equal(finalEntranceDecision({elapsed:2200,companionOutside:false,entranceDone:true}),'wait');
 assert.equal(finalEntranceDecision({elapsed:5000,companionOutside:false,entranceDone:false}),'wait');
});

import {phaseShiftTicks,finalRecoveryTicks} from '../behavior_pack/scripts/final_rules.js';
test('actual phase change introduces a single 5.5s pose; pulse recovery is a distinct opportunity',()=>{
 assert.equal(phaseShiftTicks(-1,0),0);assert.equal(phaseShiftTicks(-1,1),0);assert.equal(phaseShiftTicks(0,1),110);assert.equal(phaseShiftTicks(1,2),110);assert.equal(phaseShiftTicks(1,1),0);
 assert.equal(finalRecoveryTicks(0,false),38);assert.equal(finalRecoveryTicks(1,false),32);assert.equal(finalRecoveryTicks(2,false),26);assert.equal(finalRecoveryTicks(1,true),52);assert.equal(finalRecoveryTicks(2,true),52);
});

test('phase shift is a synchronized original visual and uses the same duration as combat',()=>{
 const get=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
 const property=get('behavior_pack/entities/final_regent.json')['minecraft:entity'].description.properties['lanternmap:phase_shift'];
 assert.equal(property.client_sync,true);assert.equal(property.type,'bool');assert.equal(property.default,false);
 const d=get('resource_pack/entity/final_regent.entity.json')['minecraft:client_entity'].description;
 const a=get('resource_pack/animations/final_regent.animation.json').animations[d.animations.phase_shift];
 assert.equal(a.animation_length,phaseShiftTicks(0,1)/20);assert.equal(a.loop,false);assert.equal(a.override_previous_animation,true);
 assert.ok(Object.keys(a.bones).length>=5);assert.ok(d.scripts.animate.some(v=>v.phase_shift?.includes('lanternmap:phase_shift')));
});

// Native actual solo battle observed projected=-1 for a 3-damage spear strike at 2 HP.
test('negative projected native health is a valid lethal hit only when pre-hit health is positive',()=>{
 assert.equal(preHurtHealth(-1,3),2);assert.equal(phaseForHP(preHurtHealth(-1,3)),2);assert.equal(damageAllowance(preHurtHealth(-1,3),3,true),2);
 assert.equal(preHurtHealth(-3,3),null);assert.equal(preHurtHealth(-4,3),null);assert.equal(preHurtHealth(-Infinity,3),null);assert.equal(preHurtHealth(-1,0),null);
 assert.equal(damageAllowance(preHurtHealth(-1,3),3,false),0);
});
