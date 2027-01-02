import test from 'node:test';
import assert from 'node:assert/strict';
import {freshPersonal,puzzle,savePersonal,personal} from '../behavior_pack/scripts/trial_rules.js';
import {trialHintLevel,trialHintText,revealTrialHint,validHintLevels} from '../behavior_pack/scripts/trial_hint_rules.js';
test('three personal clues reveal directions, observation, explicit action and coordinates only in the last level',()=>{
 let s={...freshPersonal(),clue:true};assert.equal(trialHintLevel(s),0);assert.ok(!trialHintText(s).includes('X'));
 for(let i=0;i<4;i++){s=revealTrialHint(s);assert.equal(trialHintLevel(s),i);assert.equal(trialHintText(s).includes('X'),i===3)}
 assert.equal(revealTrialHint(s),s);s=puzzle(s,'root',true).state;assert.equal(trialHintLevel(s),0);assert.ok(!trialHintText(s).includes('X'));
 s=revealTrialHint(s);s=revealTrialHint(s);assert.equal(trialHintLevel(s),1);assert.equal(s.hintLevels[0],3);assert.equal(s.hintLevels[2],-1);
 assert.equal(revealTrialHint(freshPersonal()).hintLevels,undefined);assert.equal(validHintLevels([4,0,0]),false);
});
test('readback preserves personal level with existing puzzle state; another principal and legacy remain independent',()=>{
 const vals=new Map(),w={getDynamicProperty:k=>vals.get(k),setDynamicProperty:(k,v)=>vals.set(k,v)},a={name:'A',getDynamicProperty:()=>undefined},b={name:'B',getDynamicProperty:()=>undefined};
 let s={...freshPersonal(),clue:true};assert.ok(savePersonal(a,s,w));assert.ok(savePersonal(b,s,w));
 s=revealTrialHint(revealTrialHint(s));assert.ok(savePersonal(a,s,w));assert.deepEqual(personal(a,w),s);assert.equal(personal(b,w).hintLevels,undefined);
 const broken={...s,hintLevels:[7,0,0]};assert.equal(savePersonal(a,broken,w),false);assert.deepEqual(personal(a,w),s);
 const bad={getDynamicProperty:()=>undefined,setDynamicProperty:()=>{}};assert.equal(savePersonal(a,s,bad),false);
});
