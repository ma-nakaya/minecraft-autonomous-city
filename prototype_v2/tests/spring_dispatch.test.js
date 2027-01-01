import test from 'node:test';import assert from 'node:assert/strict';
import {dispatchRead,dispatchNext,dispatchReceipt,claimDispatch,inDispatch,spawnTag} from '../behavior_pack/scripts/spring_dispatch_rules.js';
import {SPRING_DISPATCH as P} from '../behavior_pack/scripts/spring_dispatch_plan.js';
import {journeyGoal,goalText} from '../behavior_pack/scripts/journey_rules.js';
test('verified dispatch guard lifecycle never credits absence or retirement, actual defeat separate from physical removal',()=>{
 const a=dispatchRead(undefined);assert.equal(dispatchRead('{'),null);assert.equal(dispatchNext(a,'clear',11),null);assert.equal(dispatchNext(a,'rout',11,'A'),null);
 const r=dispatchNext(a,'reserve',11);assert.equal(r.gen,1);const s=dispatchNext(r,'confirm',12);assert.equal(dispatchNext(s,'clear',13),null);
 const retired=dispatchNext(s,'retire',13);assert.equal(dispatchNext(retired,'clear',14),null);const ready=dispatchNext(retired,'reset',14);assert.equal(dispatchNext(ready,'reserve',15),null);assert.equal(dispatchNext(ready,'reserve',12014).gen,2);
 const routed=dispatchNext(s,'rout',15,'Alice');assert.equal(routed.proof,'alice');assert.equal(dispatchNext(routed,'retire',16),null);assert.equal(dispatchNext(routed,'reset',16),null);
 const done=dispatchNext(dispatchRead(JSON.stringify(routed)),'clear',17);assert.equal(done.phase,'cleared');assert.equal(dispatchNext(done,'reserve',99999),null);assert.equal(spawnTag(done.gen),'springdispatch:guard:1');
});
test('actual cache and personal story prerequisite gate distinct receipts',()=>{const a=dispatchReceipt(undefined,'Alice'),b=dispatchReceipt(undefined,'Bob'),s={v:1,gen:1,phase:'cleared',at:1,proof:'alice'};
 assert.equal(claimDispatch(a,s,{spring:'requested'},'lanternmap:cache'),null);assert.equal(claimDispatch(a,s,{spring:'read'},'minecraft:air'),null);assert.equal(claimDispatch(a,{...s,phase:'routed'},{spring:'read'},'lanternmap:cache'),null);
 const x=claimDispatch(a,s,{spring:'read'},'lanternmap:cache');assert.equal(x.phase,'read');assert.equal(claimDispatch(x,s,{spring:'read'},'lanternmap:cache'),null);assert.equal(dispatchReceipt(JSON.stringify(x),'Bob'),null);assert.equal(b.phase,'new');
});
test('actual guard mask and one guarded cache preserve old marker and provide staged objective',()=>{assert.equal(P.mask.length,54);assert.equal(P.guards.length,165);assert.equal(P.edits.length,1);assert.ok(P.guards.some(v=>v.join(',')==='620,-52,140,lanternmap:survey_tag'));assert.ok(inDispatch({x:618.5,y:-49,z:129.5}));assert.ok(!inDispatch({x:618.5,y:-48,z:129.5}));assert.ok(!inDispatch({x:623.5,y:-52,z:142.5}));
 const g={story:{observed:[],heard:[],reported:true},ground:true,ocean:{found:['signal']},east:{markers:['supply','gate','archive']},sluice:{phase:'done'},groundChapter:{archive:true,phase:'witness',reed:true,road:'read',workshop:true,springAvailable:true,springPump:true,spring:'read',dispatchAvailable:true,dispatchCleared:false,dispatch:'new'}};let goal=journeyGoal(g);assert.equal(goal.id,'earth_dispatch_chase');assert.doesNotMatch(goalText(goal),/X=/);assert.match(goalText(goal,2),/X=618 Z=129/);g.groundChapter.dispatchCleared=true;assert.equal(journeyGoal(g).id,'earth_dispatch_cache');g.groundChapter.dispatch='read';assert.equal(journeyGoal(g).id,'earth_dispatch_complete')});
