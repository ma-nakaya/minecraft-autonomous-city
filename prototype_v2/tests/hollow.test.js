import {readFileSync} from 'node:fs';
import test from 'node:test';import assert from 'node:assert/strict';
import {GROUND_HOLLOW as P} from '../behavior_pack/scripts/ground_hollow_plan.js';
import {hollowRead,hollowAdvance,relayProof,encounterRead,witnessLoss} from '../behavior_pack/scripts/hollow_rules.js';
test('Hollow physical relay requires native target power, plate holder, shot and valid personal progression',()=>{
 const v={target:'minecraft:target',wire:12,plate:15,plateType:'minecraft:stone_pressure_plate',plateWire:15,plateRelay:'minecraft:stone_bricks',targetLamp:'minecraft:lit_redstone_lamp',plateLamp:'minecraft:lit_redstone_lamp',holder:true,shot:true,eligible:true};assert.equal(relayProof(v),true);
 for(const k of ['holder','shot','eligible'])assert.equal(relayProof({...v,[k]:false}),false);
 assert.equal(relayProof({...v,wire:6}),false);assert.equal(relayProof({...v,plate:0}),false);assert.equal(relayProof({...v,plate:0,plateRelay:'minecraft:redstone_block'}),true);assert.equal(relayProof({...v,plate:0,plateRelay:'minecraft:redstone_block',plateWire:0}),false);assert.equal(relayProof({...v,targetLamp:'minecraft:redstone_lamp'}),false);
 let s=hollowRead(undefined,'A');assert.equal(hollowRead(JSON.stringify(s),'B'),null);assert.equal(hollowAdvance(s,'confrontation',true,1),null);s=hollowAdvance(s,'relay',true);s=hollowAdvance(s,'confrontation',true,1);assert.equal(hollowAdvance(s,'loss',true,2),null);assert.equal(hollowAdvance(s,'escape',true,1),null);s=hollowAdvance(s,'loss',true,1);assert.equal(hollowAdvance(s,'escape',true,1).phase,'escape');
});
test('a story loss is never adjudicated just by a flag or bystander',()=>{
 let s={...encounterRead(undefined),gen:1,phase:'disaster',members:['a','b']};const v={devicePowered:true,captiveChanged:true,seen:true,inArena:true};
 assert.equal(witnessLoss(s,'c',v),null);for(const k of Object.keys(v))assert.equal(witnessLoss(s,'a',{...v,[k]:false}),null);
 s=witnessLoss(s,'a',v);assert.deepEqual(s.proof,['a']);assert.deepEqual(witnessLoss(s,'a',v).proof,['a']);assert.deepEqual(witnessLoss({...s,phase:'escape'},'b',v).proof,['a','b']);assert.equal(hollowAdvance(hollowRead(undefined,'A'),'aftermath',true,1),null);
});
test('Hollow physical laboratory includes two doors, a captive cell and an actual relay and light',()=>{
 assert.equal(P.columns,6400);assert.equal(P.gate.length,6);assert.equal(P.exitGate.length,9);assert.ok(P.walk.length>750&&P.trees.length>25);
 const type=(q)=>P.volumes.find(v=>q[0]>=v[0]&&q[0]<=v[3]&&q[1]>=v[1]&&q[1]<=v[4]&&q[2]>=v[2]&&q[2]<=v[5])?.[6];
 for(const p of [...P.gate,...P.exitGate,...P.cellGate])assert.equal(type(p),'lanternmap:metal');
 assert.equal(type(P.objects.target),'minecraft:target');assert.equal(type(P.objects.hold_plate),'minecraft:stone_pressure_plate');assert.equal(type(P.objects.device_lamp),'minecraft:redstone_lamp');assert.equal(type(P.objects.device_relay),'lanternmap:stone');
});
import {validFrame,frameLine,advanceDisplay} from '../behavior_pack/scripts/battle_display_rules.js';
test('Hollow boss HUD uses the real health frame, and clears for unrelated players',()=>{
 const f={kind:'hollow',key:'hollow:1',enemies:[{id:'warden',hp:38,max:52}],warning:''};
 assert.ok(validFrame(f));assert.match(frameLine(f),/38\/52/);assert.equal(advanceDisplay(null,[f]).start,true);assert.equal(advanceDisplay({kind:'hollow',key:'hollow:1'},[]).clear,true);
});

import {relayControl} from '../behavior_pack/scripts/hollow_rules.js';
test('hollow relay accepts only its own real pressure plate and clue',()=>{
 const b=(a,typeId)=>({location:{x:a[0],y:a[1],z:a[2]},typeId});
 assert.equal(relayControl(b(P.objects.hold_plate,'minecraft:stone_pressure_plate'),P.objects),'plate');
 assert.equal(relayControl(b(P.objects.relay_clue,'lanternmap:survey_tag'),P.objects),'clue');
 assert.equal(relayControl(b(P.objects.hold_plate,'minecraft:air'),P.objects),null);
 assert.equal(relayControl(b(P.objects.plate_lamp,'minecraft:redstone_lamp'),P.objects),'plate');
 assert.equal(relayControl(b(P.objects.plate_lamp,'minecraft:lit_redstone_lamp'),P.objects),'plate');
 assert.equal(relayControl(b(P.objects.target_lamp,'minecraft:redstone_lamp'),P.objects),null);
 assert.equal(relayControl(b(P.objects.cargo_789_123,'lanternmap:home_cargo_shelf'),P.objects),'plate');
 assert.equal(relayControl(b(P.objects.cargo_780_123,'lanternmap:home_cargo_shelf'),P.objects),null);
 assert.equal(relayControl(b([P.objects.hold_plate[0]+1,...P.objects.hold_plate.slice(1)],'minecraft:stone_pressure_plate'),P.objects),null);
});

test('recognized investigation controls intercept and cancel before held-item placement protection',()=>{
 const s=readFileSync(new URL('../behavior_pack/scripts/main.js',import.meta.url),'utf8');
 const section=s.slice(s.indexOf('try{world.beforeEvents.playerInteractWithBlock.subscribe'),s.indexOf('// The mobile "tap to break"'));
 assert.ok(section.indexOf('if(investigationBlock(ev.block)){ev.cancel=true;')>=0);
 assert.ok(section.indexOf('if(investigationBlock(ev.block)){ev.cancel=true;')<section.indexOf('if(ev.itemStack){'));
 assert.ok(section.includes('hollowProtected(t,ev.block.dimension)'));
 assert.ok(section.includes('finalProtected(t,ev.block.dimension)'));
});

test('whistle aimed at a designated hollow hold control uses the validated block route instead of toggling summon',()=>{
 const s=readFileSync(new URL('../behavior_pack/scripts/main.js',import.meta.url),'utf8');
 assert.ok(s.includes("villagePartnerBlock(hit)||hollowHoldControl(hit)"));
 assert.ok(/import \{[^}]*hollowHoldControl[^}]*\} from '\.\/hollow_relay\.js'/.test(s));
});

test('only the verified physical control shelf opts into a bounded remote plate command',()=>{
 const hollow=readFileSync(new URL('../behavior_pack/scripts/hollow_relay.js',import.meta.url),'utf8');
 const summon=readFileSync(new URL('../behavior_pack/scripts/summon_game.js',import.meta.url),'utf8');
 assert.ok(hollow.includes("controlShelf?{maxOwnerDistance:9.5}:undefined"));
 assert.ok(summon.includes("{maxOwnerDistance=4.5}={}"));
 assert.ok(summon.includes("maxOwnerDistance>10"));
});
