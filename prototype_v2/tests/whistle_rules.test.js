import test from 'node:test';
import assert from 'node:assert/strict';
import {BASIC_WHISTLE,whistleProfile,isWhistle,allowsSummon,applyWhistleBonus,protectBasicSlot,BONUS_KEY} from '../behavior_pack/scripts/whistle_rules.js';
import {summonCost} from '../behavior_pack/scripts/hunger_rules.js';
test('whistle variants are sidegrades, species and costs bounded',()=>{
 const b=whistleProfile(BASIC_WHISTLE),g=whistleProfile('lanternmap:guard_whistle'),l=whistleProfile('lanternmap:life_whistle');
 assert.equal(b.species.length,7);assert.equal(b.cost,2);assert.equal(g.cost,3);assert.equal(l.cost,3);
 assert.equal(allowsSummon(b,'namine'),true);assert.equal(allowsSummon(g,'namine'),false);assert.equal(allowsSummon(l,'namine'),false);assert.equal(allowsSummon(g,'mete'),false);assert.equal(allowsSummon(g,'rekkyu'),true);assert.equal(allowsSummon(g,'mine_claw'),true);assert.equal(allowsSummon(l,'mine_claw'),false);assert.equal(allowsSummon(l,'veilback'),true);assert.equal(allowsSummon(l,'cinderling'),false);assert.equal(isWhistle('constructor'),false);
 assert.equal(summonCost({value:4},3),null);assert.equal(summonCost({value:5},3),2);
});
test('bonus deadline global, persisted and charged only after activation',()=>{
 const props=new Map(),h={currentValue:10,effectiveMax:20,setCurrentValue(v){this.currentValue=v}},p={getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v),getComponent:()=>h};
 let effects=0;const e={addEffect:(id,t,opt)=>{assert.equal(id,'resistance');assert.equal(t,160);assert.equal(opt.amplifier,0);effects++}};
 const b=whistleProfile(BASIC_WHISTLE),g=whistleProfile('lanternmap:guard_whistle'),l=whistleProfile('lanternmap:life_whistle');
 assert.equal(applyWhistleBonus(p,e,b,10),'none');assert.equal(props.size,0);
 assert.equal(applyWhistleBonus(p,e,g,10),'resistance');assert.equal(effects,1);assert.equal(props.get(BONUS_KEY),60010);
 assert.equal(applyWhistleBonus(p,e,l,100),'cooldown');assert.equal(h.currentValue,10);
 assert.equal(applyWhistleBonus(p,e,l,60010),'heal');assert.equal(h.currentValue,12);
});
test('only existing basic whistle marked keepOnDeath, no other item touched',()=>{
 const items=[{typeId:BASIC_WHISTLE,keepOnDeath:false,amount:1},{typeId:'lanternmap:guard_whistle',keepOnDeath:false},{typeId:'minecraft:apple'}];let writes=0;
 const inv={size:items.length,getItem:i=>({...items[i]}),setItem:(i,v)=>{writes++;items[i]=v}};
 const p={getComponent:()=>({container:inv})};
 assert.equal(protectBasicSlot(p,0),true);assert.equal(items[0].amount,1);assert.equal(protectBasicSlot(p,0),false);
 assert.equal(protectBasicSlot(p,1),false);assert.equal(protectBasicSlot(p,2),false);assert.equal(writes,1);
});

