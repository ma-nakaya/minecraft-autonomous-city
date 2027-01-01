import test from 'node:test';
import assert from 'node:assert/strict';
import {canForage,abilityText,locateReadyWood,readyWood,woodApproach,leadPhase} from '../behavior_pack/scripts/summon_ability_rules.js';
import {NODES} from '../behavior_pack/scripts/forage_rules.js';
const node=NODES[0], p={x:node.pos.x+4.5,y:node.pos.y+.5,z:node.pos.z+.5};
const ready={v:1,phase:'ready',due:0,harvests:0};
const type=q=>q.y===node.pos.y?node.block:'lanternmap:ground';
test('only mete at level 3 can use, clear future milestone',()=>{assert.equal(canForage({species:'mete',level:2}),false);assert.equal(canForage({species:'mete',level:3}),true);assert.equal(canForage({species:'kokuashi',level:20}),false);assert.match(abilityText({species:'mete',level:2}),/Lv3/)});
test('actual ready node near companion gives direction and approximate distance',()=>{const x=locateReadyWood([node],p,()=>ready,type);assert.equal(x.status,'found');assert.equal(x.direction,'西');assert.equal(x.meters,4)});
test('cooldown, displaced blocks, unsupported or unloaded sites, invalid state and out-of-range do not show false target',()=>{assert.equal(locateReadyWood([node],p,()=>({...ready,phase:'cooldown'}),type).status,'none');assert.equal(locateReadyWood([node],p,()=>ready,()=>null).status,'unknown');assert.equal(locateReadyWood([node],p,()=>ready,()=> 'minecraft:air').status,'unknown');assert.equal(locateReadyWood([node],p,()=>undefined,type).status,'unknown');assert.equal(locateReadyWood([node],{...p,x:p.x+40},()=>{throw Error('far read')},type).status,'none');assert.equal(locateReadyWood([node],{...p,y:p.y+10},()=>{throw Error('far read')},type).status,'none')});

test('safe physical approach and fresh node guard',()=>{assert.equal(readyWood(node,()=>ready,type),true);assert.equal(readyWood(node,()=>({...ready,phase:'cooldown'}),type),false);assert.equal(readyWood(node,()=>ready,()=>null),false);const q=woodApproach(node,p,x=>x.y===node.pos.y&&x.x===node.pos.x+1.5);assert.equal(q.x,node.pos.x+1.5);assert.equal(woodApproach(node,p,()=>false),null)});
test('lead waits for owner, never arrives remotely or with invalid node, then holds briefly',()=>{const base={valid:true,remaining:1000,ownerDistance:3,atTarget:false,ownerNear:false,shown:false};assert.equal(leadPhase(base),'walk');assert.equal(leadPhase({...base,ownerDistance:8}),'wait');assert.equal(leadPhase({...base,ownerDistance:15}),'cancel');assert.equal(leadPhase({...base,atTarget:true}),'wait');assert.equal(leadPhase({...base,atTarget:true,ownerNear:true}),'arrive');assert.equal(leadPhase({...base,atTarget:true,ownerNear:true,shown:true}),'hold');assert.equal(leadPhase({...base,valid:false}),'cancel');assert.equal(leadPhase({...base,remaining:0}),'cancel')});

import {canGlow,glowDecision,GLOW_COOLDOWN_MS,GLOW_DURATION} from '../behavior_pack/scripts/summon_ability_rules.js';
test('cinderling Lv3 glow is species-specific and cannot spend while busy, buffed, hungry, cooling or corrupt',()=>{
 const v={creature:{species:'cinderling',level:3},blocked:false,existingEffect:false,cooldown:undefined,now:1000,hunger:4};
 assert.equal(canGlow(v.creature),true);assert.equal(glowDecision(v),'ready');assert.equal(glowDecision({...v,creature:{species:'mete',level:20}}),'locked');assert.equal(glowDecision({...v,creature:{species:'cinderling',level:2}}),'locked');assert.equal(glowDecision({...v,blocked:true}),'busy');assert.equal(glowDecision({...v,existingEffect:true}),'effect');assert.equal(glowDecision({...v,cooldown:2000}),'cooldown');assert.equal(glowDecision({...v,cooldown:'corrupt'}),'unknown');assert.equal(glowDecision({...v,hunger:3}),'hungry');assert.equal(GLOW_DURATION,600);assert.equal(GLOW_COOLDOWN_MS,60000);assert.match(abilityText(v.creature),/30秒/);
});

import {glowKey} from '../behavior_pack/scripts/summon_ability_rules.js';
test('glow cooldown is keyed by canonical authenticated name, not temporary entity ID',()=>{assert.equal(glowKey('Alice'),glowKey('ALICE'));assert.notEqual(glowKey('Alice'),glowKey('Bob'));assert.equal(glowKey('bad|name'),null);assert.equal(glowKey(''),null)});
